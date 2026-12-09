import type { Vec2 } from "./core/vec";
import type { Shape } from "./geometry/shapes";
import type { DropBankDef } from "./elements/dropTargets";
import type { KickbackDef } from "./elements/kickback";
import type { RampDef } from "./elements/ramp";
import type { PopBumperDef, RolloverDef, SlingshotDef, StandupDef } from "./elements/simpleElements";
import type { SpinnerDef } from "./elements/spinner";
import type { FlipperDef } from "./entities/flipper";
import type { PlungerDef } from "./entities/plunger";
import type { Material } from "./physics/types";
import type { TableRulesDef } from "./rules/config";

/** A fixed piece of table geometry. */
export interface WallDef {
  readonly id: string;
  readonly shape: Shape;
  readonly material: Material;
  /** Makes this wall a one-way gate: balls pass travelling this way only. */
  readonly oneWay?: Vec2;
}

/**
 * Everything the sim needs to build a table. Authored in content/tables using the
 * helpers in sim/geometry/builders. Coordinates are mm, y down, origin top-left.
 * A ball whose top edge passes `height` has drained.
 */
export interface TableDef {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly walls: readonly WallDef[];
  readonly flippers: readonly FlipperDef[];
  readonly plunger: PlungerDef;
  readonly bumpers?: readonly PopBumperDef[];
  readonly slingshots?: readonly SlingshotDef[];
  readonly standups?: readonly StandupDef[];
  readonly dropBanks?: readonly DropBankDef[];
  readonly rollovers?: readonly RolloverDef[];
  readonly spinners?: readonly SpinnerDef[];
  readonly kickbacks?: readonly KickbackDef[];
  readonly ramps?: readonly RampDef[];
  readonly rules?: TableRulesDef;
}
