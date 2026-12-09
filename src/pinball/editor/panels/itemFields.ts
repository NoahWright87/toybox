import type { ItemKind } from "../../table/doc";

/** Plain numeric fields per item kind (points are edited with handles on the canvas). */
export interface NumberField {
  readonly key: string;
  readonly label: string;
  readonly step?: number;
  readonly min?: number;
  readonly max?: number;
  readonly hint?: string;
}

export const NUMBER_FIELDS: Record<ItemKind, readonly NumberField[]> = {
  wall: [{ key: "radius", label: "Thickness ½", min: 1, max: 20, step: 0.5 }],
  arc: [
    { key: "cx", label: "Centre X" },
    { key: "cy", label: "Centre Y" },
    { key: "r", label: "Radius", min: 20 },
    { key: "startDeg", label: "Start °" },
    { key: "sweepDeg", label: "Sweep °", min: 1, max: 360 },
    { key: "radius", label: "Thickness ½", min: 1, max: 20, step: 0.5 },
  ],
  post: [
    { key: "x", label: "X" },
    { key: "y", label: "Y" },
    { key: "r", label: "Radius", min: 3, max: 40 },
  ],
  bumper: [
    { key: "x", label: "X" },
    { key: "y", label: "Y" },
    { key: "r", label: "Radius", min: 10, max: 60 },
  ],
  slingshot: [],
  standup: [],
  dropBank: [{ key: "count", label: "Targets", min: 1, max: 8, step: 1 }],
  rollover: [
    { key: "x", label: "X" },
    { key: "y", label: "Y" },
    { key: "length", label: "Length", min: 10 },
    { key: "angleDeg", label: "Angle °", hint: "90 = a lane running up and down" },
  ],
  spinner: [],
  kickback: [
    { key: "x", label: "X" },
    { key: "y", label: "Y" },
    { key: "width", label: "Width", min: 10 },
    { key: "launchSpeed", label: "Kick (mm/s)", min: 500, max: 6000, step: 100 },
  ],
  flipper: [
    { key: "x", label: "Pivot X" },
    { key: "y", label: "Pivot Y" },
    { key: "length", label: "Length", min: 20, max: 140 },
    { key: "baseRadius", label: "Base ½ width", min: 4, max: 20, step: 0.5 },
    { key: "tipRadius", label: "Tip ½ width", min: 2, max: 16, step: 0.5 },
    { key: "restDeg", label: "Rest angle °" },
    { key: "upDeg", label: "Up angle °" },
  ],
  ramp: [
    { key: "width", label: "Width", min: 30, max: 120 },
    { key: "steepness", label: "Steepness", min: 1, max: 4, step: 0.1, hint: "Higher needs a harder shot to make it" },
  ],
};

export const KIND_NAMES: Record<ItemKind, string> = {
  wall: "Wall",
  arc: "Arc wall",
  post: "Post",
  bumper: "Pop bumper",
  slingshot: "Slingshot",
  standup: "Standup target",
  dropBank: "Drop targets",
  rollover: "Rollover lane",
  spinner: "Spinner",
  kickback: "Kickback",
  flipper: "Flipper",
  ramp: "Ramp",
};

/** One-line usage hint per kind, shown under the panel title. */
export const KIND_HINTS: Partial<Record<ItemKind, string>> = {
  wall: "Drag points to reshape. Click a point twice to switch corner/smooth. Double-click the wall to add a point.",
  ramp: "First point is the mouth, last is the exit. Double-click to add points.",
  slingshot: "The edge from A to B is the kicker; it should face the field.",
  flipper: "Drag the orange handles to set the rest and up angles.",
  rollover: "Put lanes in a group to light them up as a set.",
};
