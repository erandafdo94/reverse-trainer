import {
  BRAKING,
  MAX_SPEED,
  STEP_SECONDS,
  type CarState,
  type Gear,
  type Pedals,
} from '../sim/car';
import type { Move } from './route';

export interface Controls extends Pedals {
  wheel: number;
  gear: Gear;
}

const WHEEL_TURNS_PER_SECOND = 1;

/** Drives a list of moves with the same wheel, pedals and D/R switch the player has. */
export class Autopilot {
  private index = 0;
  private driven = 0;

  constructor(private readonly moves: readonly Move[]) {}

  get finished() {
    return this.index >= this.moves.length;
  }

  next(car: CarState): Controls {
    this.driven += car.speed * STEP_SECONDS;
    const move = this.moves[this.index];
    if (!move) return { gas: false, brake: true, wheel: car.wheel, gear: car.gear };

    const left = move.distance - this.driven;
    const stoppingDistance = car.speed ** 2 / (2 * BRAKING) + MAX_SPEED * STEP_SECONDS;
    if (left <= stoppingDistance) {
      if (car.speed === 0) {
        this.index++;
        this.driven = 0;
      }
      return { gas: false, brake: true, wheel: car.wheel, gear: car.gear };
    }

    const wheelLeft = move.wheel - car.wheel;
    if (car.speed === 0 && Math.abs(wheelLeft) > 1e-6) {
      const most = WHEEL_TURNS_PER_SECOND * STEP_SECONDS;
      const wheel = car.wheel + Math.sign(wheelLeft) * Math.min(most, Math.abs(wheelLeft));
      return { gas: false, brake: true, wheel, gear: move.gear };
    }
    return { gas: true, brake: false, wheel: move.wheel, gear: move.gear };
  }
}
