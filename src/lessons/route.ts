import {
  angleBetween,
  curvature,
  directionOf,
  toCar,
  travel,
  type Gear,
  type Pose,
} from '../sim/car';
import { isBlocked, type Rect } from '../sim/collision';
import { finishState } from './finish';
import type { Layout, LessonId } from './layout';

/** One stretch of driving with the wheel held still. */
export interface Move {
  gear: Gear;
  wheel: number;
  distance: number;
  /** When to stop, for moves that don't end lined up with the finish. */
  until?: string;
}

const CHECK_EVERY = 0.1;

const signed = (move: Move) => directionOf(move.gear) * move.distance;

export const endOf = (pose: Pose, move: Move) => travel(pose, move.wheel, signed(move));

export function posesAlong(pose: Pose, move: Move, spacing = CHECK_EVERY): Pose[] {
  const count = Math.max(1, Math.ceil(move.distance / spacing));
  return Array.from({ length: count + 1 }, (_, i) =>
    travel(pose, move.wheel, (signed(move) * i) / count),
  );
}

const isClear = (pose: Pose, move: Move, layout: Layout, margin: number) =>
  posesAlong(pose, move).every((at) => !isBlocked(at, layout.obstacles, margin));

/** Ways to line up with the heading in one gear: turn onto it, or go straight when nearly there. */
function turnsTo(
  pose: Pose,
  heading: number,
  template: Template,
  sizes: readonly number[],
): Move[] {
  const { gear, closeEnough } = template;
  const turn = angleBetween(heading, pose.heading);
  const noTurn: Move[] = Math.abs(turn) < closeEnough ? [{ gear, wheel: 0, distance: 0 }] : [];
  if (Math.abs(turn) > (Math.PI * 2) / 3) return [];
  return [
    ...noTurn,
    ...sizes.map((size) => {
      const wheel = (Math.sign(turn) || 1) * directionOf(gear) * size;
      return { gear, wheel, distance: Math.abs(turn / curvature(wheel)) };
    }),
  ];
}

interface Template {
  firstGears: Gear[];
  gear: Gear;
  wheels: number[];
  /** How far off the finish heading still counts as lined up. */
  closeEnough: number;
}

const TEMPLATES: Record<Exclude<LessonId, 5 | 7 | 10 | 11>, Template> = {
  1: { firstGears: ['D', 'R'], gear: 'D', wheels: [1], closeEnough: 0.06 },
  2: { firstGears: ['D', 'R'], gear: 'R', wheels: [0.3], closeEnough: 0.03 },
  3: { firstGears: ['D', 'R'], gear: 'R', wheels: [1], closeEnough: 0.06 },
  4: { firstGears: ['D', 'R'], gear: 'R', wheels: [1], closeEnough: 0.06 },
  6: { firstGears: ['D', 'R'], gear: 'R', wheels: [1], closeEnough: 0.06 },
  8: { firstGears: ['D', 'R'], gear: 'R', wheels: [1], closeEnough: 0.06 },
  9: { firstGears: ['D', 'R'], gear: 'D', wheels: [1], closeEnough: 0.06 },
  12: { firstGears: ['D', 'R'], gear: 'R', wheels: [1], closeEnough: 0.06 },
  13: {
    firstGears: ['D', 'R'],
    gear: 'R',
    wheels: [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
    closeEnough: 0.06,
  },
};
const INTO_LANE: Template = {
  firstGears: ['D', 'R'],
  gear: 'D',
  wheels: [1],
  closeEnough: 0.06,
};
/** Ways to straighten up beside the kerb when the car is already most of the way in. */
const BY_THE_KERB: Template[] = (['R', 'D'] as const).map((gear) => ({
  firstGears: ['D', 'R'],
  gear,
  wheels: [1, 0.6],
  closeEnough: 0.06,
}));

const SMALL_TURN = 0.2;
const GENTLE = 0.3;

const MARGINS = [0.35, 0.25, 0.15, 0.05];
const TIGHTNESS_COST = 1.5;
const OFF_CENTRE_COST = 3;
const CHANGE_GEAR_COST = 5;
const BIG_TURN_FOR_SMALL_FIX_COST = 3;
const LONGEST_STRAIGHT = 10;
const SHORT_STRETCH = 0.7;

/** Metres to drive, plus a price for each extra stop, so she gets a few long stretches. */
const costOf = (moves: readonly Move[]) => moves.reduce((sum, move) => sum + effortOf(move), 0);

const effortOf = ({ distance }: Move) => distance + (distance < SHORT_STRETCH ? 4 : 1);

function isRouteClear(start: Pose, moves: readonly Move[], layout: Layout, margin: number) {
  let from = start;
  return moves.every((move) => {
    const clear = isClear(from, move, layout, margin);
    from = endOf(from, move);
    return clear;
  });
}

/** Index of the widest margin the whole route keeps, or -1 when it touches something. */
function tightnessOf(start: Pose, moves: readonly Move[], layout: Layout) {
  if (!isRouteClear(start, moves, layout, MARGINS.at(-1)!)) return -1;
  return MARGINS.findIndex((margin) => isRouteClear(start, moves, layout, margin));
}

/** Where the car stands when it is in the middle of the finish. */
function parkedPose(finish: Rect, heading: number): Pose {
  const axleToMiddle = 1.3;
  return {
    x: finish.x + finish.width / 2 - axleToMiddle * Math.cos(heading),
    y: finish.y + finish.height / 2 - axleToMiddle * Math.sin(heading),
    heading,
  };
}

/** Drive straight, turn once until the car lines up with the finish, then drive straight in. */
function planSingleTurn(
  pose: Pose,
  wheelNow: number,
  layout: Layout,
  template: Template,
): Move[] | null {
  const { finish, facing } = layout;
  if (!finish) return null;
  const target = parkedPose(finish, facing.heading);

  const turnLeft = Math.abs(angleBetween(facing.heading, pose.heading));
  const wheels = turnLeft < SMALL_TURN ? [GENTLE, ...template.wheels] : template.wheels;

  let best: Move[] | null = null;
  let least = Infinity;
  for (const firstGear of template.firstGears) {
    for (let first = 0; first <= LONGEST_STRAIGHT; first += 0.1) {
      const approach: Move = { gear: firstGear, wheel: 0, distance: first };
      const turnFrom = endOf(pose, approach);
      if (isBlocked(turnFrom, layout.obstacles, MARGINS.at(-1))) break;
      for (const turn of turnsTo(turnFrom, facing.heading, template, wheels)) {
        const straightFrom = endOf(turnFrom, turn);
        const left =
          ((target.x - straightFrom.x) * Math.cos(facing.heading) +
            (target.y - straightFrom.y) * Math.sin(facing.heading)) *
          directionOf(template.gear);
        if (left < 0) continue;
        const last: Move = { gear: template.gear, wheel: 0, distance: left };
        if (finishState(endOf(straightFrom, last), layout) !== 'done') continue;

        const moves = [approach, turn, last].filter((move) => move.distance > 0.02);
        const turnsBack = firstGear !== template.gear && first > 0 ? CHANGE_GEAR_COST : 0;
        const offCentre = Math.abs(
          (straightFrom.x - target.x) * Math.sin(facing.heading) -
            (straightFrom.y - target.y) * Math.cos(facing.heading),
        );
        const overTurns =
          turnLeft < SMALL_TURN &&
          Math.abs(turn.wheel) > GENTLE &&
          Math.abs(turn.wheel - wheelNow) > 0.1
            ? BIG_TURN_FOR_SMALL_FIX_COST
            : 0;
        const cost = moves.reduce(
          (sum, move) => sum + effortOf(move),
          turnsBack + overTurns + offCentre * OFF_CENTRE_COST,
        );
        if (cost >= least) continue;
        const tightness = tightnessOf(pose, moves, layout);
        if (tightness < 0 || cost + tightness * TIGHTNESS_COST >= least) continue;
        least = cost + tightness * TIGHTNESS_COST;
        best = moves;
      }
    }
  }
  return best;
}

const GAP_MARGINS = [0.3, 0.2, 0.1, 0.03];
const USEFUL_TURN = 0.35;
const MOST_MOVES = 8;

interface GapMove {
  move: Move;
  turned: number;
}

/** The full-lock move that brings the car closest to facing the other way. */
function bestGapMove(pose: Pose, layout: Layout, turnSign: number, margin: number): GapMove | null {
  const needed = Math.abs(angleBetween(layout.facing.heading, pose.heading));
  let best: GapMove | null = null;
  for (const gear of ['D', 'R'] as const) {
    const wheel = turnSign * directionOf(gear);
    const longest = needed / Math.abs(curvature(wheel));
    let distance = 0;
    while (distance < longest) {
      const next = Math.min(longest, distance + 0.05);
      if (isBlocked(endOf(pose, { gear, wheel, distance: next }), layout.obstacles, margin)) break;
      distance = next;
    }
    const turned = distance * Math.abs(curvature(wheel));
    if (turned > (best?.turned ?? 0.05) + 0.01) best = { move: { gear, wheel, distance }, turned };
  }
  return best;
}

/** Keeps the most room it can, and accepts less when that would make the move pointless. */
function nextGapMove(pose: Pose, layout: Layout, turnSign: number): Move | null {
  const options = GAP_MARGINS.map((margin) => bestGapMove(pose, layout, turnSign, margin));
  const useful = options.find((option) => option && option.turned > USEFUL_TURN);
  return (useful ?? options.findLast((option) => option !== null))?.move ?? null;
}

function planGapTurn(start: Pose, layout: Layout): Move[] | null {
  const remaining = angleBetween(layout.facing.heading, start.heading);
  const roadMiddle = layout.view.y + layout.view.height / 2;
  const nearlyOpposite = Math.abs(remaining) > Math.PI - 0.3;
  const turnSign = nearlyOpposite ? Math.sign(roadMiddle - layout.start.y) : Math.sign(remaining);
  const moves: Move[] = [];
  let pose = start;
  while (finishState(pose, layout) !== 'done') {
    const move = moves.length < MOST_MOVES ? nextGapMove(pose, layout, turnSign) : null;
    if (!move) return moves.length > 0 ? moves : null;
    moves.push(move);
    pose = endOf(pose, move);
  }
  return moves;
}

const SWING_STEP = 0.1;
const APPROACH_STEP = 0.2;
const LONGEST_APPROACH = 13;
/** Metres too far in that the room by the kerb still absorbs. */
const SWUNG_TOO_FAR = 0.3;

interface Swing {
  /** Both turns are driven in this gear. */
  gear: Gear;
  /** The longest straight stretch needed at the end. */
  longestEnd: number;
  untilSwung: string;
}

const SWINGS: Record<7 | 10 | 11, Swing> = {
  7: {
    gear: 'R',
    longestEnd: 1.8,
    untilSwung: 'until the back of the car is going into the green space',
  },
  10: { gear: 'D', longestEnd: 8, untilSwung: 'until the front is out on the road' },
  11: { gear: 'R', longestEnd: 10, untilSwung: 'until the back points at the way through' },
};
const LEAST_SWING = 0.15;
const MOST_SWING = 1.05;

/** Drive straight, turn towards the finish, then turn the other way until the car is straight. */
function planSwing(pose: Pose, layout: Layout, { gear, longestEnd, untilSwung }: Swing) {
  const { finish, facing } = layout;
  if (!finish) return null;
  const target = parkedPose(finish, facing.heading);
  const side = Math.sign(toCar({ ...pose, heading: facing.heading }, target).left) || 1;
  const radius = 1 / curvature(1);
  const count = Math.round((MOST_SWING - LEAST_SWING) / SWING_STEP) + 1;
  const swings = Array.from({ length: count }, (_, i) => LEAST_SWING + i * SWING_STEP);
  // Going back with the wheel to one side turns the nose to the other.
  const noseSide = side * directionOf(gear);
  const swungNow = angleBetween(pose.heading, facing.heading) * noseSide;
  // Part way in, the slant she already has may be just right.
  if (swungNow > 0.05) swings.push(swungNow);

  let best: Move[] | null = null;
  let least = Infinity;
  for (const firstGear of ['D', 'R'] as const) {
    for (let first = 0; first <= LONGEST_APPROACH; first += APPROACH_STEP) {
      const approach: Move = { gear: firstGear, wheel: 0, distance: first };
      const swingFrom = endOf(pose, approach);
      if (isBlocked(swingFrom, layout.obstacles, MARGINS.at(-1))) break;
      for (const swing of swings) {
        const turn = angleBetween(facing.heading + noseSide * swing, swingFrom.heading);
        if (turn * noseSide < -1e-6) continue;
        const swingIn: Move = {
          gear,
          wheel: side,
          distance: Math.abs(turn) * radius,
          until: untilSwung,
        };
        const slantFrom = endOf(swingFrom, swingIn);
        const across = toCar({ ...slantFrom, heading: facing.heading }, target).left * side;
        const slant = (across - radius * (1 - Math.cos(swing))) / Math.sin(swing);
        if (slant < -SWUNG_TOO_FAR) continue;
        const between: Move = { gear, wheel: 0, distance: Math.max(0, slant) };
        const straighten: Move = {
          gear,
          wheel: -side,
          distance: swing * radius,
          until: 'until the car is straight',
        };
        const lastFrom = endOf(endOf(slantFrom, between), straighten);
        const { ahead } = toCar(lastFrom, target);
        if (Math.abs(ahead) > longestEnd) continue;
        const last: Move = { gear: ahead > 0 ? 'D' : 'R', wheel: 0, distance: Math.abs(ahead) };

        const moves = [approach, swingIn, between, straighten, last].filter(
          (move) => move.distance > 0.02,
        );
        if (finishState(moves.reduce(endOf, pose), layout) !== 'done') continue;
        const cost = costOf(moves) + (firstGear !== gear && first > 0 ? CHANGE_GEAR_COST : 0);
        if (cost >= least) continue;
        const tightness = tightnessOf(pose, moves, layout);
        if (tightness < 0 || cost + tightness * TIGHTNESS_COST >= least) continue;
        least = cost + tightness * TIGHTNESS_COST;
        best = moves;
      }
    }
  }
  return best;
}

function planSideways(
  id: 7 | 10 | 11,
  pose: Pose,
  wheelNow: number,
  layout: Layout,
): Move[] | null {
  const straightenings = BY_THE_KERB.flatMap((template) => {
    const moves = planSingleTurn(pose, wheelNow, layout, template);
    return moves ? [moves] : [];
  });
  straightenings.sort((a, b) => costOf(a) - costOf(b));
  return straightenings[0] ?? planSwing(pose, layout, SWINGS[id]);
}

/** Straight for the bay when the car is in the lane, or into the lane first. */
function planThroughLane(pose: Pose, wheelNow: number, layout: Layout): Move[] | null {
  const direct = planSingleTurn(pose, wheelNow, layout, TEMPLATES[8]);
  if (direct || !layout.lane) return direct;
  const intoLane = planSingleTurn(pose, wheelNow, { ...layout, ...layout.lane }, INTO_LANE);
  if (!intoLane) return null;
  const inLane = intoLane.reduce(endOf, pose);
  const intoBay = planSingleTurn(inLane, 0, layout, TEMPLATES[8]);
  if (!intoBay) return null;
  const moves = intoLane.map((move) =>
    move.wheel === 0 ? move : { ...move, until: 'until the car is straight in the lane' },
  );
  const [next, ...rest] = intoBay;
  const last = moves.at(-1);
  // Two straight stretches in the same gear are one move to her.
  if (last && next && last.wheel === 0 && next.wheel === 0 && last.gear === next.gear)
    return [...moves.slice(0, -1), { ...next, distance: last.distance + next.distance }, ...rest];
  return [...moves, ...intoBay];
}

/** A simple way to the finish from where the car stands, or null when there is none. */
export function planRoute(id: LessonId, layout: Layout, pose: Pose, wheelNow = 0): Move[] | null {
  if (id === 5) return planGapTurn(pose, layout);
  if (id === 7 || id === 10 || id === 11) return planSideways(id, pose, wheelNow, layout);
  if (id === 8 || id === 12) return planThroughLane(pose, wheelNow, layout);
  return planSingleTurn(pose, wheelNow, layout, TEMPLATES[id]);
}
