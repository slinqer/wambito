package com.wambito.app.capture

/**
 * What may leave the phone of a notice (spec 5.2): every word holding a digit becomes one `#`,
 * keeping only a currency symbol at its start or end, so neither an amount, nor how many digits it
 * has, nor any letter of a code like `ABX9K2` leaves. Words are split on spaces only: a no-break
 * space between thousands keeps an amount in one word.
 */
internal object Masking {
    private val WORD_WITH_DIGIT = Regex("""[^ \t\n\r]*\d[^ \t\n\r]*""")
    private val LEADING = Regex("""^(?:US\$|[$€£])""")
    private val TRAILING = Regex("""[$€£]$""")

    // "1 042,96" is three words; "# # #" would still say the amount has thousands.
    private val HASH_RUN = Regex("""#(?:[ ${Money.SPACES}]+#)+""")

    fun mask(text: String): String =
        WORD_WITH_DIGIT.replace(text) { word ->
            val before = LEADING.find(word.value)?.value
            val after = if (before == null) TRAILING.find(word.value)?.value else null
            (before ?: "") + "#" + (after ?: "")
        }.replace(HASH_RUN, "#")
}
