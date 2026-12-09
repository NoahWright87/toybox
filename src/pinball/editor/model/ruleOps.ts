import type { DocItem, RulesDoc, TableDoc } from "../../table/doc";

/** Pure edits to a table's rules and the links between items. */

const withRules = (doc: TableDoc, rules: Partial<RulesDoc>): TableDoc => ({ ...doc, rules: { ...doc.rules, ...rules } });

/** Add a lane group with an unused name; returns the doc and the new name. */
export function addGroup(doc: TableDoc, base = "lanes"): { doc: TableDoc; id: string } {
  const used = new Set(doc.rules.groups.map((g) => g.id));
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}${n}`;
  return { doc: withRules(doc, { groups: [...doc.rules.groups, { id, laneChange: true }] }), id };
}

/** Remove a group; its rollovers become ungrouped, and the skill shot moves off it. */
export function removeGroup(doc: TableDoc, id: string): TableDoc {
  const items = doc.items.map((i): DocItem => (i.kind === "rollover" && i.group === id ? { ...i, group: undefined } : i));
  return {
    ...doc,
    items,
    rules: {
      ...doc.rules,
      groups: doc.rules.groups.filter((g) => g.id !== id),
      skillShotGroup: doc.rules.skillShotGroup === id ? undefined : doc.rules.skillShotGroup,
    },
  };
}

export const setLaneChange = (doc: TableDoc, id: string, laneChange: boolean): TableDoc =>
  withRules(doc, { groups: doc.rules.groups.map((g) => (g.id === id ? { ...g, laneChange } : g)) });

export const setSkillShotGroup = (doc: TableDoc, id: string | undefined): TableDoc => withRules(doc, { skillShotGroup: id });

export const setShooterExit = (doc: TableDoc, id: string | undefined): TableDoc => withRules(doc, { shooterExit: id });

/** Which kickback (if any) clearing this drop bank arms. */
export function setBankKickback(doc: TableDoc, bankId: string, kickbackId: string | null): TableDoc {
  const others = doc.rules.kickbackArmedBy.filter((l) => l.bankId !== bankId);
  return withRules(doc, { kickbackArmedBy: kickbackId ? [...others, { bankId, kickbackId }] : others });
}

export const bankKickback = (doc: TableDoc, bankId: string): string | null =>
  doc.rules.kickbackArmedBy.find((l) => l.bankId === bankId)?.kickbackId ?? null;

/** Make this ramp start multiball (or stop it doing so). One multiball ramp per table. */
export function setMultiballRamp(doc: TableDoc, rampId: string, on: boolean): TableDoc {
  if (on) {
    const prev = doc.rules.multiball;
    return withRules(doc, { multiball: { rampId, rampsToStart: prev?.rampsToStart ?? 3, extraBalls: prev?.extraBalls ?? 2 } });
  }
  return doc.rules.multiball?.rampId === rampId ? withRules(doc, { multiball: undefined }) : doc;
}

export function setMultiballCounts(doc: TableDoc, rampsToStart: number, extraBalls: number): TableDoc {
  const mb = doc.rules.multiball;
  return mb ? withRules(doc, { multiball: { ...mb, rampsToStart, extraBalls } }) : doc;
}
