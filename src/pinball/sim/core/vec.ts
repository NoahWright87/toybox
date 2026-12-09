/** Immutable 2D vector helpers. Screen-space convention: +y points down. */

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export const vec = (x: number, y: number): Vec2 => ({ x, y });

export const ZERO: Vec2 = vec(0, 0);

export const add = (a: Vec2, b: Vec2): Vec2 => vec(a.x + b.x, a.y + b.y);

export const sub = (a: Vec2, b: Vec2): Vec2 => vec(a.x - b.x, a.y - b.y);

export const scale = (v: Vec2, s: number): Vec2 => vec(v.x * s, v.y * s);

export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;

export const lengthSq = (v: Vec2): number => v.x * v.x + v.y * v.y;

export const length = (v: Vec2): number => Math.sqrt(lengthSq(v));

export const distance = (a: Vec2, b: Vec2): number => length(sub(a, b));

/** Unit vector in the direction of v, or `fallback` when v is (near) zero. */
export function normalize(v: Vec2, fallback: Vec2 = ZERO): Vec2 {
  const len = length(v);
  return len < 1e-12 ? fallback : scale(v, 1 / len);
}

/** v rotated +90° (in y-down screen space this turns clockwise). */
export const perp = (v: Vec2): Vec2 => vec(-v.y, v.x);

/** Unit vector at `angle` radians, measured like Math.atan2(y, x). */
export const fromAngle = (angle: number): Vec2 => vec(Math.cos(angle), Math.sin(angle));

export const lerp = (a: Vec2, b: Vec2, t: number): Vec2 =>
  vec(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
