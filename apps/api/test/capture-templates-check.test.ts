import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  maskedProblem,
  templateMatches,
  templateProblem,
} from "../src/services/capture-templates.ts";

// The cases the phone's TemplateTest reads too.
const fixture = JSON.parse(
  readFileSync(
    new URL("../../../packages/core/fixtures/capture-templates.json", import.meta.url),
    "utf8",
  ),
) as {
  check: { pattern: string; kind: string; ok: boolean }[];
  read: { pattern: string; masked: string }[];
  noMatch: { pattern: string; masked: string }[];
};

describe("the template check", () => {
  test.each(fixture.check)("$pattern ($kind)", ({ pattern, kind, ok }) => {
    expect(templateProblem(pattern, kind) === null).toBe(ok);
  });
});

describe("matching a masked notice", () => {
  test("a template matches the notice it was made from", () => {
    for (const { pattern, masked } of fixture.read)
      expect(templateMatches(pattern, masked)).toBe(true);
  });
  test("and not another one", () => {
    for (const { pattern, masked } of fixture.noMatch)
      expect(templateMatches(pattern, masked)).toBe(false);
  });
  test("a long notice that does not match is refused at once", () => {
    const started = performance.now();
    const pattern = "{skip} {skip} {skip} {skip} {skip} Pagou {amount}";
    expect(templateMatches(pattern, "ab ".repeat(140))).toBe(false);
    expect(performance.now() - started).toBeLessThan(200);
  });
});

describe("a notice masked as the phone masks", () => {
  test("has no digit and no # inside a word", () => {
    expect(maskedProblem("Compraste $# en Tienda con tu T.Deb # el #")).toBeNull();
    expect(maskedProblem("Compraste # € en Lidl")).toBeNull();
    expect(maskedProblem("Compraste $135.300 en Tienda")).not.toBeNull();
    expect(maskedProblem("Tu clave es ABX#K#")).not.toBeNull();
    expect(maskedProblem("Pagaste ## en X")).not.toBeNull();
  });
});
