import { angleBetween, carCorners, type Pose } from '../sim/car';
import { contains } from '../sim/collision';
import type { Layout } from './layout';

export type FinishState = 'done' | 'wrong way round' | 'crooked' | 'partly in' | 'not there';

/** Judges where a stopped car stands. */
export function finishState(pose: Pose, layout: Layout): FinishState {
  const off = Math.abs(angleBetween(pose.heading, layout.facing.heading));
  const { finish } = layout;
  if (!finish) return off <= layout.facing.tolerance ? 'done' : 'not there';

  const inside = carCorners(pose).filter((corner) => contains(finish, corner)).length;
  if (inside === 4 && off <= layout.facing.tolerance) return 'done';
  if (inside >= 2 && off > Math.PI / 2) return 'wrong way round';
  if (inside >= 2 && contains(finish, pose) && off > layout.facing.tolerance) return 'crooked';
  return inside > 0 ? 'partly in' : 'not there';
}
