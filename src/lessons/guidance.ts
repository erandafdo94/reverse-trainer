import type { Pose } from '../sim/car';
import { endOf, posesAlong, type Move } from './route';

export function routePoints(start: Pose, moves: readonly Move[]): Pose[] {
  let from = start;
  return moves.flatMap((move) => {
    const points = posesAlong(from, move);
    from = endOf(from, move);
    return points;
  });
}
