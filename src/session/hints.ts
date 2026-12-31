import { hintFor } from '../lessons/hint';
import type { LessonId } from '../lessons/layout';
import type { Drive } from './drive';

const CRASHES_BEFORE_OFFERING = 2;

/** Gives one hint when she asks, and points at the button when she keeps touching things. */
export class Hints {
  text = '';
  private isWaiting = false;
  private wasMoving = false;
  private crashes = 0;
  private lastMistake: Drive['mistake'] = null;

  constructor(private readonly id: LessonId) {}

  get isOffered() {
    return this.crashes >= CRASHES_BEFORE_OFFERING;
  }

  /** The hint appears once the car stands still, so it fits where the car is. */
  ask() {
    this.isWaiting = true;
    this.crashes = 0;
  }

  clear() {
    this.text = '';
    this.isWaiting = false;
    this.wasMoving = false;
  }

  update({ car, layout, mistake, complete }: Drive) {
    if (mistake && mistake !== this.lastMistake) this.crashes++;
    this.lastMistake = mistake;
    if (complete) this.crashes = 0;
    if (mistake || complete) {
      this.clear();
      return;
    }
    const hasStopped = this.wasMoving && car.speed === 0;
    this.wasMoving = car.speed > 0;
    if (hasStopped) this.text = '';
    if (this.isWaiting && car.speed === 0) {
      this.text = hintFor(this.id, layout, car);
      this.isWaiting = false;
    }
  }
}
