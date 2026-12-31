import { STEP_SECONDS } from '../sim/car';

const LONGEST_FRAME_SECONDS = 0.25;

/** Turns uneven frames into equal steps, so the car drives the same on slow and fast devices. */
export class Clock {
  private leftover = 0;

  steps(frameSeconds: number, rate = 1): number {
    this.leftover += Math.min(LONGEST_FRAME_SECONDS, frameSeconds) * rate;
    const steps = Math.floor(this.leftover / STEP_SECONDS);
    this.leftover -= steps * STEP_SECONDS;
    return steps;
  }
}
