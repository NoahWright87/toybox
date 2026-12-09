import type { PlaceKind } from "./newItems";

export type PathKind = "wall" | "ramp" | "gate";

export type Tool =
  | { readonly kind: "select" }
  | { readonly kind: "place"; readonly item: PlaceKind; readonly side?: "left" | "right" }
  | { readonly kind: "path"; readonly path: PathKind };

export interface ToolButton {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  /** Keyboard shortcut (single key). */
  readonly key: string;
  readonly tool: Tool;
  /** One-line hint shown in the status bar while the tool is active. */
  readonly hint: string;
}

const PLACE_HINT = "Click to place. Hold Shift to place several.";

export const TOOL_BUTTONS: readonly ToolButton[] = [
  { id: "select", label: "Select", icon: "↖", key: "v", tool: { kind: "select" }, hint: "Click to select, Shift+click to add, drag to move. Drag empty space to box-select." },
  { id: "wall", label: "Wall", icon: "〰", key: "w", tool: { kind: "path", path: "wall" }, hint: "Click points. Double-click or Enter to finish, Esc to cancel, Backspace to undo a point." },
  { id: "gate", label: "Gate", icon: "⇥", key: "g", tool: { kind: "path", path: "gate" }, hint: "A one-way wall. Draw it like a wall; flip its direction in the properties." },
  { id: "ramp", label: "Ramp", icon: "⤴", key: "r", tool: { kind: "path", path: "ramp" }, hint: "Click from the mouth to the exit. Balls on the ramp pass over everything below." },
  { id: "flipperL", label: "Flipper L", icon: "◣", key: "f", tool: { kind: "place", item: "flipper", side: "left" }, hint: PLACE_HINT },
  { id: "flipperR", label: "Flipper R", icon: "◢", key: "F", tool: { kind: "place", item: "flipper", side: "right" }, hint: PLACE_HINT },
  { id: "bumper", label: "Bumper", icon: "◉", key: "b", tool: { kind: "place", item: "bumper" }, hint: PLACE_HINT },
  { id: "post", label: "Post", icon: "•", key: "p", tool: { kind: "place", item: "post" }, hint: PLACE_HINT },
  { id: "slingshot", label: "Sling", icon: "◤", key: "s", tool: { kind: "place", item: "slingshot" }, hint: PLACE_HINT },
  { id: "standup", label: "Target", icon: "▮", key: "t", tool: { kind: "place", item: "standup" }, hint: PLACE_HINT },
  { id: "dropBank", label: "Drops", icon: "▬", key: "d", tool: { kind: "place", item: "dropBank" }, hint: PLACE_HINT },
  { id: "rollover", label: "Lane", icon: "⋮", key: "l", tool: { kind: "place", item: "rollover" }, hint: PLACE_HINT },
  { id: "spinner", label: "Spinner", icon: "⟷", key: "n", tool: { kind: "place", item: "spinner" }, hint: PLACE_HINT },
  { id: "kickback", label: "Kickback", icon: "⇡", key: "k", tool: { kind: "place", item: "kickback" }, hint: PLACE_HINT },
];

export const toolId = (tool: Tool): string =>
  TOOL_BUTTONS.find(
    (b) =>
      b.tool.kind === tool.kind &&
      (tool.kind !== "place" || (b.tool.kind === "place" && b.tool.item === tool.item && b.tool.side === tool.side)) &&
      (tool.kind !== "path" || (b.tool.kind === "path" && b.tool.path === tool.path)),
  )?.id ?? "select";
