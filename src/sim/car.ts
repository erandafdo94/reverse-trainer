/** World units are metres. x points right, y points up, headings are counter-clockwise radians. */
export interface Point {
  x: number;
  y: number;
}

/** Position of the middle of the rear axle, and the way the nose points. */
export interface Pose extends Point {
  heading: number;
}

export type Gear = 'D' | 'R';

export interface CarState {
  pose: Pose;
  /** -1 is one full turn right, 1 is one full turn left. */
  wheel: number;
  gear: Gear;
  /** Metres per second along the current gear, never negative. */
  speed: number;
}

export interface Pedals {
  gas: boolean;
  brake: boolean;
}

export const CAR = {
  wheelbase: 2.5,
  frontOverhang: 0.8,
  rearOverhang: 0.7,
  halfWidth: 0.85,
  halfTrack: 0.75,
  maxSteer: (35 * Math.PI) / 180,
} as const;

export const NOSE = CAR.wheelbase + CAR.frontOverhang;
export const TAIL = -CAR.rearOverhang;

export const MAX_SPEED = 5 / 3.6;
export const BRAKING = 4;
const ACCELERATION = 1.2;
const COASTING = 1.2;

export const STEP_SECONDS = 1 / 120;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const steerAngle = (wheel: number) => wheel * CAR.maxSteer;

export const curvature = (wheel: number) => Math.tan(steerAngle(wheel)) / CAR.wheelbase;

export const directionOf = (gear: Gear) => (gear === 'D' ? 1 : -1);

/** Signed difference a - b, in (-PI, PI]. */
export function angleBetween(a: number, b: number): number {
  const diff = (a - b) % (2 * Math.PI);
  if (diff > Math.PI) return diff - 2 * Math.PI;
  if (diff <= -Math.PI) return diff + 2 * Math.PI;
  return diff;
}

/** Moves along the exact arc, so the path does not depend on the step size. */
export function travel(pose: Pose, wheel: number, distance: number): Pose {
  const bend = curvature(wheel);
  if (Math.abs(bend) < 1e-9) {
    return {
      x: pose.x + distance * Math.cos(pose.heading),
      y: pose.y + distance * Math.sin(pose.heading),
      heading: pose.heading,
    };
  }
  const heading = pose.heading + distance * bend;
  return {
    x: pose.x + (Math.sin(heading) - Math.sin(pose.heading)) / bend,
    y: pose.y - (Math.cos(heading) - Math.cos(pose.heading)) / bend,
    heading,
  };
}

export function nextSpeed(speed: number, pedals: Pedals, seconds: number): number {
  if (pedals.brake) return Math.max(0, speed - BRAKING * seconds);
  if (pedals.gas) return Math.min(MAX_SPEED, speed + ACCELERATION * seconds);
  return Math.max(0, speed - COASTING * seconds);
}

/** Converts a point given as metres ahead of the rear axle and metres to the left of it. */
export function toWorld(pose: Pose, ahead: number, left: number): Point {
  const cos = Math.cos(pose.heading);
  const sin = Math.sin(pose.heading);
  return { x: pose.x + ahead * cos - left * sin, y: pose.y + ahead * sin + left * cos };
}

export function toCar(pose: Pose, point: Point): { ahead: number; left: number } {
  const cos = Math.cos(pose.heading);
  const sin = Math.sin(pose.heading);
  const dx = point.x - pose.x;
  const dy = point.y - pose.y;
  return { ahead: dx * cos + dy * sin, left: -dx * sin + dy * cos };
}

export function carCorners(pose: Pose, margin = 0): Point[] {
  const side = CAR.halfWidth + margin;
  return [
    toWorld(pose, NOSE + margin, side),
    toWorld(pose, NOSE + margin, -side),
    toWorld(pose, TAIL - margin, -side),
    toWorld(pose, TAIL - margin, side),
  ];
}
