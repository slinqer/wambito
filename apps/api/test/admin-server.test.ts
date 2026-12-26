import { afterEach, expect, test } from "vitest";
import type { Config } from "../src/config.ts";
import { ADMIN_ID, seedAdmin, verifiedAdmin } from "./admin-helpers.ts";
import { createTestApp, type TestApp } from "./harness.ts";

let t: TestApp | undefined;
afterEach(async () => {
  await t?.stop();
  t = undefined;
});

const MCP_KEY = '{"crv":"X25519","x":"CMdyb71RFPM5XsuizCiPU7FSFoa-3_D3pGaX9uFe3Ek","kty":"OKP"}';

async function serverInfo(config: Partial<Config>) {
  t = await createTestApp({ ADMIN_USER_IDS: [ADMIN_ID], ...config });
  const headers = await verifiedAdmin(t, await seedAdmin(t));
  const res = await t.request("GET", "/v1/admin/server", { headers });
  expect(res.status).toBe(200);
  return { text: await res.clone().text(), body: await res.json(), config: t.config };
}

test("the server's settings: what is off or unset says so", async () => {
  const { body, config } = await serverInfo({
    NEW_USERS_ENCRYPTED: false,
    GUEST_SIGNUP: false,
    MCP_WK_PUBLIC_KEY: undefined,
    ADMIN_ALLOWED_IPS: undefined,
    WAMBITO_VERSION: undefined,
  });
  expect(body).toEqual({
    address: new URL(config.WEB_URL).host,
    version: null,
    newUsersEncrypted: false,
    guestSignup: false,
    assistantsEncrypted: false,
    adminCount: 1,
    ipLimited: false,
  });
});

test("the server's settings: what is set shows only that it is, never its value", async () => {
  const { body, text } = await serverInfo({
    ADMIN_USER_IDS: [ADMIN_ID, "another-admin-id"],
    NEW_USERS_ENCRYPTED: true,
    GUEST_SIGNUP: true,
    MCP_URL: "http://localhost:3001/mcp",
    MCP_WK_PUBLIC_KEY: MCP_KEY,
    ADMIN_ALLOWED_IPS: ["0.0.0.0/0", "::/0"],
    WAMBITO_VERSION: "1.2.3+abc1234",
  });
  expect(body).toMatchObject({
    version: "1.2.3+abc1234",
    newUsersEncrypted: true,
    guestSignup: true,
    assistantsEncrypted: true,
    adminCount: 2,
    ipLimited: true,
  });
  for (const value of ["CMdyb71RFPM5", "another-admin-id", ADMIN_ID, "0.0.0.0"])
    expect(text).not.toContain(value);
});
