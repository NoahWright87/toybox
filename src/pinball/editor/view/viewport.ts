import type { Pos } from "../model/handles";

/** Screen = world × scale + (x, y). Screen units are CSS pixels inside the canvas. */
export interface Viewport {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

const MIN_SCALE = 0.1;
const MAX_SCALE = 8;

export const toWorld = (vp: Viewport, sx: number, sy: number): Pos => ({ x: (sx - vp.x) / vp.scale, y: (sy - vp.y) / vp.scale });

/** Fit a `w` × `h` table into a `sw` × `sh` screen with a margin. */
export function fitViewport(w: number, h: number, sw: number, sh: number, margin = 24): Viewport {
  const scale = Math.max(MIN_SCALE, Math.min((sw - margin * 2) / w, (sh - margin * 2) / h));
  return { scale, x: (sw - w * scale) / 2, y: (sh - h * scale) / 2 };
}

/** Zoom by `factor`, keeping the world point under (sx, sy) fixed. */
export function zoomAt(vp: Viewport, factor: number, sx: number, sy: number): Viewport {
  const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, vp.scale * factor));
  const w = toWorld(vp, sx, sy);
  return { scale, x: sx - w.x * scale, y: sy - w.y * scale };
}

export const snap = (p: Pos, grid: number): Pos => ({ x: Math.round(p.x / grid) * grid, y: Math.round(p.y / grid) * grid });
