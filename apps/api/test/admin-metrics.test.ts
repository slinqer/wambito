import { activityDaily, user } from "@wambito/db";
import { eq } from "@wambito/db/orm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { ADMIN_ID, seedAdmin, verifiedAdmin } from "./admin-helpers.ts";
import { createTestApp, type TestApp } from "./harness.ts";

// A Wednesday: the current ISO week starts on 2026-11-02.
const NOW = new Date("2026-11-04T12:00:00.000Z");
const at = (iso: string) => new Date(`${iso}T10:00:00.000Z`);

interface Metrics {
  withEmail: number;
  guests: number;
  dailyActive: { day: string; count: number }[];
  installsByPlatform: { platform: string; count: number }[];
  versions: { platform: string; appVersion: string; users: number }[];
  locales: { locale: string; count: number }[];
}

describe("admin metrics: installs, daily actives, versions", () => {
  let t: TestApp;
  let headers: { cookie: string };

  beforeAll(async () => {
    t = await createTestApp({ ADMIN_USER_IDS: [ADMIN_ID] }, { now: () => NOW });
    headers = await verifiedAdmin(t, await seedAdmin(t));

    // The admin has no platform: it is the one "unknown" install, created in 2026-08-31's week.
    await t.admin
      .update(user)
      .set({ createdAt: at("2026-09-01"), lastActiveAt: null })
      .where(eq(user.id, ADMIN_ID));
    const make = (
      id: string,
      createdAt: string,
      extra: Partial<typeof user.$inferInsert> = {},
    ): typeof user.$inferInsert => ({
      id,
      name: id,
      email: `${id}@wambito.test`,
      createdAt: at(createdAt),
      ...extra,
    });
    await t.admin.insert(user).values([
      make("a1", "2026-09-16", {
        platform: "android",
        appVersion: "1.2.0",
        lastSeenDay: "2026-11-03",
        locale: "en",
      }),
      make("a2", "2026-09-17", {
        platform: "android",
        appVersion: "1.2.0",
        lastSeenDay: "2026-10-20",
        locale: "en",
      }),
      make("a3", "2026-09-18", {
        platform: "android",
        appVersion: "1.1.0",
        lastSeenDay: "2026-08-01",
      }),
      make("i1", "2026-10-28", {
        platform: "ios",
        appVersion: "2.0.0",
        lastSeenDay: "2026-11-04",
        isAnonymous: true,
        locale: "pt",
      }),
    ]);

    const row = (
      day: string,
      platform: string,
      appVersion: string,
      cohortWeek: string,
      count: number,
    ) => ({ day, platform, appVersion, cohortWeek, hasEmail: true, count });
    await t.admin.insert(activityDaily).values([
      // Two rows on one day add up; the 91st day back (2026-08-06) is outside the 90.
      row("2026-11-03", "android", "1.2.0", "2026-09-14", 4),
      row("2026-11-03", "ios", "2.0.0", "2026-10-26", 2),
      row("2026-11-04", "ios", "2.0.0", "2026-10-26", 1),
      row("2026-08-07", "android", "1.0.0", "2026-08-03", 2),
      row("2026-08-06", "android", "1.0.0", "2026-08-03", 9),
      row("2026-09-22", "android", "1.2.0", "2026-09-14", 2),
      row("2026-09-25", "android", "1.2.0", "2026-09-14", 3),
      row("2026-10-13", "android", "1.2.0", "2026-09-14", 1),
    ]);
  });

  afterAll(async () => {
    await t.stop();
  });

  const metrics = async () => {
    const res = await t.request("GET", "/v1/admin/metrics", { headers });
    expect(res.status).toBe(200);
    return (await res.json()) as Metrics;
  };

  test("metrics: dailyActive, installs by platform and versions on seeded users", async () => {
    const m = await metrics();

    // guests still counts the users without an email.
    expect(m.guests).toBe(1);
    expect(m.withEmail).toBe(4);

    expect(m.dailyActive).toHaveLength(90);
    expect(m.dailyActive[0]).toEqual({ day: "2026-08-07", count: 2 });
    expect(m.dailyActive[89]).toEqual({ day: "2026-11-04", count: 1 });
    const byDay = new Map(m.dailyActive.map((d) => [d.day, d.count]));
    expect(byDay.get("2026-11-03")).toBe(6);
    expect(byDay.get("2026-09-22")).toBe(2);
    expect(byDay.get("2026-08-06")).toBeUndefined();
    expect(m.dailyActive.reduce((sum, d) => sum + d.count, 0)).toBe(2 + 6 + 1 + 2 + 3 + 1);
    expect(m.dailyActive.filter((d) => d.count === 0)).toHaveLength(90 - 6);

    expect(m).not.toHaveProperty("cohorts");

    expect(m.installsByPlatform).toEqual([
      { platform: "android", count: 3 },
      { platform: "ios", count: 1 },
      { platform: "web", count: 0 },
      { platform: "unknown", count: 1 },
    ]);

    // Seen within 30 days only: a3 (2026-08-01) is out.
    expect(m.versions).toEqual([
      { platform: "android", appVersion: "1.2.0", users: 2 },
      { platform: "ios", appVersion: "2.0.0", users: 1 },
    ]);

    // Every account by the app's language, most first, ties by name; a3 and the admin are es.
    expect(m.locales).toEqual([
      { locale: "en", count: 2 },
      { locale: "es", count: 2 },
      { locale: "pt", count: 1 },
    ]);
  });
});
