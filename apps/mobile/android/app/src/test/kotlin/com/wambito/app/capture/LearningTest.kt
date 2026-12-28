package com.wambito.app.capture

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import androidx.work.testing.TestListenableWorkerBuilder
import androidx.work.testing.WorkManagerTestInitHelper
import androidx.work.workDataOf
import com.wambito.app.widget.ServerSetting
import com.wambito.app.widget.SessionSource
import com.wambito.app.widget.TinyHttpServer
import com.wambito.app.widget.TinyRequest
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.time.Duration
import java.time.Instant

/** Reversible, so a test can see what was sealed; the real one is the Keystore's. */
private object FakeSealer : Sealer {
    override fun seal(plain: String) = "sealed:" + plain.reversed()

    override fun open(sealed: String) = sealed.removePrefix("sealed:").reversed()
}

private class Session(private val url: String) : SessionSource {
    override fun guest(): Boolean? = null
    override fun token() = "token-1"
    override fun mark() = "mark-1"
    override fun server(): ServerSetting = ServerSetting.Chosen(url)
}

// Invented notices of an invented app : for an account with templates, a notice
// nobody reads yet goes out masked at once, and the log says so.
@RunWith(RobolectricTestRunner::class)
class LearningTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val bank = "com.example.bank"
    private val at = Instant.parse("2026-12-08T17:34:00Z")
    private var now = at
    private val requests = mutableListOf<TinyRequest>()
    private var answer: Pair<Int, String> =
        200 to """{"pattern":"Compraste {amount} en {merchant} con tu tarjeta {skip}","kind":"expense"}"""
    private lateinit var server: TinyHttpServer

    private val first = "Compraste \$135.300 en Tienda Uno con tu tarjeta *4821"
    // The same shape: only the amount and the card differ, and both are masked.
    private val second = "Compraste \$8.900 en Tienda Uno con tu tarjeta *1234"
    private val masked = "Compraste \$# en Tienda Uno con tu tarjeta #"

    private fun store() = LearnStore(context, FakeSealer) { now }

    private fun notify(text: String, title: String? = null) =
        CaptureListener.handle(context, bank, title, text, now)

    private fun log() = store().log().map { it.text to it.sent }

    private fun queued() = CaptureQueue(context).all().map { it.capture }

    private fun shape() = store().pending().single().shape

    private suspend fun learn(shape: String, attempt: Int = 0) = TestListenableWorkerBuilder<LearnWorker>(context)
        .setInputData(workDataOf(LearnWorker.SHAPE to shape)).setRunAttemptCount(attempt).build().doWork()

    @Before
    fun setUp() {
        WorkManagerTestInitHelper.initializeTestWorkManager(context)
        server = TinyHttpServer { request ->
            requests += request
            if (request.path.endsWith("/api/v1/capture-templates/learn")) answer else 404 to "{}"
        }
        LearnHooks.sealer = FakeSealer
        LearnHooks.now = { now }
        CaptureHooks.dependencies = { CaptureDependencies(session = Session("http://127.0.0.1:${server.port}")) }
        CaptureSettings(context).templates = true
        CaptureSettings(context).addApp(bank)
        CaptureQueue(context).clear()
    }

    @After
    fun tearDown() {
        server.stop()
        CaptureHooks.dependencies = null
        LearnHooks.sealer = KeystoreSealer
        LearnHooks.now = Instant::now
        CaptureSettings(context).templates = false
        CaptureSettings(context).removeApp(bank)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, false)
        CaptureQueue(context).clear()
        context.getSharedPreferences(LearnStore.FILE, Context.MODE_PRIVATE).edit().clear().commit()
    }

    @Test
    fun `an unknown notice waits sealed, in the log as not sent, with its job queued`() {
        notify(first)
        notify(second)
        val pending = store().pending().single()
        assertEquals(masked, pending.masked)
        assertEquals(2, pending.notices.size)
        val stored = context.getSharedPreferences(LearnStore.FILE, Context.MODE_PRIVATE).all.toString()
        assertFalse(first in stored || "135.300" in stored)
        val jobs = androidx.work.WorkManager.getInstance(context)
            .getWorkInfosForUniqueWork("wambito.capture.learn.${pending.shape}").get()
        assertEquals(1, jobs.size)
        assertEquals(listOf(second to false, first to false), log())
        assertTrue(queued().isEmpty())
        assertTrue(requests.isEmpty())
    }

    @Test
    fun `the template comes, reads what waited and the next notices, and the log says what left`() = kotlinx.coroutines.runBlocking {
        notify(first)
        notify(second)
        learn(shape())
        val body = JSONObject(requests.single().body)
        assertEquals(bank, body.getString("package"))
        assertEquals(masked, body.getString("text"))
        assertEquals(listOf(13_530_000L, 890_000L), queued().map { it.amountCents })
        assertEquals(CaptureSource.appWire(bank), queued().first().source)
        assertTrue(store().pending().isEmpty())

        notify("Compraste \$1.000 en Tienda Tres con tu tarjeta *4821")
        assertEquals("Tienda Tres", queued().last().merchant)
        assertEquals(1, requests.size)
        // One notice left, masked; the others never did.
        assertEquals(listOf(masked), store().log().filter { it.sent }.map { it.text })
        assertEquals(
            listOf("Compraste \$1.000 en Tienda Tres con tu tarjeta *4821", second),
            store().log().filter { !it.sent }.map { it.text },
        )
    }

    @Test
    fun `a notice that left is only in the list of what left, though the clock runs meanwhile`() = kotlinx.coroutines.runBlocking {
        LearnHooks.now = { now.also { now = it.plusMillis(1) } }
        notify(first)
        learn(shape())
        assertEquals(listOf(masked to true), log())
    }

    @Test
    fun `a try that reaches no server is not logged as sent, and a retry is logged once`() = kotlinx.coroutines.runBlocking {
        notify(first)
        val port = server.port
        server.stop()
        learn(shape())
        assertEquals(listOf(first to false), log())
        answer = 503 to "{}"
        server = TinyHttpServer { answer }
        assertTrue(server.port != port)
        learn(shape())
        learn(shape())
        assertEquals(listOf(masked to true), log())
    }

    @Test
    fun `a server that is down is tried for as long as the notice waits`() = kotlinx.coroutines.runBlocking {
        notify(first)
        val shape = shape()
        answer = 503 to "{}"
        assertEquals(androidx.work.ListenableWorker.Result.retry(), learn(shape, attempt = 20))
        now = at.plus(Duration.ofHours(25))
        assertEquals(androidx.work.ListenableWorker.Result.success(), learn(shape, attempt = 21))
    }

    @Test
    fun `the log keeps 7 days and 100 notices`() {
        repeat(105) { notify("Compraste \$5 en Tienda $it con tu tarjeta *1") }
        assertEquals(100, log().size)
        now = at.plus(Duration.ofDays(8))
        assertTrue(log().isEmpty())
    }

    @Test
    fun `a template corrected on the server is not forgotten with the wrong one`() {
        val pattern = "A tua transferência de {amount} já chegou"
        val wrong = listOf(PulledTemplate(bank, pattern, "income"))
        store().addTemplate(bank, Template(pattern, "income"))
        Learning.configure(context, on = true, pulled = wrong)
        assertTrue(store().templates(bank).isEmpty())
        store().addTemplate(bank, Template(pattern, "expense"))
        Learning.configure(context, on = true, pulled = wrong)
        assertEquals(listOf(Template(pattern, "expense")), store().templates(bank))
    }

    @Test
    fun `a pulled template is forgotten, and without templates nothing learned or logged stays`() {
        val template = Template("Compraste {amount} en {merchant} con tu tarjeta {skip}", "expense")
        store().addTemplate(bank, template)
        Learning.configure(context, on = true, pulled = listOf(PulledTemplate(bank, template.pattern, "expense")))
        assertTrue(store().templates(bank).isEmpty())
        store().addTemplate(bank, template)
        notify(first)
        Learning.configure(context, on = false, pulled = emptyList())
        assertTrue(store().templates(bank).isEmpty())
        assertTrue(log().isEmpty())
        // Another account: an added app is not read at all.
        notify(first)
        assertTrue(store().pending().isEmpty() && log().isEmpty())
    }

    @Test
    fun `a paused app is not read, and is read again once switched back on`() {
        CaptureSettings(context).setAppOn(bank, false)
        notify(first)
        assertTrue(store().pending().isEmpty())
        assertFalse(CaptureListener.reads(context, bank))
        CaptureSettings(context).setAppOn(bank, true)
        notify(first)
        assertEquals(1, store().pending().size)
    }

    @Test
    fun `removing an app forgets that it was paused`() {
        CaptureSettings(context).setAppOn(bank, false)
        CaptureSettings(context).removeApp(bank)
        CaptureSettings(context).addApp(bank)
        assertTrue(CaptureListener.reads(context, bank))
    }

    @Test
    fun `a bank with a parser is saved at once, and its template is learned without saving it twice`() = kotlinx.coroutines.runBlocking {
        val revolut = CaptureSource.REVOLUT.packageName
        // Another class's teardown leaves the list empty; this test needs the real parser.
        BankParsers.parsers = listOf(RevolutParser)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, true)
        answer = 200 to """{"pattern":"{merchant}\npagou {amount} em {merchant}","kind":"expense"}"""
        CaptureListener.handle(context, revolut, "Loja Sol", "pagou €9.28 em Loja Sol", now)
        assertEquals(1, queued().size)
        learn(shape())
        assertEquals(1, store().templates(revolut).size)
        CaptureListener.handle(context, revolut, "Loja Mar", "pagou €3.10 em Loja Mar", now)
        assertEquals(listOf(928L, 310L), queued().map { it.amountCents })
    }

    @Test
    fun `a template that reads another amount than the parser is not kept`() = kotlinx.coroutines.runBlocking {
        val revolut = CaptureSource.REVOLUT.packageName
        BankParsers.parsers = listOf(RevolutParser)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, true)
        answer = 200 to """{"pattern":"{merchant}\npagou {skip} em {skip}\nSaldo de EUR: {amount}","kind":"expense"}"""
        CaptureListener.handle(context, revolut, "Loja Sol", "pagou €9.28 em Loja Sol\nSaldo de EUR: €787.93", now)
        learn(shape())
        assertTrue(store().templates(revolut).isEmpty())
        assertEquals(listOf(928L), queued().map { it.amountCents })
    }

    @Test
    fun `an ignore template never stands for a notice a parser reads`() = kotlinx.coroutines.runBlocking {
        val revolut = CaptureSource.REVOLUT.packageName
        BankParsers.parsers = listOf(RevolutParser)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, true)
        answer = 200 to """{"pattern":"Loja Sol do Porto\npagou {skip} em {skip}","kind":"ignore"}"""
        CaptureListener.handle(context, revolut, "Loja Sol do Porto", "pagou €9.28 em Loja Sol do Porto", now)
        learn(shape())
        assertTrue(store().templates(revolut).isEmpty())
        assertEquals(1, queued().size)
    }

    @Test
    fun `without templates a known bank is only its parser's`() {
        val revolut = CaptureSource.REVOLUT.packageName
        BankParsers.parsers = listOf(RevolutParser)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, true)
        CaptureSettings(context).templates = false
        CaptureListener.handle(context, revolut, "Loja Sol", "pagou €9.28 em Loja Sol", now)
        CaptureListener.handle(context, revolut, "Revolut", "Algo que nadie lee", now)
        assertEquals(1, queued().size)
        assertTrue(store().pending().isEmpty() && log().isEmpty())
    }

    @Test
    fun `a notice waits at most 24 hours`() {
        notify(first)
        now = at.plus(Duration.ofHours(25))
        assertTrue(store().pending().isEmpty())
        assertEquals("[]", context.getSharedPreferences(LearnStore.FILE, Context.MODE_PRIVATE).getString("pending", null))
    }

    @Test
    fun `a template that cannot read the amount is dropped and the shape rests 24 hours`() = kotlinx.coroutines.runBlocking {
        answer = 200 to """{"pattern":"Compraste {skip} en {merchant} con tu tarjeta {amount}","kind":"expense"}"""
        notify(first)
        learn(shape())
        assertTrue(queued().isEmpty())
        assertTrue(store().templates(bank).isEmpty())
        notify(first)
        assertTrue(store().pending().isEmpty())
        now = at.plus(Duration.ofHours(25))
        notify(first)
        assertEquals(1, store().pending().size)
    }

    @Test
    fun `an ignore template drops the notice`() = kotlinx.coroutines.runBlocking {
        answer = 200 to """{"pattern":"Tu clave dinamica es {skip}","kind":"ignore"}"""
        notify("Tu clave dinamica es ABX9K2")
        learn(shape())
        notify("Tu clave dinamica es QQ7")
        assertTrue(queued().isEmpty())
        assertTrue(store().pending().isEmpty())
    }

    @Test
    fun `at most 20 notices of one app wait`() {
        repeat(25) { notify("Compraste \$5 en Tienda $it con tu tarjeta *1") }
        assertEquals(20, store().pending().sumOf { it.notices.size })
    }
}
