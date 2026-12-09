import { vec } from "../../sim/core/vec";
import { shapeBounds } from "../../sim/geometry/aabb";
import { distanceToShape } from "../../sim/geometry/distance";
import type { DocItem, TableDoc } from "../../table/doc";
import { itemShapes } from "../../table/itemShapes";
import type { Handle, Pos } from "./handles";

/** Distance from `at` to the nearest surface of an item (0 or less = on/inside it). */
export function distanceToItem(item: DocItem, at: Pos): number {
  const p = vec(at.x, at.y);
  return Math.min(...itemShapes(item).map((s) => distanceToShape(s, p).distance));
}

/** The topmost item within `tolerance` mm of `at` (later items draw on top). */
export function itemAt(doc: TableDoc, at: Pos, tolerance: number): DocItem | null {
  for (let i = doc.items.length - 1; i >= 0; i--) {
    if (distanceToItem(doc.items[i], at) <= tolerance) return doc.items[i];
  }
  return null;
}

export function handleAt(handles: readonly Handle[], at: Pos, tolerance: number): Handle | null {
  let best: Handle | null = null;
  let bestD = tolerance;
  for (const h of handles) {
    const d = Math.hypot(h.x - at.x, h.y - at.y);
    if (d <= bestD) {
      best = h;
      bestD = d;
    }
  }
  return best;
}

/** Items whose shapes all lie inside the rectangle (marquee select). */
export function itemsInRect(doc: TableDoc, a: Pos, b: Pos): string[] {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  return doc.items
    .filter((item) =>
      itemShapes(item).every((s) => {
        const b = shapeBounds(s);
        return b.minX >= minX && b.maxX <= maxX && b.minY >= minY && b.maxY <= maxY;
      }),
    )
    .map((i) => i.id);
}
