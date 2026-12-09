import { describe, expect, it } from "vitest";
import { BLANK_DOC } from "../../content/tables/blank";
import { TABLE_LIBRARY } from "../../content/tables/library";
import { NEBULA_DOC } from "../../content/tables/nebula";
import { compileTable, pathPoints } from "../compile";
import type { TableDoc } from "../doc";
import { validateTable } from "../validate";

describe("pathPoints", () => {
  it("keeps straight runs between corners as single segments", () => {
    const pts = pathPoints([
      { x: 0, y: 0 },
      { x: 100, y: 0, corner: true },
      { x: 100, y: 100 },
    ]);
    expect(pts).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ]);
  });

  it("curves smoothly through points that aren't corners", () => {
    const pts = pathPoints([
      { x: 0, y: 0 },
      { x: 100, y: 50 },
      { x: 200, y: 0 },
    ]);
    expect(pts.length).toBeGreaterThan(10);
    expect(pts).toContainEqual({ x: 100, y: 50 }); // passes through the control point
  });
});

describe("validateTable", () => {
  it("accepts the official tables and the blank template", () => {
    expect(validateTable(NEBULA_DOC).ok).toBe(true);
    expect(validateTable(BLANK_DOC).ok).toBe(true);
  });

  it("survives a JSON round trip unchanged", () => {
    const again = validateTable(JSON.parse(JSON.stringify(NEBULA_DOC)));
    expect(again.ok && again.doc).toEqual(NEBULA_DOC);
  });

  const broken = (change: (doc: Record<string, unknown>) => void) => {
    const doc = JSON.parse(JSON.stringify(BLANK_DOC)) as Record<string, unknown>;
    change(doc);
    return validateTable(doc);
  };

  it.each([
    ["not an object", () => validateTable("hello")],
    ["another file format", () => broken((d) => (d.format = "something-else"))],
    ["a future version", () => broken((d) => (d.version = 99))],
    ["duplicate ids", () => broken((d) => (d.items as unknown[]).push((d.items as unknown[])[0]))],
    ["an unknown item kind", () => broken((d) => (d.items as unknown[]).push({ kind: "laser", id: "x" }))],
    ["a bumper without a radius", () => broken((d) => (d.items as unknown[]).push({ kind: "bumper", id: "b", x: 1, y: 1 }))],
    ["a wall with one point", () => broken((d) => (d.items as unknown[]).push({ kind: "wall", id: "w", points: [{ x: 1, y: 1 }], radius: 3, material: "wall" }))],
    ["no flippers", () => broken((d) => (d.items = (d.items as { kind: string }[]).filter((i) => i.kind !== "flipper")))],
    ["a dangling rules link", () => broken((d) => ((d.rules as Record<string, unknown>).shooterExit = "nope"))],
  ])("rejects %s with a reason", (_label, check) => {
    const result = check();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.length).toBeGreaterThan(5);
  });
});

describe("compileTable", () => {
  it("compiles Nebula's rules links", () => {
    const table = compileTable(NEBULA_DOC, TABLE_LIBRARY);
    expect(table.rules?.laneGroups?.map((g) => g.rollovers)).toEqual([
      ["top:0", "top:1", "top:2", "top:3"],
      ["lower:outL", "lower:inL", "lower:inR", "lower:outR"],
    ]);
    expect(table.rules?.multiball?.rampId).toBe("ramp");
  });

  it("points a one-way gate's pieces to the side named", () => {
    const doc: TableDoc = {
      ...BLANK_DOC,
      items: [
        ...BLANK_DOC.items,
        { kind: "wall", id: "g", points: [{ x: 0, y: 0 }, { x: 100, y: 0 }], radius: 2, material: "wall", oneWay: "left" },
      ],
    };
    const gate = compileTable(doc, TABLE_LIBRARY).walls.find((w) => w.id === "g:0");
    // Walking right along y = 0 (y down), "left" is up the screen.
    expect(gate?.oneWay?.y).toBeCloseTo(-1);
  });
});
