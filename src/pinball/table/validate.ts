import { TABLE_FORMAT, TABLE_VERSION, type DocItem, type ItemKind, type TableDoc } from "./doc";

export type ValidationResult = { readonly ok: true; readonly doc: TableDoc } | { readonly ok: false; readonly error: string };

const KINDS: readonly ItemKind[] = [
  "wall",
  "arc",
  "post",
  "bumper",
  "slingshot",
  "standup",
  "dropBank",
  "rollover",
  "spinner",
  "kickback",
  "flipper",
  "ramp",
];

/** Numeric fields each item kind must have. Point fields are checked separately. */
const NUMBERS: Record<ItemKind, readonly string[]> = {
  wall: ["radius"],
  arc: ["cx", "cy", "r", "startDeg", "sweepDeg", "radius"],
  post: ["x", "y", "r"],
  bumper: ["x", "y", "r"],
  slingshot: [],
  standup: [],
  dropBank: ["count"],
  rollover: ["x", "y", "length", "angleDeg"],
  spinner: [],
  kickback: ["x", "y", "width", "launchSpeed"],
  flipper: ["x", "y", "length", "baseRadius", "tipRadius", "restDeg", "upDeg"],
  ramp: ["width", "steepness"],
};

const POINTS: Partial<Record<ItemKind, readonly string[]>> = {
  slingshot: ["a", "b", "c"],
  standup: ["a", "b"],
  dropBank: ["a", "b"],
  spinner: ["a", "b"],
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isPoint = (v: unknown) => isObject(v) && isNum(v.x) && isNum(v.y);

/**
 * Check an untrusted value (a loaded file, an import) is a usable table doc.
 * Returns a reason rather than throwing, so the UI can show it.
 */
export function validateTable(value: unknown): ValidationResult {
  const fail = (error: string): ValidationResult => ({ ok: false, error });
  if (!isObject(value)) return fail("Not a table file.");
  if (value.format !== TABLE_FORMAT) return fail("Not a pinball table file.");
  if (value.version !== TABLE_VERSION) return fail(`Unsupported table version ${String(value.version)}.`);
  if (typeof value.id !== "string" || typeof value.name !== "string") return fail("Table is missing its id or name.");
  if (!isNum(value.width) || !isNum(value.height) || value.width < 100 || value.height < 100) {
    return fail("Table size must be at least 100 × 100 mm.");
  }
  const p = value.plunger;
  if (!isObject(p) || !isNum(p.x) || !isNum(p.width) || !isNum(p.ledgeY) || !isNum(p.travel)) {
    return fail("Table has no valid plunger.");
  }
  if (!Array.isArray(value.items)) return fail("Table has no item list.");

  const ids = new Set<string>();
  for (const [i, raw] of value.items.entries()) {
    const problem = itemProblem(raw);
    if (problem) return fail(`Item ${i + 1}: ${problem}`);
    const item = raw as DocItem;
    if (ids.has(item.id)) return fail(`Two items share the id "${item.id}".`);
    ids.add(item.id);
  }
  if (!value.items.some((i) => (i as DocItem).kind === "flipper")) return fail("A table needs at least one flipper.");

  const rulesProblem = rulesCheck(value.rules, value.items as DocItem[]);
  if (rulesProblem) return fail(rulesProblem);
  return { ok: true, doc: value as unknown as TableDoc };
}

function itemProblem(raw: unknown): string | null {
  if (!isObject(raw)) return "not an object.";
  if (typeof raw.id !== "string" || raw.id === "") return "missing id.";
  const kind = raw.kind as ItemKind;
  if (!KINDS.includes(kind)) return `unknown kind "${String(raw.kind)}".`;
  for (const key of NUMBERS[kind]) if (!isNum(raw[key])) return `${kind} "${raw.id}" needs a number "${key}".`;
  for (const key of POINTS[kind] ?? []) if (!isPoint(raw[key])) return `${kind} "${raw.id}" needs a point "${key}".`;
  if (kind === "wall" || kind === "ramp") {
    const pts = raw.points;
    if (!Array.isArray(pts) || pts.length < 2 || !pts.every(isPoint)) return `${kind} "${raw.id}" needs at least 2 points.`;
  }
  if (kind === "dropBank" && (!Number.isInteger(raw.count) || (raw.count as number) < 1)) {
    return `drop bank "${raw.id}" needs at least one target.`;
  }
  return null;
}

function rulesCheck(rules: unknown, items: DocItem[]): string | null {
  if (!isObject(rules) || !Array.isArray(rules.groups) || !Array.isArray(rules.kickbackArmedBy)) {
    return "Table rules are missing.";
  }
  const has = (kind: ItemKind, id: unknown) => items.some((i) => i.kind === kind && i.id === id);
  const groupIds = new Set((rules.groups as { id: string }[]).map((g) => g.id));
  if (rules.skillShotGroup !== undefined && !groupIds.has(rules.skillShotGroup as string)) {
    return `Skill shot uses unknown lane group "${String(rules.skillShotGroup)}".`;
  }
  if (rules.shooterExit !== undefined && !has("rollover", rules.shooterExit)) {
    return `Shooter exit "${String(rules.shooterExit)}" is not a rollover.`;
  }
  for (const link of rules.kickbackArmedBy as { bankId: string; kickbackId: string }[]) {
    if (!has("dropBank", link.bankId) || !has("kickback", link.kickbackId)) {
      return `Kickback link ${link.bankId} → ${link.kickbackId} refers to a missing item.`;
    }
  }
  const mb = rules.multiball;
  if (mb !== undefined && (!isObject(mb) || !has("ramp", mb.rampId))) return "Multiball refers to a missing ramp.";
  return null;
}
