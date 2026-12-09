import type { Tick } from "../core/time";

/** Rule outcomes worth telling the player about. The app maps these to on-screen text. */
export type RuleEvent =
  | { readonly type: "skillShot"; readonly tick: Tick; readonly points: number }
  | { readonly type: "lanesComplete"; readonly tick: Tick; readonly multiplier: number }
  | { readonly type: "bankComplete"; readonly tick: Tick; readonly bankId: string }
  | { readonly type: "kickbackLit"; readonly tick: Tick; readonly kickbackId: string }
  | { readonly type: "ballSaved"; readonly tick: Tick }
  | { readonly type: "rampComplete"; readonly tick: Tick; readonly count: number; readonly needed: number | null }
  | { readonly type: "multiballStart"; readonly tick: Tick; readonly extraBalls: number }
  | { readonly type: "jackpot"; readonly tick: Tick; readonly points: number }
  | { readonly type: "endOfBallBonus"; readonly tick: Tick; readonly points: number };
