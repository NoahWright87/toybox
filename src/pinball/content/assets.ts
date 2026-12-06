/**
 * Every visual asset the pinball renderer uses. Code refers to assets by key only.
 * While `file` is null the renderer draws a procedural placeholder; to swap in real
 * art, drop the image in `public/pinball/` and set `file` and `status: "final"`.
 */

export type AssetKey = "ball" | "flipper" | "post" | "playfield";

export interface AssetEntry {
  readonly key: AssetKey;
  /** Path under `public/`, or null while a procedural placeholder is used. */
  readonly file: string | null;
  readonly status: "placeholder" | "final";
  /** What this asset is, in game terms. */
  readonly represents: string;
  /** Prompt-like description of the real asset to make. */
  readonly brief: string;
}

export const ASSETS: Record<AssetKey, AssetEntry> = {
  ball: {
    key: "ball",
    file: null,
    status: "placeholder",
    represents: "The steel pinball (27 mm).",
    brief:
      "Top-down chrome steel ball, square image, transparent background, bright specular highlight " +
      "upper-left, subtle reflection of a warm playfield. Must read clearly at 20–40 px.",
  },
  flipper: {
    key: "flipper",
    file: null,
    status: "placeholder",
    represents: "A flipper bat, pivot at the left end, pointing right.",
    brief:
      "Top-down pinball flipper pointing right: white plastic bat with a red rubber ring, round pivot " +
      "on the left (wider end) tapering to a rounded tip. Transparent background. Image is rotated " +
      "around the pivot centre.",
  },
  post: {
    key: "post",
    file: null,
    status: "placeholder",
    represents: "A round rubber post.",
    brief: "Top-down round post with a black rubber ring and a chrome cap. Transparent background.",
  },
  playfield: {
    key: "playfield",
    file: null,
    status: "placeholder",
    represents: "The playfield background, stretched to the table size.",
    brief:
      "Top-down painted pinball playfield art in a 1990s space-adventure style: deep purple and " +
      "orange, starfield, lane arrows and insert lights. Same aspect ratio as the table.",
  },
};
