/** Pure helpers for a set of lane lights. */

/** Shift all lights one lane over, wrapping around. dir 1 = right, -1 = left. */
export function rotateLights(lights: readonly boolean[], dir: 1 | -1): boolean[] {
  const n = lights.length;
  return lights.map((_, i) => lights[(i - dir + n) % n]);
}

export const allLit = (lights: readonly boolean[]): boolean => lights.length > 0 && lights.every(Boolean);
