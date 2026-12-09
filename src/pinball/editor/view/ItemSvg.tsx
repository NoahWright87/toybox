import { memo } from "react";
import { splinePoints } from "../../sim/geometry/builders";
import { toVec } from "../../table/compile";
import type { DocItem } from "../../table/doc";
import { itemShapes } from "../../table/itemShapes";
import { ShapeSvg, type ShapeStyle } from "./ShapeSvg";

/** Editor colours, close to the game's placeholder art. */
const STYLE: Record<DocItem["kind"], ShapeStyle> = {
  wall: { stroke: "#d4d0c8" },
  arc: { stroke: "#d4d0c8" },
  post: { stroke: "#ff6b00", fill: "#1a1a1a" },
  bumper: { stroke: "#7b3dbe", fill: "#7b3dbe" },
  slingshot: { stroke: "#ff6b00" },
  standup: { stroke: "#ffcc00" },
  dropBank: { stroke: "#ff6b00" },
  rollover: { stroke: "#8a7aa8" },
  spinner: { stroke: "#a8b0b8" },
  kickback: { stroke: "#44dd55" },
  flipper: { stroke: "#cc4400", fill: "#f4f4f4" },
  ramp: { stroke: "#d8e0ea" },
};

const SELECTED: ShapeStyle = { stroke: "#00e5ff", fill: "#00e5ff", opacity: 0.45, grow: 3 };

function styleFor(item: DocItem): ShapeStyle {
  if (item.kind === "wall" && item.oneWay) return { stroke: "#ffb060" };
  if (item.kind === "wall" && item.material === "rubber") return { stroke: "#2a2a2a" };
  return STYLE[item.kind];
}

/** One table item: its selection halo (if selected), then the item itself. */
export const ItemSvg = memo(function ItemSvg({ item, selected }: { item: DocItem; selected: boolean }) {
  const shapes = itemShapes(item);
  const style = styleFor(item);
  return (
    <g>
      {selected && shapes.map((s, i) => <ShapeSvg key={`h${i}`} shape={s} style={SELECTED} />)}
      {item.kind === "ramp" && <RampBed item={item} />}
      {item.kind === "slingshot" && (
        <polygon points={[item.a, item.b, item.c].map((p) => `${p.x},${p.y}`).join(" ")} fill="#1a1a1a" />
      )}
      {shapes.map((s, i) => (
        <ShapeSvg key={i} shape={s} style={item.kind === "slingshot" && i > 0 ? { stroke: "#1a1a1a" } : style} />
      ))}
      {item.kind === "bumper" && <circle cx={item.x} cy={item.y} r={item.r * 0.45} fill="#d090ff" />}
      {item.kind === "rollover" && item.label && (
        <text x={item.x} y={item.y + item.length / 2 + 14} fontSize={10} textAnchor="middle" fill="#c0c0c0" className="pbe-label">
          {item.label}
        </text>
      )}
      {item.kind === "wall" && item.oneWay && <GateArrows item={item} />}
    </g>
  );
});

function RampBed({ item }: { item: Extract<DocItem, { kind: "ramp" }> }) {
  const pts = splinePoints(item.points.map(toVec), 10);
  return (
    <polyline
      points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
      fill="none"
      stroke="#6080c0"
      strokeOpacity={0.35}
      strokeWidth={item.width}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

/** Arrows showing which way a one-way gate lets balls through. */
function GateArrows({ item }: { item: Extract<DocItem, { kind: "wall" }> }) {
  const arrows = [];
  for (let i = 0; i + 1 < item.points.length; i++) {
    const a = item.points[i];
    const b = item.points[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    const left = { x: dir.y, y: -dir.x };
    const n = item.oneWay === "left" ? left : { x: -left.x, y: -left.y };
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const tip = { x: m.x + n.x * 14, y: m.y + n.y * 14 };
    arrows.push(
      <g key={i} stroke="#ffb060" strokeWidth={1.5} fill="none">
        <line x1={m.x - n.x * 6} y1={m.y - n.y * 6} x2={tip.x} y2={tip.y} />
        <polyline
          points={`${tip.x - n.x * 5 + dir.x * 4},${tip.y - n.y * 5 + dir.y * 4} ${tip.x},${tip.y} ${tip.x - n.x * 5 - dir.x * 4},${tip.y - n.y * 5 - dir.y * 4}`}
        />
      </g>,
    );
  }
  return <>{arrows}</>;
}
