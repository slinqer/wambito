package com.wambito.app.capture

import org.junit.Assert.assertEquals
import org.junit.Test

// Invented notices, never real ones.
class MaskingTest {
    @Test
    fun `an amount keeps only its currency symbol`() {
        assertEquals("Pagaste $# en Éxito", Masking.mask("Pagaste $135.300 en Éxito"))
        assertEquals("Pagaste €# em Pingo Doce", Masking.mask("Pagaste €9,28 em Pingo Doce"))
        assertEquals("Pagaste US$# en X", Masking.mask("Pagaste US$12 en X"))
        assertEquals("Compra de #€ em Lidl", Masking.mask("Compra de 9,28€ em Lidl"))
    }

    @Test
    fun `a word holding a digit leaves nothing, letters included`() {
        assertEquals("Tu clave es #", Masking.mask("Tu clave es ABX9K2."))
        assertEquals("con tu T.Deb # el # a las #", Masking.mask("con tu T.Deb *4821, el 08/12/2026 a las 12:34."))
        assertEquals("Ref # Pago", Masking.mask("Ref 7f3a-21 Pago"))
    }

    @Test
    fun `how many digit groups an amount has does not show`() {
        // A space, a no-break space or a narrow no-break space between thousands.
        assertEquals("Compra de # € em Lidl", Masking.mask("Compra de 1 042,96 € em Lidl"))
        assertEquals("Compra de #€ em Lidl", Masking.mask("Compra de 1\u00a0042,96\u00a0€ em Lidl"))
        // A merchant whose name holds a digit is masked too: safer than guessing.
        assertEquals("Pagaste COP # en #", Masking.mask("Pagaste COP 1 250 000 en D1"))
    }

    @Test
    fun `words without digits and line breaks stay`() {
        assertEquals("Nequi\nRecibiste plata de Laura Gómez", Masking.mask("Nequi\nRecibiste plata de Laura Gómez"))
        assertEquals("Bancolombia\nCompraste $# en Rappi", Masking.mask("Bancolombia\nCompraste $8.900 en Rappi"))
    }

    @Test
    fun `no digit survives any notice`() {
        val samples = listOf("D1 $12.300", "1.234,56 €", "x9y", "£0.99p", "COP50.000", "12:00\n08/12")
        for (sample in samples) assertEquals(sample, false, Masking.mask(sample).any { it.isDigit() })
    }
}
