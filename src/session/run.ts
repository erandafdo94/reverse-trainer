import { buildLayout, type LessonId } from '../lessons/layout';
import { Drive } from './drive';
import type { Progress, Stage, View } from './progress';

/** One try at a lesson stage, recorded in the saved progress when it ends. */
export class Run {
  readonly drive: Drive;
  peeking = false;
  private recorded = false;

  constructor(
    readonly id: LessonId,
    readonly view: View,
    readonly stage: Stage,
    private readonly progress: Progress,
  ) {
    const mirrored = stage === 'unguided' && progress.isMirrored(id, view);
    this.drive = new Drive(buildLayout(id, stage !== 'unguided', mirrored));
  }

  /** Peeking stops the car first and keeps it still. */
  go(direction: number) {
    this.drive.go(this.peeking ? 0 : direction);
    this.record();
  }

  get seenFromAbove() {
    return (
      this.view === 'top' ||
      this.drive.mistake !== null ||
      (this.peeking && this.drive.car.speed === 0)
    );
  }

  get clean() {
    return this.drive.complete && !this.drive.touched;
  }

  /** Call when the try may have ended. Counts it once. */
  record() {
    if (this.recorded || !this.drive.complete) return;
    this.recorded = true;
    if (this.stage === 'guided') this.progress.update(this.id, this.view, { guidedDone: true });
    if (this.stage === 'unguided' && this.clean) {
      const { cleanRuns } = this.progress.of(this.id, this.view);
      this.progress.update(this.id, this.view, { cleanRuns: cleanRuns + 1 });
    }
  }
}
