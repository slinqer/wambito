import { isIP } from "node:net";
import { z } from "zod";
import type { Encryption } from "./services/encryption.ts";

const isCidr = (entry: string) => {
  const [ip, prefix] = entry.split("/");
  return Boolean(ip && isIP(ip)) && (prefix === undefined || /^\d{1,3}$/.test(prefix));
};

const csv = (v: string) =>
  v
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

/** Hosts that mean "this machine" from the API's point of view (Docker Desktop's name for the host included). */
const LOCAL_SMTP_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "host.docker.internal"]);

function smtpHostIsLocal(smtpUrl: string | undefined): boolean {
  if (!smtpUrl) return false;
  try {
    return LOCAL_SMTP_HOSTS.has(new URL(smtpUrl).hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * A public key `ECDH-ES` can encrypt to: X25519 (`OKP`) with `x`, or P-256 (`EC`) with `x` and `y`,
 * and no private or symmetric part (`d`, `k`). Anything else would fail only at a token exchange.
 */
function isPublicJwk(value: string): boolean {
  try {
    const jwk = JSON.parse(value) as Record<string, unknown> | null;
    if (typeof jwk !== "object" || jwk === null || Array.isArray(jwk)) return false;
    if ("d" in jwk || "k" in jwk || typeof jwk.x !== "string") return false;
    if (jwk.kty === "OKP") return jwk.crv === "X25519";
    if (jwk.kty === "EC") return jwk.crv === "P-256" && typeof jwk.y === "string";
    return false;
  } catch {
    return false;
  }
}

/** A certificate's SHA-256 fingerprint as keytool and release.sh print it: 32 hex pairs. */
const SHA256_FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

const configSchema = z
  .object({
    DATABASE_URL: z.string().url(),
    /** The owner role. Only development needs it (the API migrates on start); production runs migrations as a separate step. */
    DATABASE_ADMIN_URL: z.string().url().optional(),
    BETTER_AUTH_SECRET: z.string().min(32),
    API_URL: z.string().url(),
    WEB_URL: z.string().url(),
    /**
     * The MCP server's public URL (`https://…/mcp`): the resource its access tokens are issued
     * for (RFC 8707), and the audience the API checks on them. Blank or unset: no MCP, and the
     * API accepts no OAuth access token.
     */
    MCP_URL: z
      .preprocess((v) => (v === "" ? undefined : v), z.string().url().optional())
      .optional(),
    /**
     * The MCP's public key, a JWK as a JSON string (X25519 or P-256, for `ECDH-ES`): the API
     * encrypts the assistant secret to it in the access token's `wk` claim (spec 2026-11-16 §4).
     * Blank or unset: a consent that carries `wk` is refused (503 `assistant_keys_missing`). A
     * private key (`d`) is refused: only the MCP holds that half.
     */
    MCP_WK_PUBLIC_KEY: z
      .preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
        z
          .string()
          .refine(
            isPublicJwk,
            "MCP_WK_PUBLIC_KEY must be a public X25519 or P-256 JWK (JSON, no `d`)",
          )
          .optional(),
      )
      .optional(),
    MAIL_FROM: z.string().min(3),
    RESEND_API_KEY: z.string().optional(),
    SMTP_URL: z.string().optional(),
    /**
     * Accept the SMTP server's self-signed certificate (still over STARTTLS). Only for a mail
     * server on this machine, such as Proton Bridge; refused for any other host.
     */
    SMTP_TLS_INSECURE: z
      .preprocess(
        (v) => (v === "" ? undefined : v),
        z
          .enum(["true", "false"])
          .transform((v) => v === "true")
          .optional(),
      )
      .optional(),
    /**
     * Comma-separated emails that may sign in (case-insensitive). When set, a sign-in code is only
     * sent to these addresses; unset or blank means anyone can ask for one (development, tests).
     */
    SIGN_IN_ALLOWLIST: z
      .string()
      // Set, but naming nobody (" ", ","): refuse to start rather than let everyone in.
      .refine(
        (v) => v === "" || v.split(",").some((email) => email.trim()),
        "SIGN_IN_ALLOWLIST is set but has no emails; remove it to allow everyone",
      )
      .transform((v) =>
        v
          .split(",")
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean),
      )
      .refine(
        (list) => list.every((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)),
        "SIGN_IN_ALLOWLIST must be a comma-separated list of emails",
      )
      .transform((list) => (list.length > 0 ? list : undefined))
      .optional(),
    /**
     * Guest sign-up (`POST /auth/sign-in/anonymous`): an account without an email, for the Android
     * app. On by default, allowlist or not; `false` turns it off (spec §4.1).
     */
    GUEST_SIGNUP: z
      .preprocess(
        (v) => (v === "" || v === undefined ? "true" : v),
        z.enum(["true", "false"]).transform((v) => v === "true"),
      )
      .default(true),
    /**
     * The switch (spec 2026-11-15, section 11): while `true`, every user created from now on is
     * `encrypted` (its finances live only as end-to-end encrypted records under `/v2`); users that
     * exist keep what they have. Off by default, `"true"` or `"false"`, blank = default.
     */
    NEW_USERS_ENCRYPTED: z
      .preprocess(
        (v) => (v === "" || v === undefined ? "false" : v),
        z.enum(["true", "false"]).transform((v) => v === "true"),
      )
      .default(false),
    /**
     * The switch day's migration (spec 2026-11-19 §1): while `true`, `GET /v1/me` offers every
     * `plain` account with an email the move to end-to-end encryption (`migration: "available"`).
     * Off by default, `"true"` or `"false"`, blank = default. Its own flag, not
     * `NEW_USERS_ENCRYPTED`: the web e2e runs with that one on over plain seeded users.
     */
    MIGRATION_OPEN: z
      .preprocess(
        (v) => (v === "" || v === undefined ? "false" : v),
        z.enum(["true", "false"]).transform((v) => v === "true"),
      )
      .default(false),
    /**
     * Comma-separated user ids offered the migration while `MIGRATION_OPEN` is off (the dev
     * stack's seeded test user). Unset or blank: nobody.
     */
    MIGRATION_OPEN_USER_IDS: z
      .string()
      .default("")
      .transform((v) => csv(v)),
    /**
     * The SHA-256 fingerprints of the certificates the Android app is signed with, comma-separated,
     * as release.sh prints them (AA:BB:…, 32 pairs) — the value the web container writes into
     * /.well-known/assetlinks.json. Passkeys from the app (whose origin is
     * `android:apk-key-hash:<that SHA-256>`) are accepted for these; unset or blank, the web only.
     * Read like the web container reads it (spaces, quotes and case ignored), but a value that is
     * not a fingerprint stops the API instead of being skipped: a passkey that never works fails
     * silently on the phone.
     */
    ANDROID_CERT_SHA256: z
      .preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
        z
          .string()
          .transform((v) =>
            v
              .split(",")
              .map((entry) => entry.replace(/[\s"]/g, "").toUpperCase())
              .filter(Boolean),
          )
          .refine(
            (list) => list.every((entry) => SHA256_FINGERPRINT.test(entry)),
            "ANDROID_CERT_SHA256 must be comma-separated SHA-256 fingerprints (AA:BB:…, 32 pairs)",
          )
          .transform((list) => (list.length > 0 ? list : undefined))
          .optional(),
      )
      .optional(),
    /**
     * The Claude API key that writes capture templates (`POST /v1/capture-templates/learn`). Blank
     * or unset: that route answers 503.
     */
    ANTHROPIC_API_KEY: z
      .preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
        z.string().trim().optional(),
      )
      .optional(),
    /**
     * Comma-separated user ids whose phones read bank notices with learned templates; everyone
     * else keeps the app's own parsers. Unset or blank: nobody.
     */
    CAPTURE_TEMPLATE_USER_IDS: z
      .string()
      .default("")
      .transform((v) => csv(v)),
    /**
     * `claude-cli`: the templates come from the Claude Code command line on the developer's own
     * machine instead of the API; refused in production.
     */
    CAPTURE_AI_RUNNER: z.enum(["claude-cli"]).optional(),
    /** The most `learn` calls that reach the AI per day, for the whole server. */
    CAPTURE_AI_DAILY_CAP: z.coerce.number().int().positive().default(1000),
    PORT: z.coerce.number().int().default(3000),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    /** Header carrying the client IP, e.g. a platform header like `fly-client-ip`. */
    CLIENT_IP_HEADER: z.string().min(1).default("x-forwarded-for"),
    /** Comma-separated IPs/CIDRs of our own proxies, stripped from the right of X-Forwarded-For. */
    TRUSTED_PROXIES: z
      .string()
      .default("")
      .transform((v) =>
        v
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean),
      )
      .refine((list) => list.every(isCidr), "TRUSTED_PROXIES must be IPs or CIDR ranges"),
    /**
     * Comma-separated user ids that may use the admin panel (`/v1/admin/*`). Unset or blank: the
     * panel is off and every admin route answers 404.
     */
    ADMIN_USER_IDS: z
      .string()
      .default("")
      .transform((v) => csv(v)),
    /**
     * Comma-separated user ids in the end-to-end encryption preview (stage 2a): `GET /v1/me` says
     * `encryption: "preview"` for them, their finances live only as encrypted records (`/v2`), and
     * sign-up seeds no finance rows for them. Unset or blank: nobody.
     */
    E2E_PREVIEW_USER_IDS: z
      .string()
      .default("")
      .transform((v) => csv(v)),
    /**
     * Optional comma-separated IPs/CIDRs the admin panel answers to (matched against the client
     * address, see `clientIp`). Blank or unset: any address.
     */
    ADMIN_ALLOWED_IPS: z
      .preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
        z
          .string()
          .transform((v) => csv(v))
          .refine(
            (list) => list.every(isCidr),
            "ADMIN_ALLOWED_IPS must be comma-separated IPs or CIDR ranges",
          )
          .optional(),
      )
      .optional(),
    /**
     * The version this build is, as /health reports it (the personal install's up.sh passes
     * the root package.json's version plus the commit, e.g. `1.0.0+1e5ccc2`). Blank or unset: none is reported.
     */
    WAMBITO_VERSION: z
      .preprocess(
        (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
        z.string().trim().optional(),
      )
      .optional(),
    /**
     * End-to-end tests only: pins the API's clock (the "current month" every route works out) to
     * this ISO instant, so tests that read seeded months do not depend on the real date. Refused
     * in production. Blank or unset: the real clock.
     */
    E2E_NOW: z
      .preprocess(
        (v) => (v === "" ? undefined : v),
        z.string().datetime({ offset: true }).pipe(z.coerce.date()).optional(),
      )
      .optional(),
  })
  .refine((c) => c.NODE_ENV === "test" || Boolean(c.RESEND_API_KEY) !== Boolean(c.SMTP_URL), {
    message: "Set exactly one of RESEND_API_KEY or SMTP_URL",
    path: ["RESEND_API_KEY"],
  })
  .refine((c) => c.NODE_ENV !== "development" || Boolean(c.DATABASE_ADMIN_URL), {
    message: "DATABASE_ADMIN_URL is required in development (the API applies migrations on start)",
    path: ["DATABASE_ADMIN_URL"],
  })
  .refine((c) => !c.SMTP_TLS_INSECURE || smtpHostIsLocal(c.SMTP_URL), {
    message:
      "SMTP_TLS_INSECURE only works with an SMTP_URL on this machine (localhost, 127.0.0.1, [::1] or host.docker.internal)",
    path: ["SMTP_TLS_INSECURE"],
  })
  .refine((c) => c.NODE_ENV !== "production" || c.CAPTURE_AI_RUNNER !== "claude-cli", {
    message:
      "CAPTURE_AI_RUNNER=claude-cli is the demo's, on a developer's machine; production refuses it",
    path: ["CAPTURE_AI_RUNNER"],
  })
  .refine((c) => c.NODE_ENV !== "production" || c.E2E_NOW === undefined, {
    message: "E2E_NOW pins the clock for end-to-end tests; production refuses it",
    path: ["E2E_NOW"],
  })
  .refine(
    (c) =>
      c.NODE_ENV !== "production" ||
      c.CLIENT_IP_HEADER !== "x-forwarded-for" ||
      c.TRUSTED_PROXIES.length > 0,
    {
      message:
        "In production set TRUSTED_PROXIES (your proxy ranges) or CLIENT_IP_HEADER (a platform header); a bare X-Forwarded-For is spoofable",
      path: ["TRUSTED_PROXIES"],
    },
  );

export type Config = z.infer<typeof configSchema>;

/**
 * The path every route lives under: API_URL's pathname without a trailing slash. "/api" when the
 * web origin proxies /api to the API (so Better Auth cookies are first-party), "" when the API is
 * served from its own origin.
 */
export function apiPathPrefix(config: Pick<Config, "API_URL">): string {
  return new URL(config.API_URL).pathname.replace(/\/+$/, "");
}

/**
 * Whether the account keeps its finances only as encrypted records: listed in
 * `E2E_PREVIEW_USER_IDS`, `encrypted` (born while `NEW_USERS_ENCRYPTED` was on, or migrated), or
 * `migrating` (its finances are moving into records; old clients must not write `/v1`).
 */
export function isPreviewAccount(
  config: Pick<Config, "E2E_PREVIEW_USER_IDS">,
  user: { id: string; encryption: Encryption },
): boolean {
  return user.encryption !== "plain" || config.E2E_PREVIEW_USER_IDS.includes(user.id);
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  return configSchema.parse(env);
}
