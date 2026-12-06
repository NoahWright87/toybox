import type { Vec2 } from "../core/vec";
import { capsule } from "../geometry/builders";
import { distanceToShape } from "../geometry/distance";
import { createCollider } from "../physics/collider";
import type { Ball, Collider, Material } from "../physics/types";
import type { Element } from "./element";

/** A row of drop targets. Each drops out of the way when hit hard enough. */
export interface DropBankDef {
  readonly id: string;
  readonly targets: readonly { readonly a: Vec2; readonly b: Vec2 }[];
  readonly radius: number;
  readonly material: Material;
  /** Gentler hits than this (mm/s) just bounce off. */
  readonly dropMinImpact: number;
}

export interface DropBankState extends Element {
  readonly def: DropBankDef;
  readonly down: boolean[];
  /** Set by resetDropBank; targets pop back up once no ball is in the way. */
  resetPending: boolean;
}

export const dropTargetId = (bankId: string, index: number) => `${bankId}:${index}`;

export function createDropBank(def: DropBankDef): DropBankState {
  const colliders: Collider[] = def.targets.map((t, i) =>
    createCollider(dropTargetId(def.id, i), capsule(t.a, t.b, def.radius), def.material),
  );
  const indexOf = new Map<string, number>(colliders.map((c, i) => [c.id, i]));

  const bank: DropBankState = {
    def,
    colliders,
    sensors: [],
    down: def.targets.map(() => false),
    resetPending: false,
    onHit(colliderId, _ball, impact, emit) {
      const i = indexOf.get(colliderId);
      if (i === undefined || bank.down[i] || impact < def.dropMinImpact) return;
      bank.down[i] = true;
      colliders[i].enabled = false;
      emit({ type: "targetDropped", bankId: def.id, index: i });
    },
    onTick(_dt, balls) {
      if (bank.resetPending) raiseClearTargets(bank, balls);
    },
  };
  return bank;
}

/** Ask the bank to reset. Targets pop up as soon as no ball is sitting over them. */
export function resetDropBank(bank: DropBankState): void {
  bank.resetPending = true;
}

function raiseClearTargets(bank: DropBankState, balls: readonly Ball[]): void {
  let blocked = false;
  bank.colliders.forEach((collider, i) => {
    if (!bank.down[i]) return;
    const inTheWay = balls.some((b) => distanceToShape(collider.shape, b.pos).distance < b.radius + 1);
    if (inTheWay) {
      blocked = true;
      return;
    }
    bank.down[i] = false;
    collider.enabled = true;
  });
  bank.resetPending = blocked;
}

export const allDown = (bank: DropBankState): boolean => bank.down.every(Boolean);
