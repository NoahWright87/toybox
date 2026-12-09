import type { Shape } from "../../sim/geometry/shapes";

export interface ShapeStyle {
  readonly stroke: string;
  readonly fill?: string;
  readonly opacity?: number;
  /** Extra width added around the shape (for selection halos). */
  readonly grow?: number;
}

/** One sim shape as SVG, in world units (mm). */
export function ShapeSvg({ shape, style }: { shape: Shape; style: ShapeStyle }) {
  const grow = style.grow ?? 0;
  const common = { opacity: style.opacity, strokeLinecap: "round" as const, fill: "none" };
  if (shape.kind === "arc") {
    const { center: c, radius: r, start, sweep } = shape;
    const a = { x: c.x + r * Math.cos(start), y: c.y + r * Math.sin(start) };
    const b = { x: c.x + r * Math.cos(start + sweep), y: c.y + r * Math.sin(start + sweep) };
    const large = sweep > Math.PI ? 1 : 0;
    return (
      <path
        d={`M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`}
        stroke={style.stroke}
        strokeWidth={(shape.thickness + grow) * 2}
        {...common}
      />
    );
  }
  const { a, b, ra, rb } = shape;
  const isPoint = a.x === b.x && a.y === b.y;
  if (isPoint) {
    return <circle cx={a.x} cy={a.y} r={Math.max(ra, rb) + grow} fill={style.fill ?? style.stroke} opacity={style.opacity} />;
  }
  if (ra === rb) {
    return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={style.stroke} strokeWidth={(ra + grow) * 2} {...common} />;
  }
  // Tapered capsule (flipper): two circles joined by a quad.
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const nx = -(b.y - a.y) / len;
  const ny = (b.x - a.x) / len;
  const [r1, r2] = [ra + grow, rb + grow];
  const fill = style.fill ?? style.stroke;
  return (
    <g opacity={style.opacity} fill={fill}>
      <circle cx={a.x} cy={a.y} r={r1} />
      <circle cx={b.x} cy={b.y} r={r2} />
      <polygon
        points={`${a.x + nx * r1},${a.y + ny * r1} ${b.x + nx * r2},${b.y + ny * r2} ${b.x - nx * r2},${b.y - ny * r2} ${a.x - nx * r1},${a.y - ny * r1}`}
      />
    </g>
  );
}
