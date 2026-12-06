import * as Phaser from "phaser";
import { shapeCenter } from "../../sim/geometry/center";
import { slingKickId } from "../../sim/elements/simpleElements";
import type { GameEvent } from "../../sim/rules/game";
import type { RulesState } from "../../sim/rules/tableRules";
import type { SimState } from "../../sim/sim";
import type { TableDef } from "../../sim/table";
import type { Vec2 } from "../../sim/core/vec";
import { DEPTH } from "./drawRamps";
import { PALETTE } from "./palette";
import { TEXELS_PER_MM } from "./placeholderTextures";

const FLASH_MS = 140;
const BLINK_MS = 250;
const LAMP_RADIUS = 7;
const LAMP_OFFSET = 24; // lamps sit just below their rollover

/**
 * Draws the table's interactive elements each frame from sim + rules state:
 * bumpers, slingshots, targets, lane lamps, spinners and the kickback lamp. Hits
 * make the struck element flash briefly.
 */
export class ElementsView {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly flashUntil = new Map<string, number>();
  private readonly lampOwner = new Map<string, { group: string; index: number }>();

  constructor(
    scene: Phaser.Scene,
    private readonly table: TableDef,
  ) {
    this.g = scene.add.graphics().setDepth(DEPTH.elements);
    for (const group of table.rules?.laneGroups ?? []) {
      group.rollovers.forEach((id, index) => this.lampOwner.set(id, { group: group.id, index }));
    }
    this.addLabels(scene);
  }

  update(sim: SimState, rules: RulesState, events: readonly GameEvent[], nowMs: number): void {
    for (const e of events) this.noteFlash(e, nowMs);
    const flashing = (id: string) => (this.flashUntil.get(id) ?? 0) > nowMs;
    const blinkOn = Math.floor(nowMs / BLINK_MS) % 2 === 0;
    const g = this.g;
    g.clear();

    this.drawRampLamps(sim, rules, blinkOn);
    for (const k of sim.kickbacks) {
      this.lamp(lampPos(shapeCenter(k.def.trigger), -40), k.armed ? PALETTE.lampGreen : PALETTE.lampOff, flashing(k.def.id));
    }
    for (const r of this.table.rollovers ?? []) {
      const owner = this.lampOwner.get(r.id);
      if (!owner) continue;
      const lit = rules.laneLights.get(owner.group)?.[owner.index] ?? false;
      const skill = owner.group === this.table.rules?.skillShotGroup && rules.skillShotLane === owner.index;
      const color = skill && blinkOn ? PALETTE.lampSkill : lit ? PALETTE.lampLit : PALETTE.lampOff;
      if (r.shape.kind === "capsule") {
        g.lineStyle(1.5, PALETTE.wallShadow).lineBetween(r.shape.a.x, r.shape.a.y, r.shape.b.x, r.shape.b.y);
      }
      this.lamp(lampPos(shapeCenter(r.shape), LAMP_OFFSET), color, flashing(r.id));
    }
    for (const s of sim.spinners) {
      const width = 1 + 6 * Math.abs(Math.cos(s.angle));
      g.lineStyle(1, PALETTE.wallShadow).lineBetween(s.def.a.x, s.def.a.y, s.def.b.x, s.def.b.y);
      g.lineStyle(width, flashing(s.def.id) ? PALETTE.steelLight : PALETTE.steelMid);
      g.lineBetween(s.def.a.x + 2, s.def.a.y, s.def.b.x - 2, s.def.b.y);
    }
    for (const t of this.table.standups ?? []) {
      g.lineStyle(t.radius * 2, flashing(t.id) ? PALETTE.steelLight : PALETTE.standup);
      g.lineBetween(t.a.x, t.a.y, t.b.x, t.b.y);
    }
    for (const bank of sim.dropBanks) {
      bank.def.targets.forEach((t, i) => {
        const down = bank.down[i];
        g.lineStyle(down ? 1.5 : bank.def.radius * 2, down ? PALETTE.wallShadow : PALETTE.dropTarget);
        g.lineBetween(t.a.x, t.a.y, t.b.x, t.b.y);
      });
    }
    for (const s of this.table.slingshots ?? []) {
      g.fillStyle(PALETTE.rubber).fillTriangle(s.a.x, s.a.y, s.b.x, s.b.y, s.c.x, s.c.y);
      g.lineStyle(s.radius * 2, flashing(slingKickId(s)) ? PALETTE.steelLight : PALETTE.rubberAccent);
      g.lineBetween(s.a.x, s.a.y, s.b.x, s.b.y);
      g.lineStyle(s.radius * 2, PALETTE.rubber);
      g.lineBetween(s.b.x, s.b.y, s.c.x, s.c.y);
      g.lineBetween(s.c.x, s.c.y, s.a.x, s.a.y);
    }
    for (const b of this.table.bumpers ?? []) {
      const hot = flashing(b.id);
      const { x, y } = b.center;
      g.fillStyle(PALETTE.rubber).fillCircle(x, y, b.radius + (hot ? 2 : 0));
      g.fillStyle(hot ? PALETTE.lampLit : PALETTE.bumperCap).fillCircle(x, y, b.radius * 0.78);
      g.fillStyle(hot ? PALETTE.steelLight : PALETTE.bumperTop).fillCircle(x, y, b.radius * 0.45);
    }
  }

  /** Lamps beside the ramp mouth count ramps toward multiball; all blink during it. */
  private drawRampLamps(sim: SimState, rules: RulesState, blinkOn: boolean): void {
    const mb = this.table.rules?.multiball;
    const ramp = sim.ramps.find((r) => r.def.id === mb?.rampId);
    if (!mb || !ramp) return;
    const mouth = ramp.def.path[0];
    for (let i = 0; i < mb.rampsToStart; i++) {
      const lit = rules.multiballActive ? blinkOn : i < rules.rampCount;
      this.lamp({ x: mouth.x + (i - (mb.rampsToStart - 1) / 2) * 18, y: mouth.y + 40 }, lit ? PALETTE.lampLit : PALETTE.lampOff, false);
    }
  }

  private lamp(p: Vec2, color: number, flash: boolean): void {
    this.g.fillStyle(PALETTE.lampRim).fillCircle(p.x, p.y, LAMP_RADIUS + 1.5);
    this.g.fillStyle(flash ? PALETTE.steelLight : color).fillCircle(p.x, p.y, LAMP_RADIUS);
  }

  private noteFlash(e: GameEvent, nowMs: number): void {
    const id =
      e.type === "hit" ? e.colliderId
      : e.type === "sensorEnter" ? e.sensorId
      : e.type === "spinnerSpin" ? e.spinnerId
      : e.type === "kickback" ? e.kickbackId
      : null;
    if (id) this.flashUntil.set(id, nowMs + FLASH_MS);
  }

  private addLabels(scene: Phaser.Scene): void {
    const style = { fontFamily: '"Press Start 2P", monospace', fontSize: "7px", color: "#1a0a2e" };
    for (const r of this.table.rollovers ?? []) {
      if (!r.label || !this.lampOwner.has(r.id)) continue;
      const p = lampPos(shapeCenter(r.shape), LAMP_OFFSET);
      scene.add.text(p.x, p.y + 0.5, r.label, style).setOrigin(0.5).setResolution(TEXELS_PER_MM).setDepth(6);
    }
  }
}

const lampPos = (p: Vec2, dy: number): Vec2 => ({ x: p.x, y: p.y + dy });
