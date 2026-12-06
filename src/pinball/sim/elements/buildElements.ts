import type { TableDef } from "../table";
import { createDropBank, type DropBankState } from "./dropTargets";
import type { Element } from "./element";
import { createKickback, type KickbackState } from "./kickback";
import { createPopBumper, createRollover, createSlingshot, createStandup } from "./simpleElements";
import { createSpinner, type SpinnerPhysics, type SpinnerState } from "./spinner";

/** Every element on a table, with typed access to the ones that have state. */
export interface TableElements {
  readonly all: readonly Element[];
  readonly dropBanks: readonly DropBankState[];
  readonly spinners: readonly SpinnerState[];
  readonly kickbacks: readonly KickbackState[];
}

export function buildElements(table: TableDef, spinnerPhysics: SpinnerPhysics): TableElements {
  const dropBanks = (table.dropBanks ?? []).map(createDropBank);
  const spinners = (table.spinners ?? []).map((d) => createSpinner(d, spinnerPhysics));
  const kickbacks = (table.kickbacks ?? []).map(createKickback);
  const all: Element[] = [
    ...(table.bumpers ?? []).map(createPopBumper),
    ...(table.slingshots ?? []).map(createSlingshot),
    ...(table.standups ?? []).map(createStandup),
    ...(table.rollovers ?? []).map(createRollover),
    ...dropBanks,
    ...spinners,
    ...kickbacks,
  ];
  return { all, dropBanks, spinners, kickbacks };
}
