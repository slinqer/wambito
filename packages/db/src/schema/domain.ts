import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  char,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { v7 as uuidv7 } from "uuid";
import { session, user } from "./auth.ts";

/** Postgres `bytea` as a plain `Uint8Array` (the driver hands back a Buffer; it is copied out). */
const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => new Uint8Array(value),
  toDriver: (value) => value,
});

const id = () =>
  uuid("id")
    .primaryKey()
    .$defaultFn(() => uuidv7());
const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
const money = (name: string) => bigint(name, { mode: "number" });
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const categoryKind = pgEnum("category_kind", ["expense", "income"]);
export const transactionStatus = pgEnum("transaction_status", ["paid", "pending"]);
export const transactionSource = pgEnum("transaction_source", [
  "app",
  "web",
  "widget",
  "mcp",
  "import",
  "recurrence",
  "capture",
]);
export const recurrenceFrequency = pgEnum("recurrence_frequency", ["monthly", "yearly"]);
export const importSource = pgEnum("import_source", ["budge"]);
export const importStatus = pgEnum("import_status", ["preview", "confirmed", "reverted"]);

export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    userId: userId(),
    name: text("name").notNull(),
    currency: char("currency", { length: 3 }).notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex("accounts_one_default").on(t.userId).where(sql`${t.isDefault}`)],
);

export const categories = pgTable(
  "categories",
  {
    id: id(),
    userId: userId(),
    name: text("name").notNull(),
    kind: categoryKind("kind").notNull(),
    icon: text("icon").notNull(),
    color: text("color").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    /** Marks a built-in category the app looks up by key (e.g. the `other` fallback of a capture). */
    systemKey: text("system_key"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("categories_active_name")
      .on(t.userId, sql`lower(${t.name})`)
      .where(sql`${t.archivedAt} is null`),
    uniqueIndex("categories_system_key")
      .on(t.userId, t.kind, t.systemKey)
      .where(sql`${t.systemKey} is not null and ${t.archivedAt} is null`),
  ],
);

export const categoryBudgets = pgTable(
  "category_budgets",
  {
    id: id(),
    userId: userId(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    amount: money("amount").notNull(),
    effectiveFrom: date("effective_from").notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("category_budgets_month").on(t.categoryId, t.effectiveFrom)],
);

export const recurrences = pgTable("recurrences", {
  id: id(),
  userId: userId(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  amount: money("amount").notNull(),
  frequency: recurrenceFrequency("frequency").notNull(),
  dayOfMonth: integer("day_of_month").notNull(),
  monthOfYear: integer("month_of_year"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  ...timestamps,
});

export const imports = pgTable("imports", {
  id: id(),
  userId: userId(),
  source: importSource("source").notNull(),
  fileHash: text("file_hash").notNull(),
  status: importStatus("status").notNull().default("preview"),
  stats: jsonb("stats").notNull(),
  payload: jsonb("payload"),
  ...timestamps,
});

export const transactions = pgTable(
  "transactions",
  {
    id: id(),
    userId: userId(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    amount: money("amount").notNull(),
    currency: char("currency", { length: 3 }).notNull(),
    date: date("date").notNull(),
    status: transactionStatus("status").notNull().default("paid"),
    note: text("note"),
    recurrenceId: uuid("recurrence_id").references(() => recurrences.id, { onDelete: "set null" }),
    /** First day of the month a recurrence occurrence belongs to; stays put if the user moves its date. */
    occurrenceMonth: date("occurrence_month"),
    importId: uuid("import_id").references(() => imports.id, { onDelete: "set null" }),
    source: transactionSource("source").notNull(),
    externalHash: text("external_hash"),
    /** A captured bank notification waiting for the user to confirm it. */
    needsReview: boolean("needs_review").notNull().default(false),
    captureSource: text("capture_source"),
    /** When the notification was posted on the phone; the duplicate window runs on it. */
    capturedAt: timestamp("captured_at", { withTimezone: true }),
    /** `merchantKey` of the merchant as notified, so renaming the row still teaches that merchant. */
    captureMerchantKey: text("capture_merchant_key"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("transactions_user_date").on(t.userId, t.date),
    index("transactions_user_category_date").on(t.userId, t.categoryId, t.date),
    uniqueIndex("transactions_recurrence_month")
      .on(t.recurrenceId, t.occurrenceMonth)
      .where(sql`${t.recurrenceId} is not null`),
    uniqueIndex("transactions_external_hash").on(t.userId, t.externalHash),
    index("transactions_user_capture")
      .on(t.userId, t.capturedAt)
      .where(sql`${t.capturedAt} is not null`),
  ],
);

/** The category the user last chose for a merchant, so the next capture from it lands there. */
export const merchantCategories = pgTable(
  "merchant_categories",
  {
    id: id(),
    userId: userId(),
    merchantKey: text("merchant_key").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [uniqueIndex("merchant_categories_key").on(t.userId, t.merchantKey)],
);

export const idempotencyKeys = pgTable(
  "idempotency_keys",
  {
    userId: userId(),
    key: text("key").notNull(),
    requestHash: text("request_hash").notNull(),
    status: integer("status").notNull(),
    body: jsonb("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] })],
);

/** Per-email throttle for sign-in emails. Not user-scoped, so no RLS. */
export const emailThrottle = pgTable("email_throttle", {
  email: text("email").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull(),
});

/**
 * Admin actions, append-only: the app role has no UPDATE/DELETE (see `grantAppRole`). No foreign
 * keys, so a row outlives the user it names. Not user-scoped.
 */
export const adminAudit = pgTable(
  "admin_audit",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    adminUserId: text("admin_user_id"),
    action: text("action").notNull(),
    targetUserId: text("target_user_id"),
    emailHash: text("email_hash"),
    reason: text("reason"),
    detail: jsonb("detail"),
  },
  (t) => [
    index("admin_audit_at_idx").on(t.at.desc()),
    index("admin_audit_target_idx").on(t.targetUserId),
  ],
);

/** When an admin session last re-verified. Goes with the session. */
export const adminVerification = pgTable("admin_verification", {
  sessionId: text("session_id")
    .primaryKey()
    .references(() => session.id, { onDelete: "cascade" }),
  verifiedAt: timestamp("verified_at", { withTimezone: true }).notNull(),
});

/** A pending email change an admin started; only the token's hash is stored. */
export const emailChange = pgTable("email_change", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  newEmail: text("new_email").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/**
 * End-to-end encrypted records (spec 2026-11-08 section 5.1). The server stores `body` as opaque
 * bytes. `id` is made by the client; `version` comes from `records_version_seq` and is raised on
 * every write with `set version = nextval('records_version_seq')`.
 */
export const records = pgTable(
  "records",
  {
    id: uuid("id").primaryKey(),
    userId: userId(),
    type: text("type").notNull(),
    version: bigint("version", { mode: "number" })
      .notNull()
      .default(sql`nextval('records_version_seq')`),
    deleted: boolean("deleted").notNull().default(false),
    keyV: smallint("key_v").notNull(),
    encV: smallint("enc_v").notNull(),
    body: bytea("body"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("records_user_version").on(t.userId, t.version),
    check("records_live_body", sql`${t.deleted} or ${t.body} is not null`),
  ],
);

/** Copies of the data key wrapped by a passkey, the recovery key, a device or an assistant. */
export const keyWraps = pgTable(
  "key_wraps",
  {
    id: id(),
    userId: userId(),
    kind: text("kind").notNull(),
    ref: text("ref"),
    keyV: smallint("key_v").notNull(),
    wrapped: bytea("wrapped").notNull(),
    publicKey: bytea("public_key"),
    attestation: bytea("attestation"),
    label: text("label"),
    /** The Better Auth session that registered a device wrap; null once that session is gone. */
    sessionId: text("session_id").references(() => session.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  },
  (t) => [
    check("key_wraps_session_device", sql`${t.kind} = 'device' or ${t.sessionId} is null`),
    check("key_wraps_kind", sql`${t.kind} in ('passkey', 'recovery', 'device', 'assistant')`),
    check(
      "key_wraps_device_attestation",
      sql`${t.kind} <> 'device' or (${t.attestation} is not null and octet_length(${t.attestation}) = 32 and ${t.publicKey} is not null and octet_length(${t.publicKey}) = 32)`,
    ),
    uniqueIndex("key_wraps_one_recovery").on(t.userId).where(sql`${t.kind} = 'recovery'`),
    uniqueIndex("key_wraps_ref").on(t.userId, t.kind, t.ref).where(sql`${t.ref} is not null`),
  ],
);

/** One link per rotation: the previous data key sealed under the new one (60 bytes). */
export const keyLinks = pgTable(
  "key_links",
  {
    userId: userId(),
    keyV: smallint("key_v").notNull(),
    link: bytea("link").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.keyV] }),
    check("key_links_link_len", sql`octet_length(${t.link}) = 60`),
    check("key_links_key_v", sql`${t.keyV} >= 2`),
  ],
);

/** A new device waiting to be approved by a signed-in one. */
export const pairingRequests = pgTable(
  "pairing_requests",
  {
    id: id(),
    userId: userId(),
    code: text("code").notNull(),
    commitment: bytea("commitment").notNull(),
    approverKey: bytea("approver_key"),
    publicKey: bytea("public_key"),
    keyV: smallint("key_v"),
    sealed: bytea("sealed"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex("pairing_requests_code").on(t.userId, t.code),
    check("pairing_requests_commitment_len", sql`octet_length(${t.commitment}) = 32`),
    check(
      "pairing_requests_approver_key_len",
      sql`${t.approverKey} is null or octet_length(${t.approverKey}) = 32`,
    ),
    check(
      "pairing_requests_public_key_len",
      sql`${t.publicKey} is null or octet_length(${t.publicKey}) = 32`,
    ),
  ],
);

/**
 * A browser waiting to be signed in by the phone (spec 2026-11-15 section 8): the same relay as
 * `pairing_requests`, opened with no session. `poll_hash` is the SHA-256 of the poll secret only
 * the browser holds; `user_id` is bound by the phone's approval. No row-level security: it is read
 * before the user is known, by `code` or by `id` and `poll_hash`.
 */
export const signinRequests = pgTable(
  "signin_requests",
  {
    id: id(),
    code: text("code").notNull().unique(),
    commitment: bytea("commitment").notNull(),
    pollHash: bytea("poll_hash").notNull(),
    label: text("label").notNull(),
    remember: boolean("remember").notNull(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    approverKey: bytea("approver_key"),
    publicKey: bytea("public_key"),
    keyV: smallint("key_v"),
    sealed: bytea("sealed"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    check("signin_requests_commitment_len", sql`octet_length(${t.commitment}) = 32`),
    check("signin_requests_poll_hash_len", sql`octet_length(${t.pollHash}) = 32`),
    check("signin_requests_label_len", sql`char_length(${t.label}) between 1 and 64`),
    check(
      "signin_requests_approver_key_len",
      sql`${t.approverKey} is null or octet_length(${t.approverKey}) = 32`,
    ),
    check(
      "signin_requests_public_key_len",
      sql`${t.publicKey} is null or octet_length(${t.publicKey}) = 32`,
    ),
  ],
);

/** Highest record version whose tombstones were purged, per person: older clients must resync. */
export const recordPurges = pgTable("record_purges", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  throughVersion: bigint("through_version", { mode: "number" }).notNull(),
});

/**
 * What lets a recovery key sign in (spec 2026-11-15): the SHA-256 of the key's lookup and auth
 * bytes (HKDF of the recovery secret, `recoveryVerifier` in @wambito/crypto), one per person. No
 * row-level security: it is read before the user is known, by `lookup_hash`.
 */
export const recoveryVerifiers = pgTable(
  "recovery_verifiers",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    lookupHash: bytea("lookup_hash").notNull().unique(),
    authHash: bytea("auth_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("recovery_verifiers_lookup_hash_len", sql`octet_length(${t.lookupHash}) = 32`),
    check("recovery_verifiers_auth_hash_len", sql`octet_length(${t.authHash}) = 32`),
  ],
);

/**
 * The count of people active per local day (spec 2026-11-15 §9): an aggregate with no user id, so
 * it keeps no per-person history. `cohort_week` is the Monday (UTC) of the user's `created_at`;
 * `app_version` is `''` when the app sent none. No row-level security (plan decision 4): it has no
 * user to filter on, and only `markSeen` and the admin metrics touch it.
 */
export const activityDaily = pgTable(
  "activity_daily",
  {
    day: date("day", { mode: "string" }).notNull(),
    platform: text("platform").notNull(),
    appVersion: text("app_version").notNull().default(""),
    cohortWeek: date("cohort_week", { mode: "string" }).notNull(),
    hasEmail: boolean("has_email").notNull(),
    count: integer("count").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.platform, t.appVersion, t.cohortWeek, t.hasEmail] })],
);

/**
 * Sessions the server ended on purpose (spec 2026-11-15 §10): the SHA-256 of the session token
 * (a 401 has only the token), so the phone hears why (`device_removed`) instead of a bare 401.
 * Purged after 90 days (`purgeEndedSessions`). No row-level security (plan decision 4): it is read
 * before the user is known, and holds no user id.
 */
export const endedSessions = pgTable(
  "ended_sessions",
  {
    sessionHash: bytea("session_hash").primaryKey(),
    reason: text("reason").notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("ended_sessions_session_hash_len", sql`octet_length(${t.sessionHash}) = 32`),
    check("ended_sessions_reason", sql`${t.reason} = 'device_removed'`),
  ],
);

/**
 * Users the inactivity cleanup deleted: the SHA-256 of the user id, nothing else, kept for good
 * (plan decision 2), so a phone that comes back hears `user_deleted`. No row-level security (plan
 * decision 4): it is read before the user is known.
 */
export const deletedUsers = pgTable(
  "deleted_users",
  {
    userHash: bytea("user_hash").primaryKey(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("deleted_users_user_hash_len", sql`octet_length(${t.userHash}) = 32`)],
);

/**
 * Capture templates (spec 2026-12-07 §6.1): how to read one shape of a bank's notice, as the AI
 * wrote it and the check accepted it. Shapes only: never a notice, an amount or a user id, so no
 * row-level security. `uses` counts the `learn` calls answered with it. `pulled`: an admin took it
 * back; it is never handed out again and phones drop it.
 */
export const captureTemplates = pgTable(
  "capture_templates",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    package: text("package").notNull(),
    pattern: text("pattern").notNull(),
    kind: text("kind", { enum: ["expense", "income", "ignore"] }).notNull(),
    status: text("status", { enum: ["active", "pulled"] })
      .notNull()
      .default("active"),
    uses: integer("uses").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("capture_templates_shape").on(t.package, t.pattern, t.kind),
    check("capture_templates_kind", sql`${t.kind} in ('expense', 'income', 'ignore')`),
    check("capture_templates_status", sql`${t.status} in ('active', 'pulled')`),
  ],
);

/** Tables protected by row-level security on `user_id`. */
export const RLS_TABLES = [
  "accounts",
  "categories",
  "category_budgets",
  "recurrences",
  "imports",
  "transactions",
  "merchant_categories",
  "idempotency_keys",
  "records",
  "key_wraps",
  "pairing_requests",
  "record_purges",
  "key_links",
] as const;
