package com.wambito.app.capture

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import io.flutter.plugin.common.BinaryMessenger
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.StandardMethodCodec
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File
import java.nio.ByteBuffer

// The real channel, called as Dart calls it: the Dart tests use a fake, and the channel guard skips
// allowlisted channels.
@RunWith(RobolectricTestRunner::class)
class CaptureAppsChannelTest {
    private class Messenger : BinaryMessenger {
        var handler: BinaryMessenger.BinaryMessageHandler? = null

        override fun setMessageHandler(channel: String, handler: BinaryMessenger.BinaryMessageHandler?) {
            this.handler = handler
        }

        override fun send(channel: String, message: ByteBuffer?) = Unit

        override fun send(channel: String, message: ByteBuffer?, callback: BinaryMessenger.BinaryReply?) = Unit
    }

    private val context: Context = ApplicationProvider.getApplicationContext()
    private val messenger = Messenger()
    private val bank = "com.example.bank"

    private fun clear() {
        context.getSharedPreferences(CaptureSettings.FILE, Context.MODE_PRIVATE).edit().clear().commit()
    }

    @Before
    fun setUp() {
        clear()
        CaptureAppsChannel(context, messenger)
    }

    @After
    fun tearDown() = clear()

    /** The encoded answer, or null when the method is not implemented. */
    private fun raw(method: String, args: Map<String, Any>): ByteBuffer? {
        val message = StandardMethodCodec.INSTANCE.encodeMethodCall(MethodCall(method, args))
        message.flip()
        var answer: ByteBuffer? = null
        messenger.handler!!.onMessage(message) { answer = it }
        return answer
    }

    private fun call(method: String, args: Map<String, Any> = emptyMap()): Any? {
        val answer = raw(method, args)
        assertNotNull("$method is not implemented", answer)
        answer!!.flip()
        return StandardMethodCodec.INSTANCE.decodeEnvelope(answer)
    }

    @Test
    fun `every method Dart calls is implemented`() {
        val dart = File("../../lib/capture_auto/capture_apps.dart").readText()
        val methods = Regex("""_(?:call(?:<[^(]*>)?|list)\(\s*'(\w+)'""").findAll(dart).map { it.groupValues[1] }.toSet()
        assertTrue("found only $methods", methods.size >= 11)
        val args = mapOf("package" to bank, "on" to true, "hidden" to false, "pulled" to emptyList<Any>())
        assertEquals(emptyList<String>(), methods.filter { raw(it, args) == null })
    }

    @Test
    fun `the account's templates are switched on and off`() {
        assertEquals(false, call("templates"))
        call("setTemplates", mapOf("on" to true, "pulled" to listOf(mapOf("package" to bank, "pattern" to "x {amount}", "kind" to "expense"))))
        assertEquals(true, call("templates"))
        assertEquals(emptyList<Any>(), call("log"))
        call("setTemplates", mapOf("on" to false, "pulled" to emptyList<Any>()))
        assertEquals(false, call("templates"))
    }

    @Test
    fun `an app is added on, paused, read again and removed`() {
        fun added() = (call("added") as List<*>).map { (it as Map<*, *>)["package"] to it["on"] }
        call("add", mapOf("package" to bank))
        assertEquals(listOf(bank to true), added())
        call("setOn", mapOf("package" to bank, "on" to false))
        assertEquals(listOf(bank to false), added())
        call("setOn", mapOf("package" to bank, "on" to true))
        assertEquals(listOf(bank to true), added())
        call("remove", mapOf("package" to bank))
        assertTrue(added().isEmpty())
    }
}
