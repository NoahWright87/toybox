import type { Tick } from "../core/time";
import { Rng } from "../core/rng";
import { allDown, resetDropBank } from "../elements/dropTargets";
import { rampExitId } from "../elements/ramp";
import { slingKickId } from "../elements/simpleElements";
import type { SimEvent } from "../events";
import type { SimInput } from "../input";
import type { SimState } from "../sim";
import type { TableDef } from "../table";
import { BallSave } from "./ballSave";
import type { LaneGroupDef, RulesConfig } from "./config";
import type { RuleEvent } from "./events";
import { allLit, rotateLights } from "./laneGroup";

/** What the HUD and renderer need from the rules. */
export interface RulesState {
  readonly score: number;
  readonly multiplier: number;
  /** Lit lanes per lane group id, in rollover order. */
  readonly laneLights: ReadonlyMap<string, readonly boolean[]>;
  /** Index (in the skill-shot group) of the lane flashing for the skill shot, if any. */
  readonly skillShotLane: number | null;
  readonly ballSaveActive: boolean;
  /** Ramps made toward the next multiball (0 while multiball is running). */
  readonly rampCount: number;
  readonly multiballActive: boolean;
}

/**
 * Scores sim events and runs the table's rules: lane lights and lane change, drop
 * bank completion, kickback arming, skill shot, ball save and end-of-ball bonus.
 * Rules may change element state (re-arm a kickback, reset drop targets) but never
 * touch the ball.
 */
export class TableRules {
  private score = 0;
  private multiplier = 1;
  private bonus = 0;
  private skillShotLane: number | null = null;
  private skillShotExpires: Tick | null = null;
  private readonly lights = new Map<string, boolean[]>();
  private readonly groupsByRollover = new Map<string, { group: LaneGroupDef; index: number }[]>();
  private readonly bumpers: Set<string>;
  private readonly slings: Set<string>;
  private readonly standups: Set<string>;
  private readonly pendingBankResets = new Map<string, Tick>();
  /** Ramp exit sensor id → ramp id. */
  private readonly rampExits = new Map<string, string>();
  private rampCount = 0;
  private multiballActive = false;
  private readonly ballSave: BallSave;
  private readonly rng: Rng;
  private prevInput: SimInput = { leftFlipper: false, rightFlipper: false, plungerPull: 0 };

  constructor(
    private readonly table: TableDef,
    private readonly config: RulesConfig,
    seed: number,
  ) {
    this.rng = new Rng(seed);
    this.ballSave = new BallSave(config.ballSaveTicks);
    this.bumpers = new Set((table.bumpers ?? []).map((b) => b.id));
    this.slings = new Set((table.slingshots ?? []).map(slingKickId));
    this.standups = new Set((table.standups ?? []).map((s) => s.id));
    for (const ramp of table.ramps ?? []) this.rampExits.set(rampExitId(ramp), ramp.id);
    for (const group of table.rules?.laneGroups ?? []) {
      this.lights.set(group.id, group.rollovers.map(() => false));
      group.rollovers.forEach((id, index) => {
        const list = this.groupsByRollover.get(id) ?? [];
        list.push({ group, index });
        this.groupsByRollover.set(id, list);
      });
    }
  }

  state(tick: Tick): RulesState {
    return {
      score: this.score,
      multiplier: this.multiplier,
      laneLights: this.lights,
      skillShotLane: this.skillShotLane,
      ballSaveActive: this.ballSave.isActive(tick),
      rampCount: this.rampCount,
      multiballActive: this.multiballActive,
    };
  }

  /** A fresh ball is on the plunger (not a ball-saved replacement). */
  newBall(): void {
    this.ballSave.reset();
    this.multiplier = 1;
    this.bonus = 0;
    this.pickSkillShot();
  }

  /** Should a drain at this tick give the ball back? Spends the save if so. */
  trySaveBall(tick: Tick): boolean {
    if (!this.ballSave.isActive(tick)) return false;
    this.ballSave.use();
    this.pickSkillShot();
    return true;
  }

  /** The ball is over: award the bonus. */
  endOfBall(tick: Tick): RuleEvent {
    const points = this.bonus * this.multiplier;
    this.score += points;
    this.bonus = 0;
    return { type: "endOfBallBonus", tick, points };
  }

  /**
   * Score this tick's events and run the rules. `ballsInPlay` counts balls on the
   * table plus any waiting to be launched; multiball ends when it drops to one.
   */
  apply(events: readonly SimEvent[], input: SimInput, sim: SimState, ballsInPlay: number): RuleEvent[] {
    const out: RuleEvent[] = [];
    this.laneChange(input);
    for (const e of events) this.applyOne(e, sim, out);
    this.resetDueBanks(sim);
    if (this.multiballActive && ballsInPlay <= 1) this.multiballActive = false;
    return out;
  }

  private applyOne(e: SimEvent, sim: SimState, out: RuleEvent[]): void {
    const pts = this.config.score;
    switch (e.type) {
      case "hit":
        if (this.bumpers.has(e.colliderId)) this.award(pts.bumper);
        else if (this.slings.has(e.colliderId)) this.award(pts.slingshot);
        else if (this.standups.has(e.colliderId)) this.award(pts.standup);
        return;
      case "targetDropped":
        this.award(pts.dropTarget);
        this.onTargetDropped(e.bankId, e.tick, sim, out);
        return;
      case "sensorEnter":
        this.onSensor(e.sensorId, e.tick, out);
        return;
      case "spinnerSpin":
        this.award(pts.spinnerSpin, false);
        return;
      case "kickback":
        this.award(pts.kickback);
        return;
      default:
        return;
    }
  }

  private award(points: number, countsForBonus = true): void {
    this.score += points * this.multiplier;
    if (countsForBonus) this.bonus += this.config.score.bonusPerSwitch;
  }

  private onTargetDropped(bankId: string, tick: Tick, sim: SimState, out: RuleEvent[]): void {
    const bank = sim.dropBanks.find((b) => b.def.id === bankId);
    // Already counted (two targets can drop in the same tick).
    if (!bank || !allDown(bank) || this.pendingBankResets.has(bankId)) return;
    this.award(this.config.score.dropBankComplete);
    out.push({ type: "bankComplete", tick, bankId });
    this.pendingBankResets.set(bankId, tick + this.config.dropBankResetTicks);
    for (const link of this.table.rules?.kickbackArmedBy ?? []) {
      const kickback = sim.kickbacks.find((k) => k.def.id === link.kickbackId);
      if (link.bankId === bankId && kickback && !kickback.armed) {
        kickback.armed = true;
        out.push({ type: "kickbackLit", tick, kickbackId: kickback.def.id });
      }
    }
  }

  private resetDueBanks(sim: SimState): void {
    for (const [bankId, due] of this.pendingBankResets) {
      if (sim.tick < due) continue;
      const bank = sim.dropBanks.find((b) => b.def.id === bankId);
      if (bank) resetDropBank(bank);
      this.pendingBankResets.delete(bankId);
    }
  }

  private onSensor(sensorId: string, tick: Tick, out: RuleEvent[]): void {
    if (sensorId === this.table.rules?.shooterExitSensor) {
      this.ballSave.launched(tick);
      if (this.skillShotExpires === null) this.skillShotExpires = tick + this.config.skillShotTicks;
      return;
    }
    const rampId = this.rampExits.get(sensorId);
    if (rampId) {
      this.onRampMade(rampId, tick, out);
      return;
    }
    const memberships = this.groupsByRollover.get(sensorId);
    if (!memberships) return;
    this.checkSkillShot(memberships, tick, out);
    for (const { group, index } of memberships) this.lightLane(group, index, tick, out);
  }

  private checkSkillShot(memberships: readonly { group: LaneGroupDef; index: number }[], tick: Tick, out: RuleEvent[]) {
    if (this.skillShotLane === null) return;
    if (this.skillShotExpires !== null && tick > this.skillShotExpires) {
      this.skillShotLane = null;
      return;
    }
    const hit = memberships.find((m) => m.group.id === this.table.rules?.skillShotGroup);
    if (hit && hit.index === this.skillShotLane) {
      const points = this.config.score.skillShot;
      this.score += points;
      out.push({ type: "skillShot", tick, points });
    }
    // Only the first lane the ball reaches counts.
    this.skillShotLane = null;
  }

  private lightLane(group: LaneGroupDef, index: number, tick: Tick, out: RuleEvent[]): void {
    const lights = this.lights.get(group.id);
    if (!lights) return;
    if (lights[index]) {
      this.award(this.config.score.rolloverLit);
      return;
    }
    lights[index] = true;
    this.award(this.config.score.rolloverUnlit);
    if (!allLit(lights)) return;
    this.award(this.config.score.laneGroupComplete);
    this.multiplier = Math.min(this.config.maxMultiplier, this.multiplier + 1);
    lights.fill(false);
    out.push({ type: "lanesComplete", tick, multiplier: this.multiplier });
  }

  private onRampMade(rampId: string, tick: Tick, out: RuleEvent[]): void {
    const { score } = this.config;
    if (this.multiballActive) {
      this.score += score.jackpot;
      out.push({ type: "jackpot", tick, points: score.jackpot });
      return;
    }
    this.award(score.rampComplete);
    const mb = this.table.rules?.multiball;
    if (!mb || mb.rampId !== rampId) {
      out.push({ type: "rampComplete", tick, count: 0, needed: null });
      return;
    }
    this.rampCount++;
    if (this.rampCount < mb.rampsToStart) {
      out.push({ type: "rampComplete", tick, count: this.rampCount, needed: mb.rampsToStart });
      return;
    }
    this.rampCount = 0;
    this.multiballActive = true;
    out.push({ type: "multiballStart", tick, extraBalls: mb.extraBalls });
  }

  /** Flipper presses shift the lit lanes in groups that allow lane change. */
  private laneChange(input: SimInput): void {
    const left = input.leftFlipper && !this.prevInput.leftFlipper;
    const right = input.rightFlipper && !this.prevInput.rightFlipper;
    this.prevInput = input;
    if (left === right) return;
    for (const group of this.table.rules?.laneGroups ?? []) {
      if (!group.laneChange) continue;
      const lights = this.lights.get(group.id);
      if (lights) this.lights.set(group.id, rotateLights(lights, right ? 1 : -1));
      if (group.id === this.table.rules?.skillShotGroup && this.skillShotLane !== null) {
        const n = group.rollovers.length;
        this.skillShotLane = (this.skillShotLane + (right ? 1 : -1) + n) % n;
      }
    }
  }

  private pickSkillShot(): void {
    this.skillShotExpires = null;
    const group = (this.table.rules?.laneGroups ?? []).find((g) => g.id === this.table.rules?.skillShotGroup);
    this.skillShotLane = group ? Math.floor(this.rng.next() * group.rollovers.length) : null;
  }
}
