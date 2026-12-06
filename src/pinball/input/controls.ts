import { TICK_SECONDS } from "../sim/core/time";
import type { PlungerDef } from "../sim/entities/plunger";
import type { SimInput } from "../sim/input";
import { attachKeyboard, type KeyboardState } from "./keyboard";
import { attachPointer, type PointerState } from "./pointer";
import type { ControlsConfig, InputSource, ViewTransform } from "./types";

/**
 * Merges keyboard and pointer input into one SimInput per tick. The keyboard
 * plunger ramps up while held; a pointer drag sets the pull directly.
 */
export class PinballControls implements InputSource {
  private readonly keys: KeyboardState = { left: false, right: false, plunger: false };
  private readonly pointer: PointerState = { left: false, right: false, plungerPull: 0 };
  private keyboardPull = 0;
  private readonly detachers: (() => void)[];

  constructor(
    el: HTMLElement,
    plunger: PlungerDef,
    private readonly config: ControlsConfig,
    view: () => ViewTransform | null,
  ) {
    this.detachers = [
      attachKeyboard(el, this.keys),
      attachPointer(el, this.pointer, view, plunger, config),
    ];
  }

  sample(): SimInput {
    this.keyboardPull = this.keys.plunger
      ? Math.min(1, this.keyboardPull + TICK_SECONDS / this.config.keyboardPullSeconds)
      : 0;
    return {
      leftFlipper: this.keys.left || this.pointer.left,
      rightFlipper: this.keys.right || this.pointer.right,
      plungerPull: Math.max(this.keyboardPull, this.pointer.plungerPull),
    };
  }

  destroy(): void {
    for (const detach of this.detachers) detach();
  }
}
