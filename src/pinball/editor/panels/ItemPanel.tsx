import type { DocItem, TableDoc } from "../../table/doc";
import { replaceItem } from "../model/docOps";
import { addGroup, bankKickback, setBankKickback, setMultiballCounts, setMultiballRamp } from "../model/ruleOps";
import { Check, NumberInput, Row, Select, TextInput } from "./fields";
import { KIND_HINTS, KIND_NAMES, NUMBER_FIELDS } from "./itemFields";

interface Props {
  readonly doc: TableDoc;
  readonly item: DocItem;
  readonly onChange: (doc: TableDoc) => void;
}

const NEW_GROUP = "__new__";
const NONE = "__none__";

/** Properties of one selected item. */
export function ItemPanel({ doc, item, onChange }: Props) {
  const set = (patch: Record<string, unknown>) => onChange(replaceItem(doc, { ...item, ...patch } as DocItem));
  const record = item as unknown as Record<string, unknown>;

  return (
    <div className="pbe-panel">
      <div className="pbe-panel__title">{KIND_NAMES[item.kind]}</div>
      <div className="pbe-panel__id">{item.id}</div>
      {KIND_HINTS[item.kind] && <p className="pbe-panel__hint">{KIND_HINTS[item.kind]}</p>}

      {NUMBER_FIELDS[item.kind].map((f) => (
        <Row key={f.key} label={f.label} hint={f.hint}>
          <NumberInput value={record[f.key] as number} step={f.step} min={f.min} max={f.max} onChange={(v) => set({ [f.key]: v })} />
        </Row>
      ))}

      {item.kind === "wall" && (
        <>
          <Row label="Material">
            <Select value={item.material} options={[{ value: "wall", label: "Metal wall" }, { value: "rubber", label: "Rubber" }]} onChange={(material) => set({ material })} />
          </Row>
          <Row label="One-way gate">
            <Select
              value={item.oneWay ?? NONE}
              options={[
                { value: NONE, label: "No (solid)" },
                { value: "left", label: "Yes ← side" },
                { value: "right", label: "Yes → side" },
              ]}
              onChange={(v) => set({ oneWay: v === NONE ? undefined : v })}
            />
          </Row>
        </>
      )}

      {item.kind === "flipper" && (
        <Row label="Button">
          <Select value={item.side} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} onChange={(side) => set({ side })} />
        </Row>
      )}

      {item.kind === "rollover" && (
        <>
          <Row label="Label">
            <TextInput value={item.label ?? ""} onChange={(v) => set({ label: v || undefined })} />
          </Row>
          <Row label="Lane group" hint="Lanes in a group light up as a set">
            <Select
              value={item.group ?? NONE}
              options={[
                { value: NONE, label: "(none)" },
                ...doc.rules.groups.map((g) => ({ value: g.id, label: g.id })),
                { value: NEW_GROUP, label: "New group…" },
              ]}
              onChange={(v) => {
                if (v !== NEW_GROUP) return set({ group: v === NONE ? undefined : v });
                const added = addGroup(doc);
                onChange(replaceItem(added.doc, { ...item, group: added.id }));
              }}
            />
          </Row>
        </>
      )}

      {item.kind === "kickback" && (
        <Row label="Lit at start">
          <Check value={item.armedAtStart} onChange={(armedAtStart) => set({ armedAtStart })} />
        </Row>
      )}

      {item.kind === "dropBank" && (
        <Row label="Clearing lights" hint="Knocking down every target arms this kickback">
          <Select
            value={bankKickback(doc, item.id) ?? NONE}
            options={[
              { value: NONE, label: "(nothing)" },
              ...doc.items.filter((i) => i.kind === "kickback").map((k) => ({ value: k.id, label: k.id })),
            ]}
            onChange={(v) => onChange(setBankKickback(doc, item.id, v === NONE ? null : v))}
          />
        </Row>
      )}

      {item.kind === "ramp" && (
        <>
          <Row label="Starts multiball">
            <Check value={doc.rules.multiball?.rampId === item.id} onChange={(on) => onChange(setMultiballRamp(doc, item.id, on))} />
          </Row>
          {doc.rules.multiball?.rampId === item.id && (
            <>
              <Row label="Ramps needed">
                <NumberInput value={doc.rules.multiball.rampsToStart} min={1} max={10} onChange={(n) => onChange(setMultiballCounts(doc, n, doc.rules.multiball?.extraBalls ?? 2))} />
              </Row>
              <Row label="Extra balls">
                <NumberInput value={doc.rules.multiball.extraBalls} min={1} max={5} onChange={(n) => onChange(setMultiballCounts(doc, doc.rules.multiball?.rampsToStart ?? 3, n))} />
              </Row>
            </>
          )}
        </>
      )}
    </div>
  );
}
