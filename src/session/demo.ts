import { STEP_SECONDS } from '../sim/car';
import { Autopilot } from '../lessons/autopilot';
import type { Move } from '../lessons/route';
import type { Drive } from './drive';

const LONGEST_DEMO_SECONDS = 17;
const GIVE_UP_SECONDS = 120;

export function stepAutopilot(drive: Drive, pilot: Autopilot) {
  const controls = pilot.next(drive.car);
  drive.setGear(controls.gear);
  drive.setWheel(controls.wheel);
  drive.step(controls);
}

/** Drives until the moves run out, the try ends or something is touched. Returns the seconds taken. */
export function driveMoves(drive: Drive, moves: readonly Move[]): number {
  const pilot = new Autopilot(moves);
  let seconds = 0;
  while (!pilot.finished && !drive.complete && !drive.mistake && seconds < GIVE_UP_SECONDS) {
    stepAutopilot(drive, pilot);
    seconds += STEP_SECONDS;
  }
  return seconds;
}

export const demoPlaybackRate = (seconds: number) => Math.max(1, seconds / LONGEST_DEMO_SECONDS);
