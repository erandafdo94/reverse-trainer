import { angleBetween, type CarState } from '../sim/car';

export type IntroStep = 'forward' | 'turn' | 'curve' | 'back' | 'straighten' | 'done';

const ORDER: IntroStep[] = ['forward', 'turn', 'curve', 'back', 'straighten', 'done'];
const CURVED = 0.6;
const CURVED_BACK = 0.45;

/** Teaches the controls one at a time. Each step ends when she has done it. */
export class Intro {
  step: IntroStep = 'forward';
  private from: CarState | null = null;

  update(car: CarState) {
    this.from ??= car;
    if (!this.isStepDone(car, this.from)) return;
    this.step = ORDER[ORDER.indexOf(this.step) + 1]!;
    this.from = car;
  }

  private isStepDone(car: CarState, from: CarState): boolean {
    const turned = Math.abs(angleBetween(car.pose.heading, from.pose.heading));
    switch (this.step) {
      case 'forward':
        return Math.hypot(car.pose.x - from.pose.x, car.pose.y - from.pose.y) > 1.5;
      case 'turn':
        return Math.abs(car.wheel) > 0.6;
      case 'curve':
        return turned > CURVED;
      case 'back':
        if (car.gear === 'D') this.from = car;
        return car.gear === 'R' && turned > CURVED_BACK;
      case 'straighten':
        return Math.abs(car.wheel) < 0.05;
      case 'done':
        return false;
    }
  }
}
