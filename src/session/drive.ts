import {
  STEP_SECONDS,
  clamp,
  directionOf,
  nextSpeed,
  travel,
  type CarState,
  type Gear,
  type Pedals,
} from '../sim/car';
import { isBlocked, touchPoints } from '../sim/collision';
import { explain, type Mistake } from '../sim/mistake';
import { finishState } from '../lessons/finish';
import type { Layout } from '../lessons/layout';

const REWIND_STEPS = Math.round(3 / STEP_SECONDS);

type Snapshot = Omit<CarState, 'speed'>;

/** One try: the car, what it touched and where it has been. */
export class Drive {
  car: CarState;
  mistake: Mistake | null = null;
  touched = false;
  complete = false;
  private hasMoved = false;
  private canGoFurtherBack = false;
  private history: Snapshot[] = [];

  /** With forgiving walls the car just stops at them and can drive away again. */
  constructor(
    readonly layout: Layout,
    private readonly forgiving = false,
  ) {
    this.car = {
      pose: layout.start,
      wheel: 0,
      gear: layout.startGear,
      speed: 0,
    };
  }

  get canRewind() {
    return (this.mistake !== null || this.canGoFurtherBack) && this.history.length > 0;
  }

  setWheel(wheel: number) {
    if (this.mistake || this.complete) return;
    this.car = { ...this.car, wheel: clamp(wheel, -1, 1) };
  }

  /** Returns false when the car is still moving, because D/R only changes at a standstill. */
  setGear(gear: Gear): boolean {
    if (this.car.speed > 0) return false;
    if (!this.mistake && !this.complete) this.car = { ...this.car, gear };
    return true;
  }

  /** Forward is 1, back is -1 and 0 stops. Going the other way brakes first, then changes gear. */
  go(direction: number) {
    const gear = direction > 0 ? 'D' : 'R';
    const go = direction !== 0 && (this.car.gear === gear || this.setGear(gear));
    this.step({ gas: go, brake: !go });
  }

  halt() {
    this.car = { ...this.car, speed: 0 };
    this.checkFinish();
  }

  step(pedals: Pedals) {
    if (this.mistake || this.complete) return;
    const speed = nextSpeed(this.car.speed, pedals, STEP_SECONDS);
    if (speed === 0) {
      this.halt();
      return;
    }
    const { pose, wheel, gear } = this.car;
    const nextPose = travel(pose, wheel, directionOf(gear) * speed * STEP_SECONDS);
    if (isBlocked(nextPose, this.layout.obstacles)) {
      this.car = { ...this.car, speed: 0 };
      if (!this.forgiving) {
        this.mistake = explain(touchPoints(nextPose, this.layout.obstacles), wheel, gear);
        this.touched = true;
      }
      return;
    }
    if (!this.forgiving) this.history.push({ pose, wheel, gear });
    this.hasMoved = true;
    this.canGoFurtherBack = false;
    this.car = { pose: nextPose, wheel, gear, speed };
  }

  rewind() {
    if (!this.canRewind) return;
    const index = Math.max(0, this.history.length - REWIND_STEPS);
    const snapshot = this.history[index]!;
    this.history.length = index;
    this.car = { ...snapshot, speed: 0 };
    this.mistake = null;
    this.canGoFurtherBack = true;
  }

  private checkFinish() {
    if (this.forgiving || !this.hasMoved) return;
    this.complete = finishState(this.car.pose, this.layout) === 'done';
  }
}
