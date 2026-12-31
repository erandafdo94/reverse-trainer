import { directionOf, toWorld, travel, type Gear, type Point, type Pose } from './car';
import { isBlocked, touchPoints, type Obstacle } from './collision';

export interface LookAhead {
  /** From where the car is to where it will be. */
  poses: Pose[];
  /** Where on the car it would touch something, or null when the way is free. */
  touch: Point | null;
}

const SPACING = 0.05;

/** Where the car goes if she keeps the wheel as it is. Stops at the first touch. */
export function lookAhead(
  pose: Pose,
  wheel: number,
  gear: Gear,
  obstacles: readonly Obstacle[],
  distance: number,
): LookAhead {
  const poses = [pose];
  const count = Math.round(distance / SPACING);
  for (let i = 1; i <= count; i++) {
    const next = travel(pose, wheel, directionOf(gear) * SPACING * i);
    if (isBlocked(next, obstacles)) {
      const { ahead, left } = touchPoints(next, obstacles)[0]!;
      return { poses, touch: toWorld(next, ahead, left) };
    }
    poses.push(next);
  }
  return { poses, touch: null };
}
