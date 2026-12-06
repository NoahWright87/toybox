import type { TableDef } from "../table";
import { createDropBank, type DropBankState } from "./dropTargets";
import type { Element } from "./element";
import { createKickback, type KickbackState } from "./kickback";
import { createRamp, type RampState } from "./ramp";
import { createPopBumper, createRollover, createSlingshot, createStandup } from "./simpleElements";
import { createSpinner, type SpinnerPhysics, type SpinnerState } from "./spinner";

/** Every element on a table, with typed access to the ones that have state. */
export interface TableElements {
  readonly all: readonly Element[];
  readonly dropBanks: readonly DropBankState[];
  readonly spinners: readonly SpinnerState[];
  readonly kickbacks: readonly KickbackState[];
  /** Ramp i rides on collision layer i + 1. */
  readonly ramps: readonly RampState[];
}

export function buildElements(table: TableDef, spinnerPhysics: SpinnerPhysics): TableElements {
  const dropBanks = (table.dropBanks ?? []).map(createDropBank);
  const spinners = (table.spinners ?? []).map((d) => createSpinner(d, spinnerPhysics));
  const kickbacks = (table.kickbacks ?? []).map(createKickback);
  const ramps = (table.ramps ?? []).map((def, i) => createRamp(def, i + 1));
  const all: Element[] = [
    ...(table.bumpers ?? []).map(createPopBumper),
    ...(table.slingshots ?? []).map(createSlingshot),
    ...(table.standups ?? []).map(createStandup),
    ...(table.rollovers ?? []).map(createRollover),
    ...dropBanks,
    ...spinners,
    ...kickbacks,
    ...ramps,
  ];
  return { all, dropBanks, spinners, kickbacks, ramps };
}
