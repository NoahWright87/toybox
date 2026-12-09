import { add, fromAngle, scale, vec } from "../sim/core/vec";
import { flipperShape } from "../sim/entities/flipper";
import { arc, capsule, offsetPolyline, polyline, post, splinePoints } from "../sim/geometry/builders";
import type { Shape } from "../sim/geometry/shapes";
import {
  centredCapsule,
  dropTargetSegments,
  ELEMENT_RADIUS,
  pathPoints,
  RAMP_RAIL_RADIUS,
  SENSOR_RADIUS,
  toVec,
} from "./compile";
import type { DocItem } from "./doc";

const DEG = Math.PI / 180;

/**
 * The shapes an item occupies, exactly as the game builds them (flippers at rest).
 * The editor draws these and hit-tests against them.
 */
export function itemShapes(item: DocItem): Shape[] {
  switch (item.kind) {
    case "wall":
      return polyline(pathPoints(item.points), item.radius);
    case "arc":
      return [arc(vec(item.cx, item.cy), item.r, item.startDeg, item.sweepDeg, item.radius)];
    case "post":
    case "bumper":
      return [post(vec(item.x, item.y), item.r)];
    case "slingshot": {
      const [a, b, c] = [item.a, item.b, item.c].map(toVec);
      return [capsule(a, b, ELEMENT_RADIUS), capsule(b, c, ELEMENT_RADIUS), capsule(c, a, ELEMENT_RADIUS)];
    }
    case "standup":
      return [capsule(toVec(item.a), toVec(item.b), ELEMENT_RADIUS)];
    case "dropBank":
      return dropTargetSegments(toVec(item.a), toVec(item.b), item.count).map((t) => capsule(t.a, t.b, ELEMENT_RADIUS));
    case "rollover":
      return [centredCapsule(item.x, item.y, item.length, item.angleDeg, SENSOR_RADIUS)];
    case "spinner":
      return [capsule(toVec(item.a), toVec(item.b), SENSOR_RADIUS)];
    case "kickback":
      return [centredCapsule(item.x, item.y, item.width, 0, SENSOR_RADIUS)];
    case "flipper":
      return [
        flipperShape(
          {
            id: item.id,
            side: item.side,
            pivot: vec(item.x, item.y),
            length: item.length,
            baseRadius: item.baseRadius,
            tipRadius: item.tipRadius,
            restAngle: item.restDeg * DEG,
            upAngle: item.upDeg * DEG,
            material: { restitution: 0, friction: 0 },
          },
          item.restDeg * DEG,
        ),
      ];
    case "ramp": {
      const centre = splinePoints(item.points.map(toVec), 10);
      const offset = item.width / 2 + RAMP_RAIL_RADIUS;
      return [
        ...polyline(offsetPolyline(centre, -offset), RAMP_RAIL_RADIUS),
        ...polyline(offsetPolyline(centre, offset), RAMP_RAIL_RADIUS),
      ];
    }
  }
}

/** Where a flipper's tip sits at its rest and up angles (for the editor's swing arc). */
export function flipperTips(item: Extract<DocItem, { kind: "flipper" }>) {
  const pivot = vec(item.x, item.y);
  return {
    rest: add(pivot, scale(fromAngle(item.restDeg * DEG), item.length)),
    up: add(pivot, scale(fromAngle(item.upDeg * DEG), item.length)),
  };
}
