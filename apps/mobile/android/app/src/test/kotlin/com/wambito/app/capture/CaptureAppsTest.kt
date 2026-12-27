package com.wambito.app.capture

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File
import java.time.Instant
import javax.xml.parsers.DocumentBuilderFactory

// Any app as a source (plan 0.4) and reading only what was chosen (0.5). Package names invented.
@RunWith(RobolectricTestRunner::class)
class CaptureAppsTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val bank = "com.example.bank"

    @After
    fun tearDown() {
        CaptureSettings(context).templates = false
        CaptureSettings(context).removeApp(bank)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, false)
    }

    @Test
    fun `an app is added and removed, beside the built-in sources`() {
        val settings = CaptureSettings(context)
        settings.setEnabled(CaptureSource.REVOLUT, true)
        settings.addApp(bank)
        assertEquals(setOf(bank), settings.apps())
        assertEquals(setOf(CaptureSource.REVOLUT), settings.enabled())
        settings.removeApp(bank)
        assertTrue(settings.apps().isEmpty())
        assertEquals(setOf(CaptureSource.REVOLUT), settings.enabled())
    }

    @Test
    fun `a listed bank removed from the list is remembered until it is added back`() {
        val settings = CaptureSettings(context)
        settings.setHidden(CaptureSource.REVOLUT.packageName, true)
        assertEquals(setOf(CaptureSource.REVOLUT.packageName), settings.hidden())
        settings.setHidden(CaptureSource.REVOLUT.packageName, false)
        assertTrue(settings.hidden().isEmpty())
    }

    @Test
    fun `only an enabled built-in source or an added app is read`() {
        assertFalse(CaptureListener.reads(context, bank))
        assertFalse(CaptureListener.reads(context, CaptureSource.REVOLUT.packageName))
        CaptureSettings(context).addApp(bank)
        CaptureSettings(context).setEnabled(CaptureSource.REVOLUT, true)
        // An added app is read only for an account with templates.
        assertFalse(CaptureListener.reads(context, bank))
        CaptureSettings(context).templates = true
        assertTrue(CaptureListener.reads(context, bank))
        assertTrue(CaptureListener.reads(context, CaptureSource.REVOLUT.packageName))
        CaptureSettings(context).removeApp(bank)
        assertFalse(CaptureListener.reads(context, bank))
    }

    @Test
    fun `an app's capture travels as app and its package`() {
        val capture = ParsedCapture(Kind.EXPENSE, 890000, "COP", "Rappi", Instant.EPOCH, CaptureSource.appWire(bank))
        assertEquals("app:$bank", capture.toJson().getString("source"))
        // A built-in bank read by a template keeps its own name.
        assertEquals("revolut", CaptureSource.appWire(CaptureSource.REVOLUT.packageName))
        assertEquals(capture, parsedCaptureFromJson(JSONObject(capture.toJson().toString())))
    }

    @Test
    fun `a malformed app source is refused`() {
        for (wire in listOf("app:", "app:bad package", "app:" + "a".repeat(201), "other")) {
            val json = sampleCapture().toJson().put("source", wire)
            assertNull(wire, parsedCaptureFromJson(json))
        }
    }

    @Test
    fun `the system never hands conversations or ongoing notifications to the listener`() {
        val doc = DocumentBuilderFactory.newInstance().apply { isNamespaceAware = true }.newDocumentBuilder()
            .parse(File("src/main/AndroidManifest.xml"))
        val services = doc.getElementsByTagName("service")
        val listener = (0 until services.length).map { services.item(it) as org.w3c.dom.Element }
            .single { it.getAttribute("android:name") == ".capture.CaptureListener" }
        val meta = listener.getElementsByTagName("meta-data")
        val values = (0 until meta.length).map { meta.item(it) as org.w3c.dom.Element }
            .associate { it.getAttribute("android:name") to it.getAttribute("android:value") }
        assertEquals("conversations|ongoing", values["android.service.notification.disabled_filter_types"])
    }
}
