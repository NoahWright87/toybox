import type { TableLibrary } from "../../table/compile";
import { MATERIALS } from "../materials";

/** Materials every table document is compiled with. */
export const TABLE_LIBRARY: TableLibrary = {
  walls: { wall: MATERIALS.wall, rubber: MATERIALS.rubber },
  post: MATERIALS.rubber,
  popBumper: MATERIALS.popBumper,
  slingRubber: MATERIALS.rubber,
  slingKick: MATERIALS.slingKick,
  target: MATERIALS.target,
  flipper: MATERIALS.flipper,
  plunger: MATERIALS.plunger,
  dropMinImpact: 350, // TUNE
};
