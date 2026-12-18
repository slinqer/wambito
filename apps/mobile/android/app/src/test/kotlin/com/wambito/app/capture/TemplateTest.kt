package com.wambito.app.capture

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File
import java.time.Instant

// Robolectric for org.json. The cases are the shared fixture, also read by the API's tests.
@RunWith(RobolectricTestRunner::class)
class TemplateTest {
    private val fixture = JSONObject(File("../../../../packages/core/fixtures/capture-templates.json").readText())
    private val at = Instant.parse("2026-12-08T17:34:00Z")
    private val source = CaptureSource.appWire("com.example.bank")

    private fun JSONArray.objects() = (0 until length()).map { getJSONObject(it) }

    @Test
    fun `the template check of the shared fixture`() {
        for (case in fixture.getJSONArray("check").objects()) {
            val problem = Template.problem(case.getString("pattern"), case.getString("kind"))
            assertEquals(case.toString(), case.getBoolean("ok"), problem == null)
        }
    }

    @Test
    fun `a template reads the real notice it was made from`() {
        for (case in fixture.getJSONArray("read").objects()) {
            val template = Template(case.getString("pattern"), case.getString("kind"))
            assertTrue(case.toString(), template.matches(case.getString("masked")))
            assertEquals(Masking.mask(case.getString("real")), case.getString("masked"))
            val read = template.read(case.getString("real"), at, source, "Banco")
            val expect = case.optJSONObject("expect")
            when {
                expect == null -> assertEquals(case.toString(), Template.Read.Unreadable, read)
                expect.getString("kind") == "ignore" -> assertEquals(Template.Read.Ignore, read)
                else -> {
                    val kind = if (expect.getString("kind") == "income") Kind.INCOME else Kind.EXPENSE
                    val merchant = if (expect.isNull("merchant")) "Banco" else expect.getString("merchant")
                    val capture = ParsedCapture(
                        kind, expect.getLong("amount"), expect.getString("currency"), merchant, at, source,
                        expect.getBoolean("bareDollar"),
                    )
                    assertEquals(case.toString(), Template.Read.Capture(capture), read)
                }
            }
        }
    }

    @Test
    fun `a template does not match another notice`() {
        for (case in fixture.getJSONArray("noMatch").objects()) {
            assertFalse(Template(case.getString("pattern"), "expense").matches(case.getString("masked")))
        }
    }

    @Test
    fun `a notice is its title and text, joined by a line break`() {
        assertEquals("Nequi\nRecibiste", Template.notice(" Nequi ", "Recibiste"))
        assertEquals("Recibiste", Template.notice(null, "Recibiste"))
        assertEquals("Nequi", Template.notice("Nequi", " "))
    }

    @Test
    fun `the template with more literal text goes first`() {
        val loose = Template("Compraste {amount} en {merchant}", "expense")
        val strict = Template("Compraste {amount} en {merchant} con tu tarjeta", "expense")
        assertEquals(listOf(strict, loose), Template.ranked(listOf(loose, strict)))
    }

    @Test
    fun `a merchant longer than a capture takes is cut`() {
        val template = Template("Compraste {amount} en {merchant}", "expense")
        val read = template.read("Compraste €5 en " + "x".repeat(200), at, source, "Banco")
        assertEquals(120, (read as Template.Read.Capture).capture.merchant.length)
        assertNull(Template.problem("Compraste {amount} en {merchant}", "expense"))
    }
}
