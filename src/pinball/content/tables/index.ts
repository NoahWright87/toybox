import type { TableDef } from "../../sim/table";
import { NEBULA_TABLE } from "./nebula";
import { PRACTICE_TABLE } from "./practice";

export const TABLES: Record<string, TableDef> = {
  nebula: NEBULA_TABLE,
  practice: PRACTICE_TABLE,
};

/** The table the game opens with. */
export const DEFAULT_TABLE: TableDef = NEBULA_TABLE;
