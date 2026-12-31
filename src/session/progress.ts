import { LESSONS } from '../lessons/lessons';
import type { LessonId } from '../lessons/layout';

export type View = 'top' | 'seat';
export type Stage = 'demo' | 'guided' | 'unguided';
export type LessonState = 'new' | 'started' | 'passed';

export interface LessonProgress {
  guidedDone: boolean;
  cleanRuns: number;
}

export const RUNS_TO_PASS = 2;
const LAST_BEFORE_SEAT: LessonId = 6;
const STORAGE_KEY = 'reverse-trainer-progress';
const INTRO_KEY = 'reverse-trainer-intro';
const FRESH: LessonProgress = { guidedDone: false, cleanRuns: 0 };

const keyOf = (id: LessonId, view: View) => `${view}-${id}`;

function parse(text: string | null): Record<string, LessonProgress> {
  if (!text) return {};
  try {
    const data: unknown = JSON.parse(text);
    if (typeof data !== 'object' || data === null) return {};
    return Object.fromEntries(
      Object.entries(data as Record<string, Partial<LessonProgress> | null>).flatMap(
        ([key, value]) =>
          value && Number.isInteger(value.cleanRuns) && value.cleanRuns! >= 0
            ? [
                [
                  key,
                  {
                    guidedDone: value.guidedDone === true,
                    cleanRuns: value.cleanRuns!,
                  },
                ],
              ]
            : [],
      ),
    );
  } catch {
    return {};
  }
}

export class Progress {
  /** False when the browser refuses to store anything. */
  saves = true;
  introDone = false;
  private lessons: Record<string, LessonProgress> = {};

  /** Takes a getter because reading localStorage itself throws when storage is blocked. */
  constructor(private readonly storage: () => Storage) {
    try {
      this.lessons = parse(storage().getItem(STORAGE_KEY));
      this.introDone =
        storage().getItem(INTRO_KEY) !== null || Object.keys(this.lessons).length > 0;
      this.save();
    } catch {
      this.saves = false;
    }
  }

  of(id: LessonId, view: View): LessonProgress {
    return this.lessons[keyOf(id, view)] ?? FRESH;
  }

  update(id: LessonId, view: View, change: Partial<LessonProgress>) {
    this.lessons[keyOf(id, view)] = { ...this.of(id, view), ...change };
    this.save();
  }

  stateOf(id: LessonId, view: View): LessonState {
    const { guidedDone, cleanRuns } = this.of(id, view);
    if (cleanRuns >= RUNS_TO_PASS) return 'passed';
    return guidedDone || cleanRuns > 0 ? 'started' : 'new';
  }

  firstUnfinishedStage(id: LessonId, view: View): Stage {
    const { guidedDone } = this.of(id, view);
    return guidedDone ? 'unguided' : 'guided';
  }

  /** The sides swap after each clean run, so passing covers both. */
  isMirrored(id: LessonId, view: View) {
    return this.of(id, view).cleanRuns % 2 === 1;
  }

  get seatUnlocked() {
    return LESSONS.filter(({ id }) => id <= LAST_BEFORE_SEAT).every(
      (lesson) => this.stateOf(lesson.id, 'top') === 'passed',
    );
  }

  finishIntro() {
    this.introDone = true;
    try {
      this.storage().setItem(INTRO_KEY, 'done');
    } catch {
      this.saves = false;
    }
  }

  private save() {
    try {
      this.storage().setItem(STORAGE_KEY, JSON.stringify(this.lessons));
    } catch {
      this.saves = false;
    }
  }
}
