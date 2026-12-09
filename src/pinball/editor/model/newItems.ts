import type { DocItem, DocPoint, ItemKind, TableDoc } from "../../table/doc";
import { uniqueId } from "./docOps";
import type { Pos } from "./handles";

/** Item kinds placed with one click (paths are drawn point by point instead). */
export type PlaceKind = Exclude<ItemKind, "wall" | "ramp" | "arc">;

const p = (x: number, y: number): DocPoint => ({ x, y, corner: true });

/** A sensible new item of `kind` centred at `at`, with an id unique in `doc`. */
export function newItem(doc: TableDoc, kind: PlaceKind, at: Pos, side: "left" | "right" = "left"): DocItem {
  const { x, y } = at;
  switch (kind) {
    case "post":
      return { kind, id: uniqueId(doc, "post"), x, y, r: 8 };
    case "bumper":
      return { kind, id: uniqueId(doc, "bumper"), x, y, r: 24 };
    case "slingshot":
      return { kind, id: uniqueId(doc, "sling"), a: p(x - 25, y - 60), b: p(x + 25, y + 45), c: p(x - 25, y + 25) };
    case "standup":
      return { kind, id: uniqueId(doc, "standup"), a: p(x, y - 15), b: p(x, y + 15) };
    case "dropBank":
      return { kind, id: uniqueId(doc, "drop"), a: p(x - 45, y), b: p(x + 45, y), count: 3 };
    case "rollover":
      return { kind, id: uniqueId(doc, "lane"), x, y, length: 30, angleDeg: 90 };
    case "spinner":
      return { kind, id: uniqueId(doc, "spinner"), a: p(x - 25, y), b: p(x + 25, y) };
    case "kickback":
      return { kind, id: uniqueId(doc, "kickback"), x, y, width: 28, launchSpeed: 2600, armedAtStart: true };
    case "flipper":
      return side === "left"
        ? { kind, id: uniqueId(doc, "flipper:left"), side, x, y, length: 72, baseRadius: 12, tipRadius: 6, restDeg: 30, upDeg: -28 }
        : { kind, id: uniqueId(doc, "flipper:right"), side, x, y, length: 72, baseRadius: 12, tipRadius: 6, restDeg: 150, upDeg: 208 };
  }
}

/** A path item from the points the user clicked. */
export function newPath(doc: TableDoc, kind: "wall" | "ramp" | "gate", points: readonly Pos[]): DocItem {
  const pts = points.map((q) => ({ x: q.x, y: q.y }));
  switch (kind) {
    case "ramp":
      return { kind: "ramp", id: uniqueId(doc, "ramp"), points: pts, width: 48, steepness: 1.4 };
    case "gate":
      return { kind: "wall", id: uniqueId(doc, "gate"), points: pts, radius: 2, material: "wall", oneWay: "left" };
    case "wall":
      return { kind: "wall", id: uniqueId(doc, "wall"), points: pts, radius: 3, material: "wall" };
  }
}
