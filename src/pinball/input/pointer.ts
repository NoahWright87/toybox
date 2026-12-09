import { vec } from "../sim/core/vec";
import type { PlungerDef } from "../sim/entities/plunger";
import type { ControlsConfig, ViewTransform } from "./types";

export interface PointerState {
  left: boolean;
  right: boolean;
  /** Current drag pull on the plunger, 0–1. */
  plungerPull: number;
}

type Role = "left" | "right" | "plunger";

interface ActivePointer {
  role: Role;
  startY: number;
}

/**
 * Touch and mouse: a press on the left half holds the left flipper, the right half
 * the right flipper, and a press on the plunger drags it back. Each finger is
 * tracked separately, so both flippers can be held at once.
 */
export function attachPointer(
  el: HTMLElement,
  state: PointerState,
  view: () => ViewTransform | null,
  plunger: PlungerDef,
  controls: ControlsConfig,
): () => void {
  const active = new Map<number, ActivePointer>();

  const local = (e: PointerEvent) => {
    const rect = el.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPlunger = (x: number, y: number): boolean => {
    const v = view();
    if (!v) return false;
    const face = v.worldToScreen(vec(plunger.x, plunger.ledgeY));
    const halfWidth = (plunger.width * v.zoom) / 2 + controls.plungerTouchSlop;
    const top = face.y - controls.plungerTouchSlop * 2;
    return Math.abs(x - face.x) <= halfWidth && y >= top;
  };

  const refresh = () => {
    const roles = [...active.values()];
    state.left = roles.some((p) => p.role === "left");
    state.right = roles.some((p) => p.role === "right");
    if (!roles.some((p) => p.role === "plunger")) state.plungerPull = 0;
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const { x, y } = local(e);
    const role: Role = onPlunger(x, y) ? "plunger" : x < el.clientWidth / 2 ? "left" : "right";
    active.set(e.pointerId, { role, startY: y });
    el.setPointerCapture?.(e.pointerId);
    el.focus({ preventScroll: true });
    e.preventDefault();
    refresh();
  };

  const onMove = (e: PointerEvent) => {
    const p = active.get(e.pointerId);
    if (p?.role !== "plunger") return;
    const pull = (local(e).y - p.startY) / controls.dragPixelsForFullPull;
    state.plungerPull = Math.min(1, Math.max(0, pull));
  };

  const onUp = (e: PointerEvent) => {
    active.delete(e.pointerId);
    refresh();
  };

  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
  return () => {
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
  };
}
