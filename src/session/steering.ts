import { clamp } from '../sim/car';

const TURNS_PER_SECOND = 0.75;
const REST_SECONDS = 0.3;

/**
 * Turns the wheel while a key is held. It pauses at straight on the way past, so stopping there
 * does not need quick reactions.
 */
export class KeySteering {
  private resting = 0;

  /** Side is 1 for left, -1 for right and 0 for no key. */
  next(wheel: number, side: number, seconds: number): number {
    if (side === 0) {
      this.resting = 0;
      return wheel;
    }
    if (this.resting > 0) {
      this.resting -= seconds;
      return wheel;
    }
    const turned = clamp(wheel + side * TURNS_PER_SECOND * seconds, -1, 1);
    if (wheel * side < -1e-6 && turned * side >= -1e-6) {
      this.resting = REST_SECONDS;
      return 0;
    }
    return turned;
  }
}
