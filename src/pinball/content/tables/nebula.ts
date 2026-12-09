import type { TableDef } from "../../sim/table";
import { compileTable } from "../../table/compile";
import type { TableDoc } from "../../table/doc";
import { validateTable } from "../../table/validate";
import { TABLE_LIBRARY } from "./library";
import nebulaJson from "./nebula.table.json";

/**
 * "Nebula": a tall table (520 × 1500 mm) with the standard pieces. Its source of truth
 * is nebula.table.json, the same format the table editor saves and exports.
 */
function load(json: unknown): TableDoc {
  const result = validateTable(json);
  if (!result.ok) throw new Error(`nebula.table.json is invalid: ${result.error}`);
  return result.doc;
}

export const NEBULA_DOC: TableDoc = load(nebulaJson);

export const NEBULA_TABLE: TableDef = compileTable(NEBULA_DOC, TABLE_LIBRARY);
