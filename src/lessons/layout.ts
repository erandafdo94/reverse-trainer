import { travel, type Gear, type Pose } from '../sim/car';
import type { Obstacle, Rect } from '../sim/collision';

export type LessonId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

interface Facing {
  heading: number;
  tolerance: number;
}

export interface Layout {
  obstacles: Obstacle[];
  start: Pose;
  startGear: Gear;
  /** Where the whole car must stop. Null means anywhere, as long as it faces the right way. */
  finish: Rect | null;
  facing: Facing;
  /** Where to be before going for the finish, when it can't be reached from the start. */
  lane?: { finish: Rect; facing: Facing };
  /** The part of the world the camera always shows. */
  view: Rect;
  paint: Rect[];
}

const degrees = (value: number) => (value * Math.PI) / 180;
const LOOSE = degrees(45);
const THICK = 0.4;

/** Between the tight size and the roomy one. Room goes from 0 to 1. */
const mix = (tight: number, roomy: number, room: number) => tight + (roomy - tight) * room;

const wall = (x: number, y: number, width: number, height: number): Obstacle => ({
  kind: 'wall',
  x,
  y,
  width,
  height,
});

const cone = (x: number, y: number): Obstacle => ({
  kind: 'cone',
  x: x - 0.15,
  y: y - 0.15,
  width: 0.3,
  height: 0.3,
});

function turningForward(room: number): Layout {
  const lane = mix(4, 4.5, room);
  const right = 8 + lane;
  const top = lane + 9;
  return {
    obstacles: [
      wall(-THICK, -THICK, right + 2 * THICK, THICK),
      wall(right, 0, THICK, top + THICK),
      wall(-THICK, 0, THICK, lane),
      wall(-THICK, lane, 8 + THICK, top - lane + THICK),
      wall(8, top, lane, THICK),
    ],
    start: { x: 1.2, y: lane / 2, heading: 0 },
    startGear: 'D',
    finish: { x: 8, y: lane + 3, width: lane, height: 5.5 },
    facing: { heading: Math.PI / 2, tolerance: LOOSE },
    view: { x: -THICK, y: -THICK, width: right + 2 * THICK, height: top + 2 * THICK },
    paint: [],
  };
}

function reversingStraight(room: number): Layout {
  const half = mix(2.6, 3, room) / 2;
  return {
    obstacles: [
      wall(-15, half, 22, THICK),
      wall(-15, -half - THICK, 22, THICK),
      wall(-15, -half, THICK, 2 * half),
      wall(6.6, -half, THICK, 2 * half),
    ],
    start: { x: 0, y: 0, heading: degrees(3) },
    startGear: 'R',
    finish: { x: -14.4, y: -half, width: 5.6, height: 2 * half },
    facing: { heading: 0, tolerance: LOOSE },
    view: { x: -15, y: -2.5, width: 22, height: 5 },
    paint: [],
  };
}

function reversingWithTurn(room: number): Layout {
  const lane = mix(4, 4.5, room);
  const front = 10.5;
  const top = lane + 9;
  return {
    obstacles: [
      wall(-lane - THICK, -THICK, front + lane + 2 * THICK, THICK),
      wall(-lane - THICK, 0, THICK, top + THICK),
      wall(front, 0, THICK, lane),
      wall(0, lane, front + THICK, top - lane + THICK),
      wall(-lane, top, lane, THICK),
    ],
    start: { x: 4, y: lane / 2 + 0.4, heading: 0 },
    startGear: 'R',
    finish: { x: -lane, y: lane + 3, width: lane, height: 5.5 },
    facing: { heading: -Math.PI / 2, tolerance: LOOSE },
    view: {
      x: -lane - THICK,
      y: -THICK,
      width: front + lane + 2 * THICK,
      height: top + 2 * THICK,
    },
    paint: [],
  };
}

function frontSwing(): Layout {
  const left = -11;
  const right = 6.7;
  const bottom = -3.2;
  const top = 9;
  return {
    obstacles: [
      wall(left - THICK, bottom - THICK, right - left + 2 * THICK, THICK),
      wall(left - THICK, top, right - left + 2 * THICK, THICK),
      wall(left - THICK, bottom, THICK, top - bottom),
      wall(right, bottom, THICK, top - bottom),
      wall(-0.7, -1.65, right + 0.7, 0.3),
      cone(-9.5, 3.4),
      cone(-5.7, 3.4),
    ],
    start: { x: 0, y: 0, heading: 0 },
    startGear: 'R',
    finish: { x: -9.5, y: 3.4, width: 3.8, height: 5.4 },
    facing: { heading: -Math.PI / 2, tolerance: LOOSE },
    view: {
      x: left - THICK,
      y: bottom - THICK,
      width: right - left + 2 * THICK,
      height: top - bottom + 2 * THICK,
    },
    paint: [],
  };
}

function smallGapTurn(room: number): Layout {
  const road = mix(7, 8, room);
  return {
    obstacles: [
      wall(-14, road, 31, THICK),
      wall(-14, -THICK, 31, THICK),
      wall(-14, 0, THICK, road),
      wall(16.6, 0, THICK, road),
    ],
    start: { x: 0, y: road - 1.25, heading: 0 },
    startGear: 'D',
    finish: null,
    facing: { heading: Math.PI, tolerance: degrees(10) },
    view: { x: -6, y: -THICK, width: 16, height: road + 2 * THICK },
    paint: [],
  };
}

/** The same bay, entered forward from the far side of the lane. */
function noseFirst(room: number): Layout {
  const layout = reverseIntoBay(room);
  return {
    ...layout,
    start: { x: -9, y: 1.5, heading: 0 },
    facing: { ...layout.facing, heading: Math.PI / 2 },
    view: { ...layout.view, x: -11, width: 20 },
  };
}

function reverseIntoBay(room: number): Layout {
  const bay = mix(2.6, 3, room);
  const lane = mix(6, 7, room);
  const depth = 5;
  const rowEnd = 1.5 * bay;
  const parked = (centre: number): Obstacle => ({
    kind: 'car',
    x: centre - 0.85,
    y: lane + 0.5,
    width: 1.7,
    height: 4,
  });
  const line = (x: number): Rect => ({ x: x - 0.05, y: lane, width: 0.1, height: depth });
  return {
    obstacles: [
      wall(-16, -THICK, 32, THICK),
      wall(-16, 0, THICK, lane),
      wall(15.6, 0, THICK, lane),
      wall(-16, lane, 16 - rowEnd, depth + THICK),
      wall(rowEnd, lane, 16 - rowEnd, depth + THICK),
      wall(-rowEnd, lane + depth, 2 * rowEnd, THICK),
      parked(-bay),
      parked(bay),
    ],
    start: { x: -bay / 2 - 3.6, y: lane / 2 - 0.4, heading: 0 },
    startGear: 'D',
    finish: { x: -bay / 2, y: lane, width: bay, height: depth },
    facing: { heading: -Math.PI / 2, tolerance: degrees(5) },
    view: { x: -8, y: -THICK, width: 17, height: lane + depth + 2 * THICK },
    paint: [line(-rowEnd), line(-bay / 2), line(bay / 2), line(rowEnd)],
  };
}

function parallelParking(room: number): Layout {
  const gap = mix(6.2, 7, room);
  const strip = mix(2.2, 2.4, room);
  const road = mix(6, 6.5, room);
  const slot = 5.4;
  const kerb = road + strip;
  const parked = (x: number): Obstacle => ({
    kind: 'car',
    x,
    y: road + (strip - 1.7) / 2,
    width: 4,
    height: 1.7,
  });
  const line = (x: number): Rect => ({ x: x - 0.05, y: road, width: 0.1, height: strip });
  return {
    obstacles: [
      wall(-18, -THICK, 38, THICK),
      wall(-18, kerb, 38, THICK),
      wall(-18, 0, THICK, kerb),
      wall(19.6, 0, THICK, kerb),
      ...[0, 1, 2].map((place) => parked(-4 - place * slot)),
      ...[0, 1].map((place) => parked(gap + place * slot)),
    ],
    start: { x: -2.5, y: road - 1.55, heading: 0 },
    startGear: 'D',
    finish: { x: 0, y: road, width: gap, height: strip },
    facing: { heading: 0, tolerance: degrees(6) },
    view: { x: -9, y: -THICK, width: 24, height: kerb + 2 * THICK },
    paint: [line(0), line(gap)],
  };
}

/** Already parked by the kerb, with the way out ahead on the road. */
function leavingTightSpace(room: number): Layout {
  const gap = mix(6, 6.8, room);
  const strip = mix(2.2, 2.4, room);
  const road = mix(6, 6.5, room);
  const layout = parallelParking(room);
  const cars = layout.obstacles.filter(({ kind }) => kind === 'car');
  const ahead = cars.filter(({ x }) => x > 0);
  const nearest = Math.min(...ahead.map(({ x }) => x));
  return {
    ...layout,
    obstacles: layout.obstacles.map((obstacle) =>
      ahead.includes(obstacle) ? { ...obstacle, x: obstacle.x - nearest + gap } : obstacle,
    ),
    start: { x: gap / 2 - 1.3, y: road + strip / 2, heading: 0 },
    finish: { x: gap + 3, y: road - 3.4, width: 7, height: 3 },
    facing: { heading: 0, tolerance: degrees(10) },
    paint: [0, gap].map((x) => ({ x: x - 0.05, y: road, width: 0.1, height: strip })),
  };
}

/** Two lanes side by side, joined by an open middle. The car backs from one into the other. */
function reversingSBend(room: number): Layout {
  const lane = mix(3.6, 3.8, room);
  const middle = mix(9.2, 9.6, room);
  const shift = 3.6;
  const right = 9;
  const left = -middle - 9;
  const top = shift + lane;
  return {
    obstacles: [
      wall(-middle, -THICK, middle + right + THICK, THICK),
      wall(right, 0, THICK, lane),
      wall(0, lane, right + THICK, top - lane + THICK),
      wall(left - THICK, top, right - left - 9 + THICK, THICK),
      wall(left - THICK, shift, THICK, lane),
      wall(left - THICK, -THICK, 9 + THICK, shift + THICK),
    ],
    start: { x: 3.5, y: lane / 2, heading: 0 },
    startGear: 'R',
    finish: { x: left, y: shift, width: 5.8, height: lane },
    facing: { heading: 0, tolerance: LOOSE },
    view: {
      x: left - THICK,
      y: -THICK,
      width: right - left + 2 * THICK,
      height: top + 2 * THICK,
    },
    paint: [],
  };
}

interface CarParkSize {
  bay: number;
  lane: number;
  pillars: boolean;
}

/** A way in along the bottom, then a lane going up between two rows of bays. */
function carPark({ bay, lane, pillars }: CarParkSize): Layout {
  const entrance = 6.5;
  const depth = 5;
  const bays = 6;
  const freeBay = 2;
  const otherEmptyBay = 4;
  const top = entrance + bays * bay + 1.5;
  const left = -14;
  const right = lane + depth;
  const places = Array.from({ length: bays }, (_, place) => place);
  const parked = (x: number, place: number): Obstacle => ({
    kind: 'car',
    x: x + 0.5,
    y: entrance + (place + 0.5) * bay - 0.85,
    width: 4,
    height: 1.7,
  });
  const pillar = (x: number, line: number) => wall(x, entrance + line * bay - 0.15, 0.3, 0.3);
  const lines = (x: number): Rect[] =>
    [...places, bays].map((place) => ({
      x,
      y: entrance + place * bay - 0.05,
      width: depth,
      height: 0.1,
    }));
  return {
    obstacles: [
      wall(left - THICK, -THICK, right - left + 2 * THICK, THICK),
      wall(left - THICK, 0, THICK, entrance),
      wall(left - THICK, entrance, -depth - left + THICK, THICK),
      wall(-depth - THICK, entrance + THICK, THICK, top - entrance),
      wall(right, 0, THICK, top + THICK),
      wall(-depth, top, right + depth, THICK),
      ...places.filter((place) => place !== freeBay).map((place) => parked(-depth, place)),
      ...places.filter((place) => place !== otherEmptyBay).map((place) => parked(lane, place)),
      ...(pillars
        ? [0, 2, 3, 5].flatMap((line) => [pillar(-0.9, line), pillar(lane + 0.6, line)])
        : []),
    ],
    start: { x: -8, y: entrance / 2, heading: 0 },
    startGear: 'D',
    finish: { x: -depth, y: entrance + freeBay * bay, width: depth, height: bay },
    facing: { heading: 0, tolerance: degrees(5) },
    lane: {
      finish: { x: 0, y: entrance, width: lane, height: 7 },
      facing: { heading: Math.PI / 2, tolerance: degrees(10) },
    },
    view: { x: left, y: -THICK, width: right - left, height: top + 2 * THICK },
    paint: [...lines(-depth), ...lines(lane)],
  };
}

const busyCarPark = (room: number) =>
  carPark({ bay: mix(2.6, 3, room), lane: mix(6, 7, room), pillars: false });

const tightCarPark = (room: number) =>
  carPark({ bay: mix(2.5, 2.7, room), lane: mix(5.6, 6, room), pillars: true });

/** An open space where one amount of wheel, held still, leads from the start to the green box. */
export function oneTurn(wheel: number, distance: number): Layout {
  const parked: Pose = { x: 0, y: 0, heading: 0 };
  return {
    obstacles: [
      wall(-4, -8, 16, THICK),
      wall(-4, 8, 16, THICK),
      wall(-4 - THICK, -8, THICK, 16 + THICK),
      wall(12, -8, THICK, 16 + THICK),
    ],
    start: travel(parked, wheel, distance),
    startGear: 'R',
    finish: { x: -1.45, y: -1.5, width: 5.5, height: 3 },
    facing: { heading: 0, tolerance: degrees(8) },
    view: { x: -4, y: -8, width: 16, height: 16 + THICK },
    paint: [],
  };
}

const flipRect = <T extends Rect>(rect: T): T => ({ ...rect, y: -rect.y - rect.height });

export function mirror(layout: Layout): Layout {
  return {
    ...layout,
    obstacles: layout.obstacles.map(flipRect),
    start: { x: layout.start.x, y: -layout.start.y, heading: -layout.start.heading },
    finish: layout.finish && flipRect(layout.finish),
    facing: { ...layout.facing, heading: -layout.facing.heading },
    ...(layout.lane && {
      lane: {
        finish: flipRect(layout.lane.finish),
        facing: { ...layout.lane.facing, heading: -layout.lane.facing.heading },
      },
    }),
    view: flipRect(layout.view),
    paint: layout.paint.map(flipRect),
  };
}

const BUILDERS: Record<LessonId, (room: number) => Layout> = {
  1: turningForward,
  2: reversingStraight,
  3: reversingWithTurn,
  4: frontSwing,
  5: smallGapTurn,
  6: reverseIntoBay,
  7: parallelParking,
  8: busyCarPark,
  9: noseFirst,
  10: leavingTightSpace,
  11: reversingSBend,
  12: tightCarPark,
  13: () => oneTurn(0.5, 6),
};

/** Practice has all the room there is, "On my own" the least. */
export function buildLayout(id: LessonId, guided: boolean, mirrored = false): Layout {
  return buildWithRoom(id, guided ? 1 : 0, mirrored);
}

export function buildWithRoom(id: LessonId, room: number, mirrored: boolean): Layout {
  const layout = BUILDERS[id](room);
  return mirrored ? mirror(layout) : layout;
}

export const YARD: Layout = {
  obstacles: [
    wall(-13, -7.4, 26, THICK),
    wall(-13, 7, 26, THICK),
    wall(-13, -7, THICK, 14),
    wall(12.6, -7, THICK, 14),
  ],
  start: { x: -2, y: 0, heading: 0 },
  startGear: 'D',
  finish: null,
  facing: { heading: 0, tolerance: 0 },
  view: { x: -13, y: -7.4, width: 26, height: 14.8 },
  paint: [],
};
