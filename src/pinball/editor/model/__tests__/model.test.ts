import { describe, expect, it } from "vitest";
import { BLANK_DOC } from "../../../content/tables/blank";
import { TABLE_LIBRARY } from "../../../content/tables/library";
import { NEBULA_DOC } from "../../../content/tables/nebula";
import { compileTable } from "../../../table/compile";
import type { DocItem, TableDoc } from "../../../table/doc";
import { validateTable } from "../../../table/validate";
import {
  addItem,
  deleteItems,
  deletePoint,
  duplicateItems,
  findItem,
  insertPoint,
  isPathItem,
  moveItems,
  nearestSpan,
  toggleCorner,
  uniqueId,
} from "../docOps";
import { itemHandles, moveHandle } from "../handles";
import { itemAt, itemsInRect } from "../hitTest";
import { commit, historyOf, preview, redo, undo } from "../history";
import { newItem, newPath, type PlaceKind } from "../newItems";

const KINDS: PlaceKind[] = ["post", "bumper", "slingshot", "standup", "dropBank", "rollover", "spinner", "kickback", "flipper"];

describe("new items", () => {
  it.each(KINDS)("a new %s keeps the table valid and compilable", (kind) => {
    const doc = addItem(BLANK_DOC, newItem(BLANK_DOC, kind, { x: 250, y: 600 }));
    const result = validateTable(doc);
    expect(result.ok, result.ok ? "" : result.error).toBe(true);
    expect(() => compileTable(doc, TABLE_LIBRARY)).not.toThrow();
  });

  it.each(["wall", "ramp", "gate"] as const)("a drawn %s keeps the table valid", (kind) => {
    const doc = addItem(BLANK_DOC, newPath(BLANK_DOC, kind, [{ x: 100, y: 500 }, { x: 200, y: 400 }, { x: 300, y: 500 }]));
    expect(validateTable(doc).ok).toBe(true);
  });

  it("gives every new item a unique id", () => {
    let doc = BLANK_DOC;
    for (let i = 0; i < 3; i++) doc = addItem(doc, newItem(doc, "bumper", { x: 100 * i, y: 300 }));
    expect(doc.items.filter((i) => i.kind === "bumper").map((i) => i.id)).toEqual(["bumper", "bumper:2", "bumper:3"]);
    expect(uniqueId(doc, "bumper")).toBe("bumper:4");
  });
});

describe("handles", () => {
  it("every handle moves to where it's dragged", () => {
    for (const item of NEBULA_DOC.items) {
      for (const h of itemHandles(item)) {
        if (h.role !== "point" && h.role !== "move") continue;
        const moved = moveHandle(item, h.key, { x: h.x + 10, y: h.y - 5 });
        const again = itemHandles(moved).find((g) => g.key === h.key);
        expect(again?.x, `${item.id} ${h.key}`).toBeCloseTo(h.x + 10);
        expect(again?.y, `${item.id} ${h.key}`).toBeCloseTo(h.y - 5);
      }
    }
  });

  it("dragging a bumper's edge changes its radius", () => {
    const bumper = newItem(BLANK_DOC, "bumper", { x: 100, y: 100 });
    const bigger = moveHandle(bumper, "r", { x: 140, y: 100 });
    expect(bigger.kind === "bumper" && bigger.r).toBe(40);
  });

  it("dragging a flipper's up handle swings the short way round", () => {
    const right = newItem(BLANK_DOC, "flipper", { x: 300, y: 1000 }, "right");
    const moved = moveHandle(right, "up", { x: 240, y: 960 }); // up and to the left: about 214°
    expect(moved.kind === "flipper" && moved.upDeg).toBeGreaterThan(180);
  });
});

describe("document edits", () => {
  it("deleting an item drops rules that referred to it", () => {
    const doc = deleteItems(NEBULA_DOC, new Set(["ramp", "drop", "shooterExit"]));
    expect(doc.rules.multiball).toBeUndefined();
    expect(doc.rules.kickbackArmedBy).toEqual([]);
    expect(doc.rules.shooterExit).toBeUndefined();
    expect(validateTable(doc).ok).toBe(true);
  });

  it("duplicates with fresh ids, offset from the originals", () => {
    const { doc, ids } = duplicateItems(NEBULA_DOC, new Set(["bumper:0", "post:0"]));
    expect(ids).toHaveLength(2);
    expect(new Set(doc.items.map((i) => i.id)).size).toBe(doc.items.length);
    const copy = doc.items.find((i) => i.kind === "bumper" && ids.includes(i.id));
    expect(copy?.kind === "bumper" && copy.x).toBe(230);
    expect(validateTable(doc).ok).toBe(true);
  });

  it("moves items by an offset", () => {
    const doc = moveItems(NEBULA_DOC, new Set(["bumper:0"]), 5, -5);
    const b = findItem(doc, "bumper:0");
    expect(b?.kind === "bumper" && [b.x, b.y]).toEqual([215, 250]);
  });

  it("inserts, deletes and toggles path points", () => {
    const wall = newPath(BLANK_DOC, "wall", [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    if (!isPathItem(wall)) throw new Error("expected a path");
    const three = insertPoint(wall, 0, { x: 50, y: 20 });
    expect(three.points.map((p) => p.x)).toEqual([0, 50, 100]);
    expect(toggleCorner(three, 1).points[1].corner).toBe(true);
    expect(toggleCorner(toggleCorner(three, 1), 1).points[1].corner).toBeUndefined();
    expect(deletePoint(three, 1).points).toHaveLength(2);
    expect(deletePoint(wall, 0).points).toHaveLength(2); // never fewer than two
  });

  it("finds the span to insert into", () => {
    expect(nearestSpan([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], { x: 95, y: 60 }).index).toBe(1);
  });
});

describe("hit testing", () => {
  it("picks the item under the pointer, topmost first", () => {
    expect(itemAt(NEBULA_DOC, { x: 210, y: 255 }, 2)?.id).toBe("bumper:0");
    expect(itemAt(NEBULA_DOC, { x: 250, y: 1100 }, 2)).toBeNull();
    const doc: TableDoc = addItem(NEBULA_DOC, { ...(findItem(NEBULA_DOC, "post:0") as DocItem), id: "on-top" });
    expect(itemAt(doc, { x: 160, y: 690 }, 2)?.id).toBe("on-top");
  });

  it("marquee selects only items entirely inside", () => {
    expect(itemsInRect(NEBULA_DOC, { x: 150, y: 200 }, { x: 370, y: 400 }).sort()).toEqual(["bumper:0", "bumper:1", "bumper:2"]);
  });
});

describe("history", () => {
  it("undoes and redoes, and a drag is one step", () => {
    let h = historyOf(1);
    h = commit(h, 2);
    const before = h.present;
    h = preview(h, 3);
    h = preview(h, 4);
    h = commit(h, 4, before); // end of drag
    expect(h.past).toEqual([1, 2]);
    h = undo(h);
    expect(h.present).toBe(2);
    h = redo(h);
    expect(h.present).toBe(4);
    h = commit(undo(h), 9);
    expect(h.future).toEqual([]);
  });
});
