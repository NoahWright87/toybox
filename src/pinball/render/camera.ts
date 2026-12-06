import { vec, type Vec2 } from "../sim/core/vec";
import type { ViewTransform } from "../input/types";

/** Where the camera looks and how far it's zoomed. Engine-agnostic. */
export interface CameraFrame {
  /** Screen pixels per world mm. */
  readonly zoom: number;
  /** World point at the centre of the screen. */
  readonly center: Vec2;
  readonly viewWidth: number;
  readonly viewHeight: number;
}

export interface CameraConfig {
  /** Always show at least this much table height (mm), so wide screens don't over-zoom. */
  readonly minVisibleHeight: number;
  /** How quickly the camera catches up with the ball, per second (higher = snappier). */
  readonly followRate: number;
  /** Margin (mm) kept visible beside the table's side walls. */
  readonly sideMargin: number;
}

/** Fit the table's width to the view, unless that would show too little height. */
export function fitZoom(viewWidth: number, viewHeight: number, tableWidth: number, cfg: CameraConfig): number {
  return Math.min(viewWidth / (tableWidth + cfg.sideMargin * 2), viewHeight / cfg.minVisibleHeight);
}

/** The camera centre y that keeps `targetY` on screen without showing past the table ends. */
export function clampCenterY(targetY: number, visibleHeight: number, tableHeight: number): number {
  if (visibleHeight >= tableHeight) return tableHeight / 2;
  return Math.min(tableHeight - visibleHeight / 2, Math.max(visibleHeight / 2, targetY));
}

/** Ease the camera toward following `targetY`, framerate-independently. */
export function followFrame(
  prev: CameraFrame | null,
  target: Vec2 | null,
  view: { width: number; height: number },
  table: { width: number; height: number },
  cfg: CameraConfig,
  dtSeconds: number,
): CameraFrame {
  const zoom = fitZoom(view.width, view.height, table.width, cfg);
  const visibleHeight = view.height / zoom;
  const goalY = clampCenterY(target?.y ?? table.height, visibleHeight, table.height);
  const fromY = prev && prev.zoom === zoom ? prev.center.y : goalY;
  const t = 1 - Math.exp(-cfg.followRate * dtSeconds);
  const y = clampCenterY(fromY + (goalY - fromY) * t, visibleHeight, table.height);
  return { zoom, center: vec(table.width / 2, y), viewWidth: view.width, viewHeight: view.height };
}

/** The ball the camera should follow: the lowest one, since that's where the danger is. */
export function followTarget(balls: readonly { pos: Vec2 }[]): Vec2 | null {
  let lowest: Vec2 | null = null;
  for (const b of balls) if (!lowest || b.pos.y > lowest.y) lowest = b.pos;
  return lowest;
}

export function viewTransform(frame: CameraFrame): ViewTransform {
  return {
    zoom: frame.zoom,
    worldToScreen: (p) => ({
      x: (p.x - frame.center.x) * frame.zoom + frame.viewWidth / 2,
      y: (p.y - frame.center.y) * frame.zoom + frame.viewHeight / 2,
    }),
  };
}
