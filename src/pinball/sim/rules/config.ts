/** Game-flow rules. Default values live in content/rules.ts. */
export interface RulesConfig {
  readonly ballsPerGame: number;
  /** Pause between a drain and the next ball appearing on the plunger. */
  readonly serveDelayTicks: number;
}
