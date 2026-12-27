package com.wambito.app.capture

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File
import java.time.Instant

// Robolectric for org.json, which the queue's round trip uses.
@RunWith(RobolectricTestRunner::class)
class MoneyTest {
    private val pattern = Regex(Money.PATTERN)

    private fun read(text: String): Money.Amount? = pattern.find(text)?.let { Money.read(it, 1) }

    @Test
    fun `a colombian amount reads in pesos`() {
        assertEquals(Money.Amount(5_000_000, "COP", bareDollar = false), read("COP 50.000"))
        assertEquals(Money.Amount(5_000_000, "COP", bareDollar = false), read("50.000 COP"))
    }

    @Test
    fun `a bare dollar sign is marked, its currency decided later by the account`() {
        assertEquals(Money.Amount(13_530_000, "USD", bareDollar = true), read("$135.300"))
        assertEquals(Money.Amount(1_200, "USD", bareDollar = false), read("US$12"))
        assertEquals(Money.Amount(1_200, "USD", bareDollar = false), read("USD 12"))
        assertEquals(Money.Amount(928, "EUR", bareDollar = false), read("€9,28"))
    }

    @Test
    fun `an unknown code is no amount`() {
        assertNull(read("XYZ 12"))
    }

    @Test
    fun `every account currency of the app is known`() {
        // Run from android/app: the repo root is four folders up.
        val source = File("../../../../packages/core/src/currencies.ts").readText()
        val list = Regex("""SUPPORTED_CURRENCIES = \[([^\]]*)]""").find(source)!!.groupValues[1]
        val codes = Regex("\"([A-Z]{3})\"").findAll(list).map { it.groupValues[1] }.toList()
        assertTrue(codes.isNotEmpty())
        for (code in codes) assertEquals(code, code, read("$code 1")?.currency)
    }

    @Test
    fun `the bare dollar mark goes through the queue and is left out when false`() {
        val capture = ParsedCapture(Kind.EXPENSE, 13_530_000, "USD", "Éxito", Instant.EPOCH, CaptureSource.GOOGLE_WALLET.wire, bareDollar = true)
        val json = capture.toJson()
        assertTrue(json.getBoolean("bareDollar"))
        assertEquals(capture, parsedCaptureFromJson(JSONObject(json.toString())))
        assertTrue(!capture.copy(bareDollar = false).toJson().has("bareDollar"))
    }
}
