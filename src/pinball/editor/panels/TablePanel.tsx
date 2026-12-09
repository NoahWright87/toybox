import type { TableDoc } from "../../table/doc";
import type { ValidationResult } from "../../table/validate";
import { addGroup, removeGroup, setLaneChange, setShooterExit, setSkillShotGroup } from "../model/ruleOps";
import { Check, NumberInput, Row, Select, TextInput } from "./fields";

interface Props {
  readonly doc: TableDoc;
  readonly validation: ValidationResult;
  readonly onChange: (doc: TableDoc) => void;
}

const NONE = "__none__";

/** Shown when nothing is selected: the table's own settings and rules. */
export function TablePanel({ doc, validation, onChange }: Props) {
  const plunger = (patch: Partial<TableDoc["plunger"]>) => onChange({ ...doc, plunger: { ...doc.plunger, ...patch } });
  const rollovers = doc.items.filter((i) => i.kind === "rollover");

  return (
    <div className="pbe-panel">
      <div className="pbe-panel__title">Table</div>
      <div className={`pbe-panel__status${validation.ok ? "" : " pbe-panel__status--bad"}`}>
        {validation.ok ? "✓ Ready to play" : `⚠ ${validation.error}`}
      </div>
      <Row label="Name">
        <TextInput value={doc.name} onChange={(name) => onChange({ ...doc, name })} />
      </Row>
      <Row label="Width">
        <NumberInput value={doc.width} min={200} max={1200} onChange={(width) => onChange({ ...doc, width })} />
      </Row>
      <Row label="Height" hint="Balls that fall past the bottom drain">
        <NumberInput value={doc.height} min={400} max={4000} onChange={(height) => onChange({ ...doc, height })} />
      </Row>

      <div className="pbe-panel__section">Plunger</div>
      <Row label="Lane X">
        <NumberInput value={doc.plunger.x} onChange={(x) => plunger({ x })} />
      </Row>
      <Row label="Lane width">
        <NumberInput value={doc.plunger.width} min={28} max={60} onChange={(width) => plunger({ width })} />
      </Row>
      <Row label="Ball rests at Y">
        <NumberInput value={doc.plunger.ledgeY} onChange={(ledgeY) => plunger({ ledgeY })} />
      </Row>
      <Row label="Shooter exit" hint="Rollover the ball crosses leaving the shooter lane; starts ball save and the skill shot timer">
        <Select
          value={doc.rules.shooterExit ?? NONE}
          options={[{ value: NONE, label: "(none)" }, ...rollovers.map((r) => ({ value: r.id, label: r.id }))]}
          onChange={(v) => onChange(setShooterExit(doc, v === NONE ? undefined : v))}
        />
      </Row>

      <div className="pbe-panel__section">Lane groups</div>
      {doc.rules.groups.length === 0 && <p className="pbe-panel__hint">Put rollover lanes in a group to light them as a set.</p>}
      {doc.rules.groups.map((g) => (
        <div key={g.id} className="pbe-group">
          <span className="pbe-group__name">{g.id}</span>
          <span className="pbe-group__count">{rollovers.filter((r) => r.group === g.id).length} lanes</span>
          <label title="Flipper buttons shift which lanes are lit">
            <Check value={g.laneChange} onChange={(v) => onChange(setLaneChange(doc, g.id, v))} /> lane change
          </label>
          <button className="pbe-btn pbe-btn--small" onClick={() => onChange(removeGroup(doc, g.id))} title="Remove group">
            ✕
          </button>
        </div>
      ))}
      <button className="pbe-btn pbe-btn--small" onClick={() => onChange(addGroup(doc).doc)}>
        + Add group
      </button>
      <Row label="Skill shot group" hint="One lane of this group flashes after each launch">
        <Select
          value={doc.rules.skillShotGroup ?? NONE}
          options={[{ value: NONE, label: "(none)" }, ...doc.rules.groups.map((g) => ({ value: g.id, label: g.id }))]}
          onChange={(v) => onChange(setSkillShotGroup(doc, v === NONE ? undefined : v))}
        />
      </Row>
    </div>
  );
}
