package com.wambito.app.capture

import android.app.NotificationManager
import android.content.Context
import android.content.ContextWrapper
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
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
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

// Invented notices of an invented app (plan 0.6 to 0.9). Nothing reaches the server before «Enviar».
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

    private fun asks() = shadowOf(context.getSystemService(NotificationManager::class.java)).allNotifications
        .filter { it.channelId == CapturePoster.CHANNEL && it.actions?.size == 2 && it.group == null }

    private fun queued() = CaptureQueue(context).all().map { it.capture }

    private fun shape() = store().pending().single().shape

    private suspend fun learn(shape: String) = TestListenableWorkerBuilder<LearnWorker>(context)
        .setInputData(workDataOf(LearnWorker.SHAPE to shape)).build().doWork()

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
        CaptureSettings(context).addApp(bank)
        CaptureQueue(context).clear()
    }

    @After
    fun tearDown() {
        server.stop()
        CaptureHooks.dependencies = null
        LearnHooks.sealer = KeystoreSealer
        LearnHooks.now = Instant::now
        CaptureSettings(context).removeApp(bank)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, false)
        CaptureQueue(context).clear()
        context.getSharedPreferences(LearnStore.FILE, Context.MODE_PRIVATE).edit().clear().commit()
    }

    @Test
    fun `an unknown notice waits sealed and asks once, showing exactly the masked text`() {
        notify(first)
        notify(second)
        val pending = store().pending().single()
        assertEquals(masked, pending.masked)
        assertEquals(2, pending.notices.size)
        assertFalse(pending.notices.any { first in it.first || "135" in it.first })
        val ask = asks().single()
        assertTrue(ask.extras.getCharSequence("android.bigText").toString().contains(masked))
        assertTrue(queued().isEmpty())
        assertTrue(requests.isEmpty())
    }

    @Test
    fun `Enviar learns the template, reads what waited and the next notices without asking`() = kotlinx.coroutines.runBlocking {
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
    fun `the dev app reads a known bank with templates, whatever an older build stored, a release with its parser`() {
        val dev = object : ContextWrapper(context) {
            override fun getPackageName() = "com.wambito.app.dev"
        }
        val revolut = CaptureSource.REVOLUT.packageName
        // Another class's teardown leaves the list empty; this test needs the real parser.
        BankParsers.parsers = listOf(RevolutParser)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, true)
        // A build of Dec 21 had a switch and stored it.
        val stored = context.getSharedPreferences(CaptureSettings.FILE, Context.MODE_PRIVATE)
        stored.edit().putBoolean("templatesOnly", false).commit()

        CaptureListener.handle(dev, revolut, "Loja Sol", "pagou €9.28 em Loja Sol", now)
        assertTrue(queued().isEmpty())
        assertEquals(revolut, store().pending().single().packageName)

        stored.edit().putBoolean("templatesOnly", true).commit()
        CaptureListener.handle(context, revolut, "Loja Sol", "pagou €9.28 em Loja Sol", now)
        assertEquals(1, queued().size)
        stored.edit().remove("templatesOnly").commit()
    }

    @Test
    fun `No enviar deletes the sealed text and drops later notices of that shape`() {
        notify(first)
        TeachReceiver.answer(context, shape(), send = false)
        assertTrue(store().pending().isEmpty())
        assertTrue(asks().isEmpty())
        notify("Compraste \$5 en Tienda Uno con tu tarjeta *0000")
        assertTrue(store().pending().isEmpty())
        assertTrue(asks().isEmpty())
        assertTrue(requests.isEmpty())
    }

    @Test
    fun `a notice waits at most 24 hours`() {
        notify(first)
        now = at.plus(Duration.ofHours(25))
        assertTrue(store().pending().isEmpty())
        assertNull(context.getSharedPreferences(LearnStore.FILE, Context.MODE_PRIVATE).all.values.firstOrNull { "sealed:" in it.toString() })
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
