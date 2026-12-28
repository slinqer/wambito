package com.wambito.app.capture

import java.time.Instant

/**
 * How to read one shape of a bank's notice (spec 5.5, 6.2): literal text with the slots
 * `{amount}` (money and its currency), `{merchant}`, `{person}` and `{skip}` (anything else that
 * varies), and a kind, `expense`, `income` or `ignore`. Made from the masked notice, it matches the
 * masked and the real one alike, since a slot covers whole words. The cases are the shared fixture
 * `packages/core/fixtures/capture-templates.json`.
 */
data class Template(val pattern: String, val kind: String) {
    sealed interface Read {
        data class Capture(val capture: ParsedCapture) : Read

        data object Ignore : Read

        /** It matched, but its amount reads as no money: nothing is captured. */
        data object Unreadable : Read
    }

    private val slots = SLOT.findAll(pattern).map { it.groupValues[1] }.toList()

    private val regex: Regex by lazy {
        val literal = SLOT.split(pattern).map { part ->
            // Any run of spaces matches any other, the no-break spaces of a notice included. A line
            // break needs one: it ends the title, so {merchant} on it is the whole title.
            val breaks = SPACES.findAll(part).map { if ('\n' in it.value) "$SPACE*\\n$SPACE*" else "$SPACE+" }.toList()
            part.split(SPACES).map { Regex.escape(it) }.reduceIndexed { i, all, word -> all + breaks[i - 1] + word }
        }
        Regex(
            "^" + literal.first() + slots.indices.joinToString("") {
                // An amount keeps its currency when another slot follows: "10,97 € (11,99 US$)".
                val slot = (if (slots[it] == "amount") "(${Money.LOOSE}|.+?)" else "(.+?)") + literal[it + 1]
                // As on the server, a slot ends at the first place its next text appears and never
                // tries another: a long notice would else hold the listener for seconds or more.
                if (it < slots.lastIndex) "(?>$slot)" else slot
            } + "$",
            RegexOption.DOT_MATCHES_ALL,
        )
    }

    /** How much literal text it has: the more, the more specific. */
    val literalLength: Int get() = SLOT.replace(pattern, "").length

    fun matches(notice: String): Boolean = regex.matches(notice)

    /** What the real [notice] says, or null when it does not match. [app] names a notice with no merchant. */
    fun read(notice: String, postedAt: Instant, source: String, app: String): Read? {
        val match = regex.matchEntire(notice) ?: return null
        if (kind == "ignore") return Read.Ignore
        fun slot(name: String) = slots.indexOf(name).takeIf { it >= 0 }?.let { match.groupValues[it + 1].trim() }
        val money = slot("amount")?.let { AMOUNT.matchEntire(Money.withCodes(it)) }?.let { Money.read(it, 1) } ?: return Read.Unreadable
        val merchant = (slot("merchant") ?: slot("person"))?.takeIf { it.isNotEmpty() } ?: app
        return Read.Capture(
            ParsedCapture(
                if (kind == "income") Kind.INCOME else Kind.EXPENSE,
                money.cents,
                money.currency,
                merchant.take(MAX_MERCHANT),
                postedAt,
                source,
                money.bareDollar,
            ),
        )
    }

    companion object {
        private val SLOT = Regex("""\{([a-z]+)\}""")
        private const val SPACE = """[\s\u00a0\u202f]"""
        private val SPACES = Regex("$SPACE+")
        private val AMOUNT = Regex(Money.PATTERN)
        private val KINDS = setOf("expense", "income", "ignore")
        private val SLOTS = setOf("amount", "merchant", "person", "skip")
        private const val MAX_MERCHANT = 120

        /** The template check (spec 6.2), the same as the server's: null when usable, else why not. */
        fun problem(pattern: String, kind: String): String? {
            if (kind !in KINDS) return "unknown kind"
            if (pattern.length > 300) return "longer than 300 characters"
            val found = SLOT.findAll(pattern).toList()
            if (found.any { it.groupValues[1] !in SLOTS }) return "unknown slot"
            val literal = SLOT.replace(pattern, "")
            if ('{' in literal || '}' in literal) return "a stray brace"
            // A `#` is a masked word left as text: it would never match the real notice.
            if (literal.any { it.isDigit() || it == '#' }) return "a digit in the literal text"
            // Payments are short and always go to review; an `ignore` drops notices without a word.
            if (literal.count { it.isLetter() } < (if (kind == "ignore") 10 else 5)) return "too few letters"
            val amounts = found.filter { it.groupValues[1] == "amount" }
            if (kind != "ignore" && amounts.size != 1) return "not exactly one amount"
            if (found.zipWithNext().any { (a, b) -> a.range.last + 1 == b.range.first }) return "two slots touch"
            for (amount in amounts) {
                val after = pattern.substring(amount.range.last + 1)
                val ends = after.isEmpty() || after[0].isWhitespace() ||
                    (!after[0].isLetterOrDigit() && (after.length == 1 || after[1].isWhitespace()))
                if (!ends) return "the amount stops inside a number"
            }
            return null
        }

        /** A notice as a template reads it: its title and text, joined by a line break. */
        fun notice(title: String?, text: String?): String =
            listOfNotNull(title?.trim(), text?.trim()).filter { it.isNotEmpty() }.joinToString("\n")

        /** The order templates are tried in: the most literal text first. */
        fun ranked(templates: List<Template>): List<Template> = templates.sortedByDescending { it.literalLength }
    }
}
