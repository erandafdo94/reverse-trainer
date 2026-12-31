import { angleBetween, toWorld, type Point, type Pose } from '../sim/car';

export type MirrorName = 'left' | 'centre' | 'right';

const degrees = (value: number) => (value * Math.PI) / 180;

/** Where each mirror sits on the car and the way it looks. Turn is measured from straight back. */
export const MIRRORS: Record<
  MirrorName,
  { ahead: number; left: number; height: number; turn: number; tilt: number; width: number }
> = {
  left: {
    ahead: 1.95,
    left: 1,
    height: 1.02,
    turn: degrees(-13),
    tilt: degrees(-12),
    width: degrees(38),
  },
  centre: { ahead: 1.6, left: 0, height: 1.3, turn: 0, tilt: degrees(-5), width: degrees(48) },
  right: {
    ahead: 1.95,
    left: -1,
    height: 1.02,
    turn: degrees(13),
    tilt: degrees(-12),
    width: degrees(38),
  },
};

export function mirrorSees(name: MirrorName, pose: Pose, point: Point): boolean {
  const mirror = MIRRORS[name];
  const from = toWorld(pose, mirror.ahead, mirror.left);
  const direction = Math.atan2(point.y - from.y, point.x - from.x);
  const looking = pose.heading + Math.PI + mirror.turn;
  return Math.abs(angleBetween(direction, looking)) <= mirror.width / 2;
}
