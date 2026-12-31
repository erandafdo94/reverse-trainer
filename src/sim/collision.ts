import { CAR, NOSE, TAIL, carCorners, clamp, toCar, type Point, type Pose } from './car';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Obstacle extends Rect {
  kind: 'wall' | 'cone' | 'car';
}

export const contains = (rect: Rect, point: Point) =>
  point.x >= rect.x &&
  point.x <= rect.x + rect.width &&
  point.y >= rect.y &&
  point.y <= rect.y + rect.height;

const rectCorners = (rect: Rect): Point[] => [
  { x: rect.x, y: rect.y },
  { x: rect.x + rect.width, y: rect.y },
  { x: rect.x + rect.width, y: rect.y + rect.height },
  { x: rect.x, y: rect.y + rect.height },
];

/** Separating-axis test between the car body, grown by margin, and an upright rectangle. */
export function overlaps(pose: Pose, rect: Rect, margin = 0): boolean {
  const corners = carCorners(pose, margin);
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  if (Math.min(...xs) >= rect.x + rect.width || Math.max(...xs) <= rect.x) return false;
  if (Math.min(...ys) >= rect.y + rect.height || Math.max(...ys) <= rect.y) return false;

  const local = rectCorners(rect).map((corner) => toCar(pose, corner));
  const aheads = local.map((corner) => corner.ahead);
  const lefts = local.map((corner) => corner.left);
  const side = CAR.halfWidth + margin;
  return (
    Math.min(...aheads) < NOSE + margin &&
    Math.max(...aheads) > TAIL - margin &&
    Math.min(...lefts) < side &&
    Math.max(...lefts) > -side
  );
}

export const isBlocked = (pose: Pose, obstacles: readonly Obstacle[], margin = 0) =>
  obstacles.some((obstacle) => overlaps(pose, obstacle, margin));

export interface TouchPoint {
  ahead: number;
  left: number;
}

/** Points on the car body that are touching, in car coordinates. */
export function touchPoints(pose: Pose, obstacles: readonly Obstacle[]): TouchPoint[] {
  const touching = obstacles.filter((obstacle) => overlaps(pose, obstacle));
  return touching.flatMap((obstacle) => {
    const bodyInside = carCorners(pose)
      .filter((corner) => contains(obstacle, corner))
      .map((corner) => toCar(pose, corner));
    const obstacleInside = rectCorners(obstacle)
      .map((corner) => toCar(pose, corner))
      .filter(
        ({ ahead, left }) => ahead >= TAIL && ahead <= NOSE && Math.abs(left) <= CAR.halfWidth,
      );
    const found = [...bodyInside, ...obstacleInside];
    if (found.length > 0) return found;
    const centre = toCar(pose, {
      x: obstacle.x + obstacle.width / 2,
      y: obstacle.y + obstacle.height / 2,
    });
    return [
      {
        ahead: clamp(centre.ahead, TAIL, NOSE),
        left: clamp(centre.left, -CAR.halfWidth, CAR.halfWidth),
      },
    ];
  });
}
