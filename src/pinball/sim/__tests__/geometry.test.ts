import { describe, expect, it } from "vitest";
import { vec } from "../core/vec";
import { arc, capsule, polyline, post, splinePoints } from "../geometry/builders";
import { distanceToShape } from "../geometry/distance";

const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe("capsule distance", () => {
  const segment = capsule(vec(0, 0), vec(100, 0), 0);

  it("measures perpendicular distance to a segment, on both sides", () => {
    const above = distanceToShape(segment, vec(50, -10));
    near(above.distance, 10);
    near(above.normal.y, -1);
    const below = distanceToShape(segment, vec(50, 7));
    near(below.distance, 7);
    near(below.normal.y, 1);
  });

  it("measures to the end caps beyond the segment", () => {
    const s = distanceToShape(segment, vec(103, 4));
    near(s.distance, 5);
    near(s.normal.x, 0.6);
    near(s.normal.y, 0.8);
  });

  it("treats a zero-length capsule as a circle", () => {
    const s = distanceToShape(post(vec(10, 10), 5), vec(10, 30));
    near(s.distance, 15);
    near(s.normal.y, 1);
  });

  it("follows the taper of an uneven capsule", () => {
    const flipper = capsule(vec(0, 0), vec(100, 0), 10, 5);
    // Straight above the base and tip, the surface is at the end radii.
    near(distanceToShape(flipper, vec(-20, 0)).distance, 10);
    near(distanceToShape(flipper, vec(120, 0)).distance, 15);
    // Midway the surface sits between 5 and 10 above the axis.
    const mid = distanceToShape(flipper, vec(50, -30)).distance;
    expect(mid).toBeGreaterThan(30 - 10);
    expect(mid).toBeLessThan(30 - 5);
  });

  it("reports negative distance inside", () => {
    expect(distanceToShape(post(vec(0, 0), 10), vec(3, 0)).distance).toBeLessThan(0);
  });
});

describe("arc distance", () => {
  // Top half of a circle of radius 100 around the origin.
  const top = arc(vec(0, 0), 100, -180, 180, 2);

  it("measures from inside the arc", () => {
    const s = distanceToShape(top, vec(0, -90));
    near(s.distance, 8);
    near(s.normal.y, 1); // pointing back toward the centre
  });

  it("measures from outside the arc", () => {
    const s = distanceToShape(top, vec(0, -110));
    near(s.distance, 8);
    near(s.normal.y, -1);
  });

  it("uses the end caps outside the angular range", () => {
    // Below the right end (100, 0).
    const s = distanceToShape(top, vec(100, 20));
    near(s.distance, 18);
    near(s.normal.y, 1);
  });
});

describe("builders", () => {
  it("polyline makes one capsule per edge, plus a closing edge", () => {
    const square = [vec(0, 0), vec(10, 0), vec(10, 10), vec(0, 10)];
    expect(polyline(square, 1)).toHaveLength(3);
    expect(polyline(square, 1, true)).toHaveLength(4);
  });

  it("splinePoints passes through every control point", () => {
    const controls = [vec(0, 0), vec(100, 50), vec(200, 0)];
    const points = splinePoints(controls, 10);
    for (const c of controls) {
      expect(points.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 1e-9)).toBe(true);
    }
    expect(points.length).toBeGreaterThan(20);
  });
});
