import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Enforces the architecture rule: sim/ and content/ are pure TypeScript that could
 * run under any renderer (or none). sim/ must not depend on content/.
 */

const ROOT = join(__dirname, "..");

const FORBIDDEN: { pattern: RegExp; why: string }[] = [
  { pattern: /from\s+["']phaser["']/, why: "imports phaser" },
  { pattern: /from\s+["']react(-dom)?["']/, why: "imports react" },
  { pattern: /\bwindow\./, why: "touches window" },
  { pattern: /\bdocument\./, why: "touches document" },
  { pattern: /\bDate\.now\(/, why: "reads the wall clock" },
  { pattern: /\bperformance\.now\(/, why: "reads the wall clock" },
  { pattern: /\bMath\.random\(/, why: "uses unseeded randomness (use sim/core/rng)" },
  { pattern: /\bsetTimeout\(|\bsetInterval\(/, why: "uses real-time timers" },
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "__tests__" ? [] : sourceFiles(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

function violations(dir: string, extra: { pattern: RegExp; why: string }[] = []): string[] {
  return sourceFiles(join(ROOT, dir)).flatMap((file) => {
    const text = readFileSync(file, "utf8");
    return [...FORBIDDEN, ...extra]
      .filter(({ pattern }) => pattern.test(text))
      .map(({ why }) => `${relative(ROOT, file)} ${why}`);
  });
}

describe("module purity", () => {
  it("sim/ is pure and independent of content/", () => {
    expect(violations("sim", [{ pattern: /from\s+["'][./]*content\//, why: "imports content/" }])).toEqual([]);
  });

  it("content/ is pure", () => {
    expect(violations("content")).toEqual([]);
  });

  it("table/ (document format and compiler) is pure and independent of content/", () => {
    expect(violations("table", [{ pattern: /from\s+["'][./]*content\//, why: "imports content/" }])).toEqual([]);
  });
});
