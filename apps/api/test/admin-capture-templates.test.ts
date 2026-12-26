import { readFileSync } from "node:fs";
import { captureTemplates } from "@wambito/db";
import { afterAll, beforeAll, expect, test } from "vitest";
import { ADMIN_ID, seedAdmin, verifiedAdmin } from "./admin-helpers.ts";
import { createTestApp, type TestApp } from "./harness.ts";

let t: TestApp;
let headers: { cookie: string };

beforeAll(async () => {
  t = await createTestApp({ ADMIN_USER_IDS: [ADMIN_ID] });
  headers = await verifiedAdmin(t, await seedAdmin(t));
});
afterAll(() => t?.stop());

type Template = { id: string; package: string; status: string; pattern: string; kind: string };
const list = async () =>
  (
    (await (await t.request("GET", "/v1/admin/capture-templates", { headers })).json()) as {
      templates: Template[];
    }
  ).templates;
const act = (id: string, verb: string, body: object = { reason: "Reads the date as the shop" }) =>
  t.request("POST", `/v1/admin/capture-templates/${id}/${verb}`, { headers, body });

test("starts with the official templates, the ones the phone's tests check against its parsers", async () => {
  const { official } = JSON.parse(
    readFileSync(
      new URL("../../../packages/core/fixtures/capture-templates.json", import.meta.url),
      "utf8",
    ),
  ) as { official: { package: string; pattern: string; kind: string; notices: string[] }[] };
  const shape = (t: { package: string; pattern: string; kind: string }) =>
    `${t.package}|${t.pattern}|${t.kind}`;
  expect((await list()).map(shape).sort()).toEqual(official.map(shape).sort());
  await t.admin.delete(captureTemplates);
});

test("lists, pulls and restores a template, each action with its reason in the audit", async () => {
  expect(await list()).toEqual([]);
  await t.admin.insert(captureTemplates).values({
    package: "com.example.bank",
    pattern: "Pagaste {amount} en {merchant}",
    kind: "expense",
  });
  const [template] = await list();
  expect(template).toMatchObject({ package: "com.example.bank", status: "active", uses: 1 });
  const id = template?.id ?? "";

  expect((await act(id, "pull", {})).status).toBe(422);
  expect((await act(id, "pull")).status).toBe(204);
  expect((await list())[0]?.status).toBe("pulled");
  expect((await act(id, "restore")).status).toBe(204);
  expect((await list())[0]?.status).toBe("active");
  expect((await act("missing", "pull")).status).toBe(404);

  const audit = (await (await t.request("GET", "/v1/admin/audit", { headers })).json()) as {
    entries: { action: string }[];
  };
  expect(audit.entries.slice(0, 2)).toMatchObject([
    { action: "capture_template.restore", detail: { templateId: id, package: "com.example.bank" } },
    { action: "capture_template.pull", reason: "Reads the date as the shop", targetUserId: null },
  ]);
});
