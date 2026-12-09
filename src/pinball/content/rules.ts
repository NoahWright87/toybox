import { secondsToTicks } from "../sim/core/time";
import type { RulesConfig } from "../sim/rules/config";

export const DEFAULT_RULES: RulesConfig = {
  ballsPerGame: 3, // TUNE
  serveDelayTicks: secondsToTicks(1), // TUNE
  ballSaveTicks: secondsToTicks(10), // TUNE
  dropBankResetTicks: secondsToTicks(1.5), // TUNE
  maxMultiplier: 5, // TUNE
  skillShotTicks: secondsToTicks(3), // TUNE
  score: {
    bumper: 100, // TUNE
    slingshot: 30, // TUNE
    standup: 250, // TUNE
    dropTarget: 500, // TUNE
    dropBankComplete: 5000, // TUNE
    rolloverUnlit: 500, // TUNE
    rolloverLit: 100, // TUNE
    laneGroupComplete: 2500, // TUNE
    spinnerSpin: 50, // TUNE
    kickback: 1000, // TUNE
    skillShot: 10000, // TUNE
    rampComplete: 2000, // TUNE
    jackpot: 25000, // TUNE
    bonusPerSwitch: 100, // TUNE
  },
};
