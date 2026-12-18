import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { claudeCli } from "../src/services/capture-ai.ts";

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
