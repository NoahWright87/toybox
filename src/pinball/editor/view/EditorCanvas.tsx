import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import type { TableDoc } from "../../table/doc";
import { addItem, findItem, insertPoint, isPathItem, moveItems, nearestSpan, replaceItem, toggleCorner } from "../model/docOps";
import { itemHandles, moveHandle, type Handle, type Pos } from "../model/handles";
import { handleAt, itemAt, itemsInRect } from "../model/hitTest";
import { newItem, newPath } from "../model/newItems";
import type { Tool } from "../model/tools";
import { HandlesSvg } from "./HandlesSvg";
import { ItemSvg } from "./ItemSvg";
import { TableBackdrop } from "./TableBackdrop";
import { snap, toWorld, zoomAt, type Viewport } from "./viewport";

export interface ActivePoint {
  readonly itemId: string;
  readonly index: number;
}

export interface CanvasProps {
  readonly doc: TableDoc;
  readonly selection: readonly string[];
  readonly activePoint: ActivePoint | null;
  readonly tool: Tool;
  readonly grid: number | null;
  readonly viewport: Viewport;
  readonly setViewport: (fn: (vp: Viewport) => Viewport) => void;
  readonly onSelect: (ids: string[], activePoint?: ActivePoint | null) => void;
  /** Show a change without recording an undo step (during a drag). */
  readonly onPreview: (doc: TableDoc) => void;
  /** Record a change as one undo step, from the state before the gesture. */
  readonly onCommit: (doc: TableDoc, from: TableDoc) => void;
  /** A placing tool finished its job; go back to Select. */
  readonly onToolDone: () => void;
  readonly onCursor: (world: Pos | null) => void;
  /** Extra world-space SVG drawn above the items (e.g. ghost-ball trails). */
  readonly overlay?: ReactNode;
}

export interface CanvasHandle {
  /** Give path-drawing keys (Enter, Esc, Backspace) to the canvas. Returns true if used. */
  handleKey(e: KeyboardEvent): boolean;
}

type Gesture =
  | { type: "pan"; sx: number; sy: number; vp: Viewport }
  | { type: "handle"; itemId: string; handle: Handle; base: TableDoc; start: Pos; moved: boolean }
  | { type: "move"; ids: ReadonlySet<string>; base: TableDoc; start: Pos; moved: boolean }
  | { type: "marquee"; start: Pos; current: Pos; additive: boolean };

const HIT_PX = 7;
const DRAG_PX = 3;

/** The table canvas: draws the document and turns mouse gestures into edits. */
export const EditorCanvas = forwardRef<CanvasHandle, CanvasProps>(function EditorCanvas(props, ref) {
  const { doc, selection, activePoint, tool, grid, viewport: vp, setViewport } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const spaceHeld = useRef(false);
  const [marquee, setMarquee] = useState<{ a: Pos; b: Pos } | null>(null);
  const [draft, setDraft] = useState<Pos[]>([]);
  const [cursor, setCursor] = useState<Pos | null>(null);

  const selected = selection.length === 1 ? findItem(doc, selection[0]) : undefined;
  const handles = selected ? itemHandles(selected) : [];

  const local = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };
  const world = (e: { clientX: number; clientY: number; altKey?: boolean }, snapIt = true) => {
    const s = local(e);
    const w = toWorld(vp, s.x, s.y);
    return snapIt && grid && !e.altKey ? snap(w, grid) : w;
  };
  const tolerance = HIT_PX / vp.scale;

  const finishPath = useCallback(() => {
    if (tool.kind !== "path") return;
    const pts = draft.filter((p, i) => i === 0 || p.x !== draft[i - 1].x || p.y !== draft[i - 1].y);
    setDraft([]);
    if (pts.length < 2) return;
    const item = newPath(doc, tool.path, pts);
    props.onCommit(addItem(doc, item), doc);
    props.onSelect([item.id]);
    props.onToolDone();
  }, [tool, draft, doc, props]);

  useImperativeHandle(ref, () => ({
    handleKey(e) {
      if (e.code === "Space") spaceHeld.current = e.type === "keydown";
      if (tool.kind !== "path" || e.type !== "keydown" || draft.length === 0) return false;
      if (e.key === "Enter") finishPath();
      else if (e.key === "Escape") setDraft([]);
      else if (e.key === "Backspace") setDraft((d) => d.slice(0, -1));
      else return false;
      return true;
    },
  }));

  // Leaving the path tool abandons an unfinished path.
  useEffect(() => setDraft([]), [tool]);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    svgRef.current?.setPointerCapture(e.pointerId);
    const s = local(e);
    if (e.button === 1 || spaceHeld.current || (e.button === 0 && e.ctrlKey)) {
      gesture.current = { type: "pan", sx: s.x, sy: s.y, vp };
      return;
    }
    if (e.button !== 0) return;
    const raw = world(e, false);
    const at = world(e);

    if (tool.kind === "path") {
      setDraft((d) => [...d, at]);
      return;
    }
    if (tool.kind === "place") {
      const item = newItem(doc, tool.item, at, tool.side);
      props.onCommit(addItem(doc, item), doc);
      props.onSelect([item.id]);
      if (!e.shiftKey) props.onToolDone();
      return;
    }

    const handle = selected ? handleAt(handles, raw, tolerance * 1.4) : null;
    if (selected && handle) {
      gesture.current = { type: "handle", itemId: selected.id, handle, base: doc, start: raw, moved: false };
      return;
    }
    const hit = itemAt(doc, raw, tolerance);
    if (hit) {
      const already = selection.includes(hit.id);
      const ids = e.shiftKey ? (already ? selection.filter((i) => i !== hit.id) : [...selection, hit.id]) : already ? [...selection] : [hit.id];
      props.onSelect(ids, null);
      gesture.current = { type: "move", ids: new Set(ids), base: doc, start: at, moved: false };
      return;
    }
    gesture.current = { type: "marquee", start: raw, current: raw, additive: e.shiftKey };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const at = world(e);
    setCursor(at);
    props.onCursor(at);
    const g = gesture.current;
    if (!g) return;
    const s = local(e);
    switch (g.type) {
      case "pan":
        setViewport(() => ({ ...g.vp, x: g.vp.x + s.x - g.sx, y: g.vp.y + s.y - g.sy }));
        return;
      case "handle": {
        const raw = world(e, false);
        if (!g.moved && Math.hypot(raw.x - g.start.x, raw.y - g.start.y) * vp.scale < DRAG_PX) return;
        g.moved = true;
        const item = findItem(g.base, g.itemId);
        if (item) props.onPreview(replaceItem(g.base, moveHandle(item, g.handle.key, at)));
        return;
      }
      case "move": {
        const dx = at.x - g.start.x;
        const dy = at.y - g.start.y;
        if (!g.moved && Math.hypot(dx, dy) * vp.scale < DRAG_PX) return;
        g.moved = true;
        props.onPreview(moveItems(g.base, g.ids, dx, dy));
        return;
      }
      case "marquee":
        g.current = world(e, false);
        setMarquee({ a: g.start, b: g.current });
        return;
    }
  };

  const onPointerUp = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.type === "handle") {
      if (g.moved) props.onCommit(doc, g.base);
      else onHandleClick(g.itemId, g.handle);
    } else if (g.type === "move" && g.moved) {
      props.onCommit(doc, g.base);
    } else if (g.type === "marquee") {
      setMarquee(null);
      const ids = itemsInRect(doc, g.start, g.current);
      props.onSelect(g.additive ? [...new Set([...selection, ...ids])] : ids, null);
    }
  };

  /** Clicking a path point selects it; clicking it again switches corner ↔ smooth. */
  const onHandleClick = (itemId: string, handle: Handle) => {
    const item = findItem(doc, itemId);
    if (!item || !isPathItem(item) || handle.role !== "point") return;
    const index = Number(handle.key.slice(1));
    if (activePoint?.itemId === itemId && activePoint.index === index) {
      props.onCommit(replaceItem(doc, toggleCorner(item, index)), doc);
    }
    props.onSelect([itemId], { itemId, index });
  };

  /** Double-click on a selected wall or ramp adds a point there. */
  const onDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (tool.kind === "path") {
      finishPath();
      return;
    }
    if (!selected || !isPathItem(selected)) return;
    const at = world(e);
    const span = nearestSpan(selected.points, at);
    if (span.distance > tolerance * 3) return;
    props.onCommit(replaceItem(doc, insertPoint(selected, span.index, at)), doc);
    props.onSelect([selected.id], { itemId: selected.id, index: span.index + 1 });
  };

  // Wheel zooms around the pointer (needs a non-passive listener to stop page scroll).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = local(e);
      setViewport((v) => zoomAt(v, e.deltaY < 0 ? 1.15 : 1 / 1.15, s.x, s.y));
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [setViewport]);

  return (
    <svg
      ref={svgRef}
      className={`pbe-canvas pbe-canvas--${tool.kind}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => props.onCursor(null)}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => e.preventDefault()}
    >
      <g transform={`translate(${vp.x} ${vp.y}) scale(${vp.scale})`}>
        <TableBackdrop doc={doc} grid={grid} />
        {doc.items.map((item) => (
          <ItemSvg key={item.id} item={item} selected={selection.includes(item.id)} />
        ))}
        {props.overlay}
        {tool.kind === "path" && draft.length > 0 && (
          <polyline
            points={[...draft, ...(cursor ? [cursor] : [])].map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="#00e5ff"
            strokeWidth={2 / vp.scale}
            strokeDasharray={`${6 / vp.scale} ${4 / vp.scale}`}
          />
        )}
        {marquee && (
          <rect
            x={Math.min(marquee.a.x, marquee.b.x)}
            y={Math.min(marquee.a.y, marquee.b.y)}
            width={Math.abs(marquee.b.x - marquee.a.x)}
            height={Math.abs(marquee.b.y - marquee.a.y)}
            fill="rgba(0,229,255,0.08)"
            stroke="#00e5ff"
            strokeWidth={1 / vp.scale}
            strokeDasharray={`${4 / vp.scale} ${3 / vp.scale}`}
          />
        )}
        {selected && <HandlesSvg handles={handles} scale={vp.scale} activeIndex={activePoint?.itemId === selected.id ? activePoint.index : null} />}
      </g>
    </svg>
  );
});
