import type { Handle } from "../model/handles";

const SIZE_PX = 5;

/**
 * Drag handles for the selected item, drawn the same size on screen at any zoom.
 * Path points: round = smooth, square = corner; the active point is filled.
 */
export function HandlesSvg({ handles, scale, activeIndex }: { handles: readonly Handle[]; scale: number; activeIndex: number | null }) {
  const r = SIZE_PX / scale;
  return (
    <g strokeWidth={1.5 / scale}>
      {handles.map((h) => {
        const active = h.role === "point" && activeIndex !== null && h.key === `p${activeIndex}`;
        const fill = active ? "#00e5ff" : h.role === "move" ? "#ffcc00" : h.role === "point" ? "#ffffff" : "#ff6b00";
        return h.corner ? (
          <rect key={h.key} x={h.x - r} y={h.y - r} width={r * 2} height={r * 2} fill={fill} stroke="#0c0400" />
        ) : (
          <circle key={h.key} cx={h.x} cy={h.y} r={r} fill={fill} stroke="#0c0400" />
        );
      })}
    </g>
  );
}
