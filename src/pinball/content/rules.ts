import { secondsToTicks } from "../sim/core/time";
import type { RulesConfig } from "../sim/rules/config";

export const DEFAULT_RULES: RulesConfig = {
  ballsPerGame: 3, // TUNE
  serveDelayTicks: secondsToTicks(1), // TUNE
};
