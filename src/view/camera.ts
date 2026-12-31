import type { Point } from '../sim/car';

export interface Camera extends Point {
  /** The way the car's nose points. It is always up the screen. */
  heading: number;
  scale: number;
}

/** How far to turn the world, counter-clockwise, so that the heading points up. */
export const worldTurn = (heading: number) => Math.PI / 2 - heading;

/** Pixels right of and below the middle of the picture. */
export function toScreen({ x, y, heading, scale }: Camera, point: Point): Point {
  const turn = worldTurn(heading);
  const dx = point.x - x;
  const dy = point.y - y;
  return {
    x: scale * (dx * Math.cos(turn) - dy * Math.sin(turn)),
    y: -scale * (dx * Math.sin(turn) + dy * Math.cos(turn)),
  };
}

/** Size of the upright box that holds a rectangle once the world is turned. */
export function turnedSize(size: { width: number; height: number }, heading: number) {
  const cos = Math.abs(Math.cos(worldTurn(heading)));
  const sin = Math.abs(Math.sin(worldTurn(heading)));
  return {
    width: size.width * cos + size.height * sin,
    height: size.width * sin + size.height * cos,
  };
}
