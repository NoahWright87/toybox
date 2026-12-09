import type { TableDef } from "../../sim/table";
import { compileTable } from "../../table/compile";
import { BLANK_DOC } from "./blank";
import { TABLE_LIBRARY } from "./library";
import { NEBULA_TABLE } from "./nebula";
import { PRACTICE_TABLE } from "./practice";

export const TABLES: Record<string, TableDef> = {
  nebula: NEBULA_TABLE,
  practice: PRACTICE_TABLE,
  // The editor's starting template must itself be a sound, playable table.
  blank: compileTable(BLANK_DOC, TABLE_LIBRARY),
};

/** The table the game opens with. */
export const DEFAULT_TABLE: TableDef = NEBULA_TABLE;
