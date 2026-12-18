package com.wambito.app.capture

import java.time.Instant

/**
 * ActivoBank (Portugal), in Portuguese, seen on a phone of ours:
 * - money sent, "<emoji> Enviou <amount>", and a payment, "<emoji> Pagou <amount>": an expense. The
 *   text names the person's own account ("Da conta <number>."), never read: neither names who got
 *   the money, so the merchant is "ActivoBank" and the person changes it on review;
 * - a transfer received, title "<emoji> Transferência recebida", text "Recebeu uma transferência no
 *   valor de <amount> euros para a conta <number>.": income, from no one named either.
 * Other kinds wait for samples.
 */
object ActivoBankParser : BankParser {
    override val source = CaptureSource.ACTIVOBANK

    private const val MERCHANT = "ActivoBank"

    // Emoji, symbols and spaces: anything but a letter or a digit.
    private const val EMOJI = "[^\\p{L}\\p{N}]*"
    private const val SPACE = "[${Money.SPACES}]+"

    // "💸 Enviou 4,10 EUR", "💸 Pagou 30,38 EUR".
    private val SENT = Regex("^$EMOJI(?i:Enviou|Pagou)$SPACE${Money.PATTERN}$")

    // "🔔 Transferência recebida".
    private val RECEIVED_TITLE = Regex("^$EMOJI(?i:Transferência recebida)$")

    // "Recebeu uma transferência no valor de 30,00 EUR para a conta …", once "euros" is "EUR".
    private val RECEIVED = Regex(
        "^(?i:Recebeu uma transferência no valor de)$SPACE${Money.PATTERN}$SPACE(?i:para a conta)\\b[\\s\\S]*$",
    )

    // The text writes the currency as a word: "30,00 euros", "1,00 euro".
    private val EUROS = Regex("(?i)(?<=\\d)([${Money.SPACES}])euros?\\b")

    override fun parse(title: String?, text: String?, postedAt: Instant): ParsedCapture? {
        val heading = title?.trim() ?: return null
        SENT.matchEntire(heading)?.let { match ->
            val (cents, currency, bareDollar) = Money.read(match, 1) ?: return null
            return ParsedCapture(Kind.EXPENSE, cents, currency, MERCHANT, postedAt, source.wire, bareDollar)
        }
        if (!RECEIVED_TITLE.matches(heading)) return null
        val body = text?.trim()?.replace(EUROS, "$1EUR") ?: return null
        val match = RECEIVED.matchEntire(body) ?: return null
        val (cents, currency, bareDollar) = Money.read(match, 1) ?: return null
        return ParsedCapture(Kind.INCOME, cents, currency, MERCHANT, postedAt, source.wire, bareDollar)
    }
}
