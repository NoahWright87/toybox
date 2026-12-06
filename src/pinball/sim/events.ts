import type { Tick } from "./core/time";
import type { Vec2 } from "./core/vec";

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
  | {
      readonly type: "sensorEnter";
      readonly tick: Tick;
      readonly ballId: number;
      readonly sensorId: string;
      readonly vel: Vec2;
    }
  | { readonly type: "sensorExit"; readonly tick: Tick; readonly ballId: number; readonly sensorId: string }
  | { readonly type: "targetDropped"; readonly tick: Tick; readonly bankId: string; readonly index: number }
  | { readonly type: "spinnerSpin"; readonly tick: Tick; readonly spinnerId: string }
  | { readonly type: "kickback"; readonly tick: Tick; readonly kickbackId: string; readonly ballId: number }
  | { readonly type: "drain"; readonly tick: Tick; readonly ballId: number }
  | { readonly type: "gameOver"; readonly tick: Tick };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** An event before the sim stamps it with the current tick. */
export type SimEventBody = DistributiveOmit<SimEvent, "tick">;

export type Emit = (event: SimEventBody) => void;
