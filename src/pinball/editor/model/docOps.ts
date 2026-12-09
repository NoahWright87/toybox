import type { DocItem, DocPoint, ItemKind, RulesDoc, TableDoc } from "../../table/doc";
import { translateItem, type Pos } from "./handles";

/** Pure edits on a table document. Each returns a new document. */

export const findItem = (doc: TableDoc, id: string): DocItem | undefined => doc.items.find((i) => i.id === id);

/** An id not used by any item: `base`, `base:2`, `base:3`, … */
export function uniqueId(doc: TableDoc, base: string): string {
  const used = new Set(doc.items.map((i) => i.id));
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) if (!used.has(`${base}:${n}`)) return `${base}:${n}`;
}

export const addItem = (doc: TableDoc, item: DocItem): TableDoc => ({ ...doc, items: [...doc.items, item] });

export const replaceItem = (doc: TableDoc, item: DocItem): TableDoc => ({
  ...doc,
  items: doc.items.map((i) => (i.id === item.id ? item : i)),
});

export const mapItems = (doc: TableDoc, ids: ReadonlySet<string>, fn: (item: DocItem) => DocItem): TableDoc => ({
  ...doc,
  items: doc.items.map((i) => (ids.has(i.id) ? fn(i) : i)),
});

export const moveItems = (doc: TableDoc, ids: ReadonlySet<string>, dx: number, dy: number): TableDoc =>
  mapItems(doc, ids, (i) => translateItem(i, dx, dy));

/** Remove items, and any rules that referred to them. */
export function deleteItems(doc: TableDoc, ids: ReadonlySet<string>): TableDoc {
  const r = doc.rules;
  const rules: RulesDoc = {
    ...r,
    shooterExit: r.shooterExit && ids.has(r.shooterExit) ? undefined : r.shooterExit,
    kickbackArmedBy: r.kickbackArmedBy.filter((l) => !ids.has(l.bankId) && !ids.has(l.kickbackId)),
    multiball: r.multiball && ids.has(r.multiball.rampId) ? undefined : r.multiball,
  };
  return { ...doc, items: doc.items.filter((i) => !ids.has(i.id)), rules };
}

/** Copies of the items, offset a little, with fresh ids. Returns the new ids too. */
export function duplicateItems(doc: TableDoc, ids: ReadonlySet<string>, offset = 20): { doc: TableDoc; ids: string[] } {
  let next = doc;
  const created: string[] = [];
  for (const item of doc.items) {
    if (!ids.has(item.id)) continue;
    const id = uniqueId(next, baseOf(item.id));
    next = addItem(next, { ...translateItem(item, offset, offset), id });
    created.push(id);
  }
  return { doc: next, ids: created };
}

/** "bumper:3" → "bumper". */
export const baseOf = (id: string): string => id.replace(/:\d+$/, "");

// ── Path points (walls and ramps) ─────────────────────────────────────────────

type PathItem = Extract<DocItem, { points: readonly DocPoint[] }>;

export const isPathItem = (item: DocItem): item is PathItem => item.kind === "wall" || item.kind === "ramp";

export function toggleCorner(item: PathItem, index: number): PathItem {
  return {
    ...item,
    points: item.points.map((p, i) => (i === index ? (p.corner ? { x: p.x, y: p.y } : { ...p, corner: true }) : p)),
  };
}

/** Insert a point after `afterIndex`. */
export function insertPoint(item: PathItem, afterIndex: number, at: Pos): PathItem {
  const pts = [...item.points];
  pts.splice(afterIndex + 1, 0, { x: at.x, y: at.y });
  return { ...item, points: pts };
}

/** Remove a point, keeping at least two. */
export function deletePoint(item: PathItem, index: number): PathItem {
  if (item.points.length <= 2) return item;
  return { ...item, points: item.points.filter((_, i) => i !== index) };
}

/** Which straight span between control points `at` is nearest to (for inserting a point). */
export function nearestSpan(points: readonly Pos[], at: Pos): { index: number; distance: number } {
  let best = { index: 0, distance: Infinity };
  for (let i = 0; i + 1 < points.length; i++) {
    const d = distanceToSegment(at, points[i], points[i + 1]);
    if (d < best.distance) best = { index: i, distance: d };
  }
  return best;
}

function distanceToSegment(p: Pos, a: Pos, b: Pos): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export const countOf = (doc: TableDoc, kind: ItemKind) => doc.items.filter((i) => i.kind === kind).length;
