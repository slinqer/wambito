import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { captureAiOf, claudeApi, claudeCli } from "../src/services/capture-ai.ts";

// A fake `claude` records its arguments, its folder and its stdin, then answers as Claude Code does.
let bin: string;
beforeAll(async () => {
  bin = await mkdtemp(join(tmpdir(), "fake-claude-"));
  await writeFile(
    join(bin, "claude"),
    `#!/bin/sh
for a in "$@"; do printf '%s\\n' "$a"; done > "${bin}/args"
pwd > "${bin}/cwd"
ls -A > "${bin}/files"
cat > "${bin}/stdin"
echo '{"is_error":false,"structured_output":{"pattern":"p","kind":"ignore"}}'
`,
  );
  await chmod(join(bin, "claude"), 0o755);
});
afterAll(() => rm(bin, { recursive: true, force: true }));

test("the demo's Claude Code runs with nothing of this machine's setup, in an empty folder", async () => {
  const answer = await claudeCli({ command: join(bin, "claude") })("Compraste $# en Tienda");
  expect(answer).toEqual({ pattern: "p", kind: "ignore" });
  const args = (await readFile(join(bin, "args"), "utf8")).split("\n");
  for (const flag of ["-p", "--safe-mode", "--strict-mcp-config", "--no-session-persistence"]) {
    expect(args).toContain(flag);
  }
  expect(args[args.indexOf("--tools") + 1]).toBe("");
  expect(args).not.toContain("--mcp-config");
  expect(await readFile(join(bin, "files"), "utf8")).toBe("");
  expect(await readFile(join(bin, "cwd"), "utf8")).toContain("wambito-capture-ai-");
  expect(await readFile(join(bin, "stdin"), "utf8")).toBe("Compraste $# en Tienda");
  // The notice is never in the arguments: only on stdin.
  expect(args.join(" ")).not.toContain("Tienda");
});

test("an error answer or a failing command rejects", async () => {
  await expect(claudeCli({ command: join(bin, "missing") })("x")).rejects.toThrow();
});

/** The Claude API, answered here: what was asked, and [reply] as its answer. */
function fakeApi(reply: object) {
  const asked: { url: string; body: Record<string, unknown> }[] = [];
  const ai = claudeApi({
    apiKey: "test-key",
    fetch: async (url, init) => {
      asked.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return Response.json({ type: "message", role: "assistant", usage: {}, ...reply });
    },
  });
  return { ai, asked };
}

test("the Claude API gets the notice as data and answers the template", async () => {
  const text = JSON.stringify({ pattern: "p", kind: "ignore" });
  const { ai, asked } = fakeApi({ stop_reason: "end_turn", content: [{ type: "text", text }] });
  expect(await ai("Compraste $# en Tienda")).toEqual({ pattern: "p", kind: "ignore" });
  expect(asked).toHaveLength(1);
  expect(asked[0]?.url).toBe("https://api.anthropic.com/v1/messages");
  expect(asked[0]?.body).toMatchObject({
    model: "claude-haiku-5-5",
    messages: [{ role: "user", content: "Compraste $# en Tienda" }],
    output_config: { format: { type: "json_schema" } },
  });
  // The notice is never among the instructions.
  expect(asked[0]?.body.system).not.toContain("Tienda");
});

test("a refusal or a cut-off answer rejects", async () => {
  const text = JSON.stringify({ pattern: "p", kind: "ignore" });
  for (const stop_reason of ["refusal", "max_tokens"])
    await expect(
      fakeApi({ stop_reason, content: [{ type: "text", text }] }).ai("x"),
    ).rejects.toThrow();
});

test("the runner is the API when there is a key, and none without one", () => {
  expect(captureAiOf({ ANTHROPIC_API_KEY: "k" })).toBeDefined();
  expect(captureAiOf({})).toBeUndefined();
});
