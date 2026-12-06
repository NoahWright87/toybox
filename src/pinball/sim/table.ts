import type { Shape } from "./geometry/shapes";
import type { FlipperDef } from "./entities/flipper";
import type { PlungerDef } from "./entities/plunger";
import type { Material } from "./physics/types";

/** A fixed piece of table geometry. */
export interface WallDef {
  readonly id: string;
  readonly shape: Shape;
  readonly material: Material;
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
}
