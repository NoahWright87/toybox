/**
 * Undo/redo history. `commit` records a step; `preview` changes the present without
 * recording (used while dragging, so a whole drag is one undo step: preview during
 * the drag, then commit once at the end from the state before it started).
 */
export interface History<T> {
  readonly past: readonly T[];
  readonly present: T;
  readonly future: readonly T[];
}

const LIMIT = 200;

export const historyOf = <T>(present: T): History<T> => ({ past: [], present, future: [] });

export function commit<T>(h: History<T>, next: T, from: T = h.present): History<T> {
  if (next === from && next === h.present) return h;
  return { past: [...h.past, from].slice(-LIMIT), present: next, future: [] };
}

export const preview = <T>(h: History<T>, next: T): History<T> => ({ ...h, present: next });

export function undo<T>(h: History<T>): History<T> {
  if (h.past.length === 0) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}

export function redo<T>(h: History<T>): History<T> {
  if (h.future.length === 0) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}
