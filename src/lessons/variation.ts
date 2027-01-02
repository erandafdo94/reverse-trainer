import { toWorld, type Pose } from '../sim/car';
import { isBlocked } from '../sim/collision';
import { finishState } from './finish';
import { buildLayout, buildWithRoom, mirror, oneTurn, type Layout, type LessonId } from './layout';
import { endOf, planRoute } from './route';

const MOST_TRIES = 8;
const ROOM_TO_START = 0.15;
interface Shift {
  along: number;
  across: number;
  turn: number;
}
/** Metres along and across, and radians, that the start moves at most. */
const SHIFT: Shift = { along: 0.9, across: 0.25, turn: 0.06 };
/** Lessons with room to spare need a bigger change before remembered moves stop working. */
const BIGGER_SHIFTS: Partial<Record<LessonId, Shift>> = {
  1: { along: 2.5, across: 0.4, turn: 0.1 },
  3: { along: 2.5, across: 0.4, turn: 0.1 },
  4: { along: 2, across: 0.3, turn: 0.1 },
  5: { along: 2, across: 0.5, turn: 0.35 },
  6: { along: 2, across: 0.5, turn: 0.1 },
  11: { along: 2, across: 0.5, turn: 0.1 },
};
/** Lesson 2 is about correcting a slant, so there always is one, to either side. */
const SLANT = { least: 0.05, most: 0.11 };

function shifted(id: LessonId, start: Pose, random: () => number): Pose {
  const { along, across, turn } = BIGGER_SHIFTS[id] ?? SHIFT;
  const spread = (most: number) => (random() * 2 - 1) * most;
  const moved = toWorld(start, spread(along), spread(across));
  if (id === 2) {
    const slant = SLANT.least + random() * (SLANT.most - SLANT.least);
    return { ...moved, heading: random() < 0.5 ? slant : -slant };
  }
  return { ...moved, heading: start.heading + spread(turn) };
}

function canFinish(id: LessonId, layout: Layout) {
  const { start, obstacles } = layout;
  if (isBlocked(start, obstacles, ROOM_TO_START)) return false;
  const moves = planRoute(id, layout, start);
  return moves !== null && finishState(moves.reduce(endOf, start), layout) === 'done';
}

function vary(id: LessonId, guided: boolean, random: () => number): Layout {
  if (id === 13) return oneTurn(0.3 + random() * 0.7, 5 + random() * 2);
  const room = guided ? 0.6 + random() * 0.4 : random() * 0.4;
  const layout = buildWithRoom(id, room, false);
  return { ...layout, start: shifted(id, layout.start, random) };
}

/** A slightly different place each time, so remembered moves don't work but looking does. */
export function varyLayout(
  id: LessonId,
  guided: boolean,
  mirrored: boolean,
  random: () => number,
): Layout {
  for (let i = 0; i < MOST_TRIES; i++) {
    const layout = vary(id, guided, random);
    if (canFinish(id, layout)) return mirrored ? mirror(layout) : layout;
  }
  return buildLayout(id, guided, mirrored);
}
