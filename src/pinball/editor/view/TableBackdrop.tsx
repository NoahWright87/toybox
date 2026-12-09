import { memo } from "react";
import type { TableDoc } from "../../table/doc";

/** Playfield, grid, plunger lane and drain line, in world units (mm). */
export const TableBackdrop = memo(function TableBackdrop({ doc, grid }: { doc: TableDoc; grid: number | null }) {
  const { width: w, height: h, plunger: p } = doc;
  const minor = grid && grid >= 5 ? grid * 2 : 10;
  const lines = [];
  for (let x = 0; x <= w; x += minor) {
    lines.push(<line key={`x${x}`} x1={x} y1={0} x2={x} y2={h} strokeOpacity={x % 50 === 0 ? 0.35 : 0.15} />);
  }
  for (let y = 0; y <= h; y += minor) {
    lines.push(<line key={`y${y}`} x1={0} y1={y} x2={w} y2={y} strokeOpacity={y % 50 === 0 ? 0.35 : 0.15} />);
  }
  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill="#1a0a2e" />
      <g stroke="#5b2d8e" strokeWidth={0.5}>{lines}</g>
      {/* Plunger: the ball's resting spot and the rod below it. */}
      <rect x={p.x - p.width / 2} y={p.ledgeY - 3} width={p.width} height={6} fill="#d8d8d8" />
      <rect x={p.x - p.width * 0.18} y={p.ledgeY + 3} width={p.width * 0.36} height={p.travel} fill="#a0a0a0" />
      <circle cx={p.x} cy={p.ledgeY - 18.5} r={13.5} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeDasharray="3 3" />
      {/* Anything below this line drains. */}
      <line x1={0} y1={h} x2={w} y2={h} stroke="#ff4040" strokeWidth={1.5} strokeDasharray="8 6" />
    </g>
  );
});
