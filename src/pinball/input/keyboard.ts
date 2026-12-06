/** Which physical keys do what. */
const LEFT_KEYS = new Set<string>(["KeyZ", "ArrowLeft", "ShiftLeft"]);
const RIGHT_KEYS = new Set<string>(["Slash", "ArrowRight", "ShiftRight", "KeyM"]);
const PLUNGER_KEYS = new Set<string>(["Space", "ArrowDown", "Enter"]);

export interface KeyboardState {
  left: boolean;
  right: boolean;
  plunger: boolean;
}

/**
 * Track pinball keys pressed while `el` has focus. Listening on the element (not
 * the window) keeps other Doors 97 windows from steering the flippers.
 */
export function attachKeyboard(el: HTMLElement, state: KeyboardState): () => void {
  const set = (code: string, down: boolean): boolean => {
    if (LEFT_KEYS.has(code)) state.left = down;
    else if (RIGHT_KEYS.has(code)) state.right = down;
    else if (PLUNGER_KEYS.has(code)) state.plunger = down;
    else return false;
    return true;
  };
  const onDown = (e: KeyboardEvent) => {
    if (set(e.code, true)) e.preventDefault();
  };
  const onUp = (e: KeyboardEvent) => {
    if (set(e.code, false)) e.preventDefault();
  };
  const onBlur = () => {
    state.left = state.right = state.plunger = false;
  };
  el.addEventListener("keydown", onDown);
  el.addEventListener("keyup", onUp);
  el.addEventListener("blur", onBlur);
  return () => {
    el.removeEventListener("keydown", onDown);
    el.removeEventListener("keyup", onUp);
    el.removeEventListener("blur", onBlur);
  };
}
