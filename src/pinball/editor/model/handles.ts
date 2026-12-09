import type { DocItem, DocPoint } from "../../table/doc";
import { flipperTips } from "../../table/itemShapes";

/** A draggable point on a selected item. */
export interface Handle {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  /** "point" = a path point (corner or smooth); "size" = changes a radius/length; "move" = moves the item. */
  readonly role: "point" | "size" | "move" | "angle";
  readonly corner?: boolean;
}

export interface Pos {
  readonly x: number;
  readonly y: number;
}

const DEG = 180 / Math.PI;
const angleTo = (from: Pos, to: Pos) => Math.atan2(to.y - from.y, to.x - from.x) * DEG;
const dist = (a: Pos, b: Pos) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (p: Pos, corner?: boolean): DocPoint => (corner ? { x: p.x, y: p.y, corner: true } : { x: p.x, y: p.y });

export function itemHandles(item: DocItem): Handle[] {
  switch (item.kind) {
    case "wall":
    case "ramp":
      return item.points.map((p, i) => ({ key: `p${i}`, x: p.x, y: p.y, role: "point", corner: p.corner === true }));
    case "arc": {
      const mid = ((item.startDeg + item.sweepDeg / 2) * Math.PI) / 180;
      return [
        { key: "c", x: item.cx, y: item.cy, role: "move" },
        { key: "r", x: item.cx + Math.cos(mid) * item.r, y: item.cy + Math.sin(mid) * item.r, role: "size" },
      ];
    }
    case "post":
    case "bumper":
      return [
        { key: "c", x: item.x, y: item.y, role: "move" },
        { key: "r", x: item.x + item.r, y: item.y, role: "size" },
      ];
    case "slingshot":
      return (["a", "b", "c"] as const).map((k) => ({ key: k, x: item[k].x, y: item[k].y, role: "point" }));
    case "standup":
    case "spinner":
    case "dropBank":
      return (["a", "b"] as const).map((k) => ({ key: k, x: item[k].x, y: item[k].y, role: "point" }));
    case "rollover": {
      const rad = (item.angleDeg * Math.PI) / 180;
      return [
        { key: "c", x: item.x, y: item.y, role: "move" },
        { key: "end", x: item.x + (Math.cos(rad) * item.length) / 2, y: item.y + (Math.sin(rad) * item.length) / 2, role: "angle" },
      ];
    }
    case "kickback":
      return [
        { key: "c", x: item.x, y: item.y, role: "move" },
        { key: "w", x: item.x + item.width / 2, y: item.y, role: "size" },
      ];
    case "flipper": {
      const tips = flipperTips(item);
      return [
        { key: "c", x: item.x, y: item.y, role: "move" },
        { key: "rest", x: tips.rest.x, y: tips.rest.y, role: "angle" },
        { key: "up", x: tips.up.x, y: tips.up.y, role: "angle" },
      ];
    }
  }
}

/** The item with handle `key` dragged to `to`. */
export function moveHandle(item: DocItem, key: string, to: Pos): DocItem {
  switch (item.kind) {
    case "wall":
    case "ramp": {
      const i = Number(key.slice(1));
      return { ...item, points: item.points.map((p, j) => (j === i ? pt(to, p.corner) : p)) };
    }
    case "arc":
      return key === "c" ? { ...item, cx: to.x, cy: to.y } : { ...item, r: Math.max(20, dist({ x: item.cx, y: item.cy }, to)) };
    case "post":
    case "bumper":
      return key === "c" ? { ...item, x: to.x, y: to.y } : { ...item, r: Math.max(4, dist(item, to)) };
    case "slingshot":
    case "standup":
    case "spinner":
    case "dropBank":
      return { ...item, [key]: pt(to) };
    case "rollover":
      return key === "c"
        ? { ...item, x: to.x, y: to.y }
        : { ...item, angleDeg: Math.round(angleTo(item, to)), length: Math.max(10, 2 * dist(item, to)) };
    case "kickback":
      return key === "c" ? { ...item, x: to.x, y: to.y } : { ...item, width: Math.max(10, 2 * Math.abs(to.x - item.x)) };
    case "flipper": {
      if (key === "c") return { ...item, x: to.x, y: to.y };
      const deg = Math.round(angleTo(item, to));
      return key === "rest"
        ? { ...item, restDeg: deg, length: Math.max(20, Math.round(dist(item, to))) }
        : { ...item, upDeg: unwrapNear(deg, item.restDeg) };
    }
  }
}

/** Pick the equivalent angle (±360°) closest to `ref`, so flippers swing the short way. */
function unwrapNear(deg: number, ref: number): number {
  let d = deg;
  while (d - ref > 180) d -= 360;
  while (d - ref < -180) d += 360;
  return d;
}

/** The item moved by (dx, dy). */
export function translateItem(item: DocItem, dx: number, dy: number): DocItem {
  const sh = (p: DocPoint): DocPoint => ({ ...p, x: p.x + dx, y: p.y + dy });
  switch (item.kind) {
    case "wall":
    case "ramp":
      return { ...item, points: item.points.map(sh) };
    case "arc":
      return { ...item, cx: item.cx + dx, cy: item.cy + dy };
    case "slingshot":
      return { ...item, a: sh(item.a), b: sh(item.b), c: sh(item.c) };
    case "standup":
    case "spinner":
    case "dropBank":
      return { ...item, a: sh(item.a), b: sh(item.b) };
    default:
      return { ...item, x: item.x + dx, y: item.y + dy };
  }
}
