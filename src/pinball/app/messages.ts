import { STRINGS } from "../content/strings";
import type { GameEvent } from "../sim/rules/game";

/** On-screen text for game events worth announcing, or null for the rest. */
export function messageFor(event: GameEvent): string | null {
  switch (event.type) {
    case "skillShot":
      return STRINGS.skillShot(event.points);
    case "lanesComplete":
      return STRINGS.lanesComplete(event.multiplier);
    case "bankComplete":
      return STRINGS.bankComplete;
    case "kickbackLit":
      return STRINGS.kickbackLit;
    case "ballSaved":
      return STRINGS.ballSaved;
    case "rampComplete":
      return event.needed === null ? STRINGS.ramp : STRINGS.rampProgress(event.count, event.needed);
    case "multiballStart":
      return STRINGS.multiball;
    case "jackpot":
      return STRINGS.jackpot(event.points);
    case "endOfBallBonus":
      return event.points > 0 ? STRINGS.endOfBallBonus(event.points) : null;
    default:
      return null;
  }
}
