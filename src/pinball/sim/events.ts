import type { Tick } from "./core/time";

/** Things that happened during a tick. Rules, sound and visuals react to these. */
export type SimEvent =
  | { readonly type: "ballServed"; readonly tick: Tick; readonly ballId: number }
  | {
      readonly type: "hit";
      readonly tick: Tick;
      readonly ballId: number;
      readonly colliderId: string;
      /** Impact speed along the surface normal (mm/s). */
      readonly speed: number;
    }
  | { readonly type: "drain"; readonly tick: Tick; readonly ballId: number }
  | { readonly type: "gameOver"; readonly tick: Tick };
