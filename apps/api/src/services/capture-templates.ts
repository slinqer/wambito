/**
 * Capture templates (spec 2026-12-07 §5.5, §6.2): how to read one shape of a bank's notice.
 * Literal text with the slots `{amount}`, `{merchant}`, `{person}` and `{skip}`, and a kind. The
 * phone runs the same check and matching (Kotlin `Template.kt`); both read the cases of
 * `packages/core/fixtures/capture-templates.json`.
 */
export const TEMPLATE_KINDS = ["expense", "income", "ignore"] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];

const SLOT = /\{([a-z]+)\}/g;
const SLOTS = new Set(["amount", "merchant", "person", "skip"]);

/** The template check: null when usable, else why not. */
export function templateProblem(pattern: string, kind: string): string | null {
  if (!(TEMPLATE_KINDS as readonly string[]).includes(kind)) return "unknown kind";
  if (pattern.length > 300) return "longer than 300 characters";
  const found = [...pattern.matchAll(SLOT)];
  if (found.some((m) => !SLOTS.has(m[1] ?? ""))) return "unknown slot";
  const literal = pattern.replace(SLOT, "");
  if (/[{}]/.test(literal)) return "a stray brace";
  // A `#` is a masked word left as text: it would never match the real notice.
  if (/[0-9#]/.test(literal)) return "a digit in the literal text";
  // Payments are short («pagou {amount} em {merchant}») and always go to review; an `ignore` drops
  // notices without a word, so it must say more.
  if ((literal.match(/\p{L}/gu) ?? []).length < (kind === "ignore" ? 10 : 5))
    return "too few letters";
  const amounts = found.filter((m) => m[1] === "amount");
  if (kind !== "ignore" && amounts.length !== 1) return "not exactly one amount";
  for (let i = 1; i < found.length; i++) {
    const before = found[i - 1];
    const slot = found[i];
    if (before && slot && before.index + before[0].length === slot.index) return "two slots touch";
  }
  for (const amount of amounts) {
    const after = pattern.slice(amount.index + amount[0].length);
    const first = after[0];
    const ends =
      first === undefined ||
      /\s/.test(first) ||
      (!/[\p{L}\p{N}]/u.test(first) && (after.length === 1 || /\s/.test(after[1] ?? "")));
    if (!ends) return "the amount stops inside a number";
  }
  return null;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const SPACE = "[\\s\\u00a0\\u202f]";

/**
 * Whether [pattern] matches the whole [notice]. Any run of spaces matches any other, but a line
 * break needs one: it ends the title, so `{merchant}` on it is the whole title.
 */
export function templateMatches(pattern: string, notice: string): boolean {
  const parts = pattern.split(/\{[a-z]+\}/).map((part) =>
    part.replace(/([\s\u00a0\u202f]+)|[^\s\u00a0\u202f]+/g, (text, spaces) => {
      if (!spaces) return escape(text);
      return spaces.includes("\n") ? `${SPACE}*\\n${SPACE}*` : `${SPACE}+`;
    }),
  );
  // Each slot ends at the first place its next text appears and never tries another (an atomic
  // group, which JavaScript writes as a lookahead and a back reference): with several slots a long
  // notice would else take seconds or more, and this process answers everyone.
  const [start = "", ...rest] = parts;
  const end = rest.pop();
  const slots = rest.map((text, i) => `(?=(.+?${text}))\\${i + 1}`).join("");
  return new RegExp(`^${start}${slots}${end === undefined ? "" : `.+?${end}`}$`, "s").test(notice);
}

/**
 * Why a notice sent to `learn` is not masked as the phone masks (§5.2), or null: no digit, and no
 * `#` stuck to a letter or another `#` (a phone that masked digits alone would send `ABX#K#`).
 */
export function maskedProblem(text: string): string | null {
  if (/\p{N}/u.test(text)) return "a digit";
  if (/#[\p{L}#]|[\p{L}#]#/u.test(text)) return "a # inside a word";
  return null;
}
