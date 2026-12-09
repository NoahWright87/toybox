/** Points for each scoring action. Default values live in content/rules.ts. */
export interface ScoreConfig {
  readonly bumper: number;
  readonly slingshot: number;
  readonly standup: number;
  readonly dropTarget: number;
  readonly dropBankComplete: number;
  readonly rolloverUnlit: number;
  readonly rolloverLit: number;
  readonly laneGroupComplete: number;
  readonly spinnerSpin: number;
  readonly kickback: number;
  readonly skillShot: number;
  readonly rampComplete: number;
  /** Paid instead of rampComplete for each ramp made during multiball. */
  readonly jackpot: number;
  /** End-of-ball bonus added per switch hit during the ball (before multiplier). */
  readonly bonusPerSwitch: number;
}

/** Game-flow rules and scoring. Default values live in content/rules.ts. */
export interface RulesConfig {
  readonly ballsPerGame: number;
  /** Pause between a drain and the next ball appearing on the plunger. */
  readonly serveDelayTicks: number;
  /** How long after a ball leaves the shooter lane a drain gives the ball back. */
  readonly ballSaveTicks: number;
  /** Delay before a completed drop target bank pops back up. */
  readonly dropBankResetTicks: number;
  readonly maxMultiplier: number;
  /** After launch, how long the skill shot stays available. */
  readonly skillShotTicks: number;
  readonly score: ScoreConfig;
}

/** How a table's elements are tied together by its rules. Part of the table definition. */
export interface TableRulesDef {
  /** Rollovers that light up as a set; lighting all of them raises the bonus multiplier. */
  readonly laneGroups?: readonly LaneGroupDef[];
  /** Completing a drop bank arms these kickbacks. */
  readonly kickbackArmedBy?: readonly { readonly bankId: string; readonly kickbackId: string }[];
  /** Sensor the ball crosses leaving the shooter lane; starts ball save. */
  readonly shooterExitSensor?: string;
  /** Lane group used for the skill shot: one of its lanes flashes after each serve. */
  readonly skillShotGroup?: string;
  /** Making this ramp `rampsToStart` times launches `extraBalls` more balls. */
  readonly multiball?: {
    readonly rampId: string;
    readonly rampsToStart: number;
    readonly extraBalls: number;
  };
}

export interface LaneGroupDef {
  readonly id: string;
  /** Rollover ids, left to right. */
  readonly rollovers: readonly string[];
  /** Flipper buttons shift the lit lanes left / right. */
  readonly laneChange: boolean;
}
