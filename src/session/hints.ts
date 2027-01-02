import { hintFor, type HintLevel } from '../lessons/hint';
import type { LessonId } from '../lessons/layout';
import type { Drive } from './drive';

const CRASHES_BEFORE_OFFERING = 2;

/** Says a little more each time she asks, and points at the button when she keeps touching things. */
export class Hints {
  text = '';
  private level: HintLevel | 0 = 0;
  private isWaiting = false;
  private wasMoving = false;
  private crashes = 0;
  private lastMistake: Drive['mistake'] = null;

  /** Only Practice goes as far as telling her the move. */
  constructor(
    private readonly id: LessonId,
    private readonly lastLevel: HintLevel,
    private readonly hasLines: boolean,
  ) {}

  get hasMore() {
    return this.level < this.lastLevel;
  }

  get isOffered() {
    return this.crashes >= CRASHES_BEFORE_OFFERING;
  }

  /** The hint appears once the car stands still, so it fits where the car is. */
  ask() {
    this.isWaiting = true;
    this.crashes = 0;
  }

  clear() {
    this.forget();
    this.isWaiting = false;
    this.wasMoving = false;
  }

  private forget() {
    this.text = '';
    this.level = 0;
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
    if (hasStopped) this.forget();
    if (this.isWaiting && car.speed === 0) {
      if (this.hasMore) this.level = (this.level + 1) as HintLevel;
      this.text = hintFor(this.id, layout, car, this.level as HintLevel, this.hasLines);
      this.isWaiting = false;
    }
  }
}
