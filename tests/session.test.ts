import { describe, expect, it } from 'vitest';
import { YARD, buildLayout } from '../src/lessons/layout';
import { LESSONS } from '../src/lessons/lessons';
import { Clock } from '../src/session/clock';
import { driveMoves } from '../src/session/demo';
import { Intro } from '../src/session/intro';
import { KeySteering } from '../src/session/steering';
import { lookAhead } from '../src/sim/lookahead';
import { Drive } from '../src/session/drive';
import { Progress } from '../src/session/progress';
import { Run } from '../src/session/run';
import { driveRoute, memoryStorage } from './helpers';

const GAS = { gas: true, brake: false };
const COAST = { gas: false, brake: false };
const BRAKE = { gas: false, brake: true };

const steady = () => 0.5;

const newProgress = (storage = memoryStorage()) => new Progress(() => storage);

function hold(drive: Drive, pedals: typeof GAS, seconds: number) {
  for (let i = 0; i < seconds * 120; i++) drive.step(pedals);
}

function crashStraight() {
  const drive = new Drive(buildLayout(1, false));
  hold(drive, GAS, 12);
  return drive;
}

function finish(run: Run) {
  driveRoute(run.id, run.drive);
  run.record();
  return run;
}

describe('controls', () => {
  it('turns the wheel at a standstill without moving the car', () => {
    const drive = new Drive(YARD, true);
    drive.setWheel(0.5);
    hold(drive, COAST, 1);
    expect(drive.car.wheel).toBe(0.5);
    expect(drive.car.pose).toEqual(YARD.start);
  });

  it('stops the wheel at one full turn', () => {
    const drive = new Drive(YARD, true);
    drive.setWheel(1.4);
    expect(drive.car.wheel).toBe(1);
  });

  it('refuses to change D/R while moving', () => {
    const drive = new Drive(YARD, true);
    hold(drive, GAS, 1);
    expect(drive.setGear('R')).toBe(false);
    expect(drive.car.gear).toBe('D');
    hold(drive, BRAKE, 1);
    expect(drive.setGear('R')).toBe(true);
    expect(drive.car.gear).toBe('R');
  });

  it('stops at the edge of the yard and can drive away again', () => {
    const drive = new Drive(YARD, true);
    hold(drive, GAS, 20);
    const edge = drive.car.pose.x;
    expect(drive.mistake).toBeNull();
    drive.setGear('R');
    hold(drive, GAS, 2);
    expect(drive.car.pose.x).toBeLessThan(edge - 1);
  });
});

describe('frame rate', () => {
  it('gives the same number of steps on slow and fast devices', () => {
    const count = (framesPerSecond: number) => {
      const clock = new Clock();
      let steps = 0;
      for (let i = 0; i < framesPerSecond * 10; i++) steps += clock.steps(1 / framesPerSecond);
      return steps;
    };
    expect(Math.abs(count(15) - count(60))).toBeLessThanOrEqual(1);
  });
});

describe('touching something', () => {
  it('stops the car and ignores the gas', () => {
    const drive = crashStraight();
    const { pose } = drive.car;
    expect(drive.mistake).not.toBeNull();
    hold(drive, GAS, 2);
    expect(drive.car.pose).toEqual(pose);
    expect(drive.car.speed).toBe(0);
  });
});

describe('rewinding', () => {
  it('is not offered before a touch', () => {
    const drive = new Drive(buildLayout(1, false));
    hold(drive, GAS, 2);
    expect(drive.canRewind).toBe(false);
  });

  it('goes back 3 seconds of movement, ignoring time spent stopped', () => {
    const drive = new Drive(buildLayout(1, false));
    hold(drive, GAS, 5);
    hold(drive, BRAKE, 5);
    hold(drive, GAS, 12);
    const crashedAt = drive.car.pose.x;
    drive.rewind();
    const wentBack = crashedAt - drive.car.pose.x;
    expect(wentBack).toBeGreaterThan(3);
    expect(wentBack).toBeLessThan(4.2);
    expect(drive.car.speed).toBe(0);
    expect(drive.mistake).toBeNull();
  });

  it('restores the wheel and D/R of that moment', () => {
    const drive = new Drive(buildLayout(3, false));
    drive.setWheel(0.4);
    hold(drive, GAS, 0.5);
    hold(drive, BRAKE, 0.5);
    drive.setGear('D');
    drive.setWheel(0);
    while (!drive.mistake) drive.step(GAS);
    while (drive.canRewind) drive.rewind();
    expect(drive.car.wheel).toBe(0.4);
    expect(drive.car.gear).toBe('R');
  });

  it('can be repeated until the start, then is hidden', () => {
    const drive = crashStraight();
    const first = drive.car.pose.x;
    drive.rewind();
    const second = drive.car.pose.x;
    drive.rewind();
    expect(second).toBeLessThan(first);
    expect(drive.car.pose.x).toBeLessThan(second);
    for (let i = 0; i < 10; i++) drive.rewind();
    expect(drive.car.pose).toEqual(drive.layout.start);
    expect(drive.canRewind).toBe(false);
  });

  it('lets her drive on, and stops being offered once she does', () => {
    const drive = crashStraight();
    drive.rewind();
    const { x } = drive.car.pose;
    hold(drive, GAS, 0.5);
    expect(drive.car.pose.x).toBeGreaterThan(x);
    expect(drive.canRewind).toBe(false);
  });

  it('finishes the try but never adds a clean run', () => {
    const progress = newProgress();
    const run = new Run(1, 'top', 'unguided', progress, steady);
    hold(run.drive, GAS, 12);
    while (run.drive.canRewind) run.drive.rewind();
    finish(run);
    expect(run.drive.complete).toBe(true);
    expect(progress.of(1, 'top').cleanRuns).toBe(0);
  });
});

describe('finishing', () => {
  it('needs the car to stop in the zone', () => {
    const drive = new Drive(buildLayout(2, true));
    driveMoves(drive, [{ gear: 'R', wheel: 0.3, distance: 0.7 }]);
    drive.setWheel(0);
    let passedThrough = false;
    while (!drive.mistake && drive.car.pose.x > -12.5) {
      drive.step(GAS);
      passedThrough ||= drive.car.pose.x < -12.2;
    }
    expect(passedThrough).toBe(true);
    expect(drive.complete).toBe(false);
    hold(drive, BRAKE, 1);
    expect(drive.complete).toBe(true);
  });
});

describe('passing a lesson', () => {
  it('does not count a run with a hint', () => {
    const progress = newProgress();
    const run = new Run(1, 'top', 'unguided', progress, steady);
    run.hinted = true;
    finish(run);
    expect(run.drive.complete).toBe(true);
    expect(progress.of(1, 'top').cleanRuns).toBe(0);
  });

  it('takes two clean runs, one on each side', () => {
    const progress = newProgress();
    const first = finish(new Run(1, 'top', 'unguided', progress, steady));
    expect(progress.stateOf(1, 'top')).toBe('started');
    const second = finish(new Run(1, 'top', 'unguided', progress, steady));
    expect(second.drive.layout.start.y).toBe(-first.drive.layout.start.y);
    expect(progress.stateOf(1, 'top')).toBe('passed');
  });

  it('keeps earlier clean runs after a bad try', () => {
    const progress = newProgress();
    finish(new Run(1, 'top', 'unguided', progress, steady));
    const bad = new Run(1, 'top', 'unguided', progress, steady);
    hold(bad.drive, GAS, 12);
    bad.record();
    expect(progress.of(1, 'top').cleanRuns).toBe(1);
  });

  it('counts a finished try once', () => {
    const progress = newProgress();
    finish(new Run(1, 'top', 'unguided', progress, steady)).record();
    expect(progress.of(1, 'top').cleanRuns).toBe(1);
  });

  it('opens a lesson at the first unfinished stage', () => {
    const progress = newProgress();
    expect(progress.firstUnfinishedStage(1, 'top')).toBe('guided');
    finish(new Run(1, 'top', 'guided', progress));
    expect(progress.firstUnfinishedStage(1, 'top')).toBe('unguided');
  });
});

describe('saved progress', () => {
  it('is the same after reopening', () => {
    const storage = memoryStorage();
    finish(new Run(1, 'top', 'unguided', newProgress(storage)));
    expect(newProgress(storage).of(1, 'top').cleanRuns).toBe(1);
  });

  it('starts from zero when the saved data is unreadable', () => {
    for (const bad of ['{oops', 'null', '[1]', '{"top-1":{"cleanRuns":"x"}}', '{"top-1":null}']) {
      const progress = newProgress(memoryStorage({ 'reverse-trainer-progress': bad }));
      expect(progress.stateOf(1, 'top')).toBe('new');
    }
  });

  it('still works when storage is blocked', () => {
    const progress = new Progress(() => {
      throw new Error('blocked');
    });
    finish(new Run(1, 'top', 'unguided', progress, steady));
    expect(progress.saves).toBe(false);
    expect(progress.of(1, 'top').cleanRuns).toBe(1);
  });
});

describe("driver's seat", () => {
  it('unlocks when lessons 1 to 6 are passed from above', () => {
    const progress = newProgress();
    for (const { id } of LESSONS.slice(0, 6)) {
      expect(progress.seatUnlocked).toBe(false);
      progress.update(id, 'top', { cleanRuns: 2 });
    }
    expect(progress.seatUnlocked).toBe(true);
  });

  it('saves its progress separately', () => {
    const progress = newProgress();
    progress.update(3, 'top', { cleanRuns: 2, guidedDone: true });
    expect(progress.stateOf(3, 'seat')).toBe('new');
    expect(progress.firstUnfinishedStage(3, 'seat')).toBe('guided');
  });

  it('stops the car before peeking from above, and keeps it still', () => {
    const run = new Run(3, 'seat', 'unguided', newProgress());
    for (let i = 0; i < 120; i++) run.go(1);
    run.peeking = true;
    run.go(1);
    expect(run.seenFromAbove).toBe(false);
    for (let i = 0; i < 120; i++) run.go(1);
    expect(run.seenFromAbove).toBe(true);
    const { pose } = run.drive.car;
    for (let i = 0; i < 120; i++) run.go(1);
    expect(run.drive.car.pose).toEqual(pose);
  });

  it('still counts a run with a peek as clean', () => {
    const progress = newProgress();
    const run = new Run(3, 'seat', 'unguided', progress);
    run.peeking = true;
    run.go(1);
    run.peeking = false;
    finish(run);
    expect(progress.of(3, 'seat').cleanRuns).toBe(1);
  });

  it('shows the car from above after a touch', () => {
    const run = new Run(3, 'seat', 'unguided', newProgress());
    for (let i = 0; i < 120 * 15; i++) run.go(-1);
    expect(run.drive.mistake).not.toBeNull();
    expect(run.seenFromAbove).toBe(true);
  });

  it('moves the car exactly like the view from above', () => {
    const top = finish(new Run(6, 'top', 'unguided', newProgress(), steady));
    const seat = finish(new Run(6, 'seat', 'unguided', newProgress(), steady));
    expect(seat.drive.car).toEqual(top.drive.car);
  });
});

describe('forward and back', () => {
  const go = (drive: Drive, direction: number, seconds: number) => {
    for (let i = 0; i < seconds * 120; i++) drive.go(direction);
  };

  it('stops within 0.3 m when she lets go', () => {
    const drive = new Drive(YARD, true);
    go(drive, 1, 3);
    const { x } = drive.car.pose;
    go(drive, 0, 1);
    expect(drive.car.speed).toBe(0);
    expect(drive.car.pose.x - x).toBeLessThan(0.3);
  });

  it('brakes first and then reverses, with no switch to press', () => {
    const drive = new Drive(YARD, true);
    go(drive, 1, 3);
    go(drive, -1, 0.1);
    expect(drive.car.gear).toBe('D');
    const { x } = drive.car.pose;
    go(drive, -1, 3);
    expect(drive.car.gear).toBe('R');
    expect(drive.car.pose.x).toBeLessThan(x);
  });
});

describe('steering with keys', () => {
  const hold = (wheel: number, side: number, seconds: number) => {
    const steering = new KeySteering();
    for (let i = 0; i < seconds * 120; i++) wheel = steering.next(wheel, side, 1 / 120);
    return wheel;
  };

  it('reaches full lock and stays there', () => {
    expect(hold(0, 1, 2)).toBe(1);
    expect(hold(0, -1, 2)).toBe(-1);
  });

  it('rests at straight on the way past, then carries on', () => {
    expect(hold(0.3, -1, 0.5)).toBe(0);
    expect(hold(0.3, -1, 1.5)).toBeLessThan(-0.3);
  });

  it('leaves the wheel alone when no key is held', () => {
    expect(hold(0.4, 0, 2)).toBe(0.4);
  });
});

describe('looking ahead', () => {
  it('ends where the car ends when she drives that far', () => {
    const { poses, touch } = lookAhead(YARD.start, 1, 'R', YARD.obstacles, 3);
    expect(touch).toBeNull();
    expect(poses.at(-1)!.heading).toBeCloseTo(YARD.start.heading - 3 / 3.57, 2);
  });

  it('stops at the wall and says so', () => {
    const { poses, touch } = lookAhead(YARD.start, 0, 'D', YARD.obstacles, 20);
    expect(touch!.x).toBeCloseTo(12.6, 0);
    expect(poses.at(-1)!.x + 3.3).toBeCloseTo(12.6, 0);
  });
});

describe('introduction', () => {
  it('moves on only when each thing has been done', () => {
    const drive = new Drive(YARD, true);
    const intro = new Intro();
    const go = (direction: number, seconds: number) => {
      for (let i = 0; i < seconds * 120; i++) {
        drive.go(direction);
        intro.update(drive.car);
      }
    };
    go(0, 1);
    expect(intro.step).toBe('forward');
    go(1, 2);
    expect(intro.step).toBe('turn');
    drive.setWheel(1);
    go(0, 0.5);
    expect(intro.step).toBe('curve');
    go(1, 3);
    expect(intro.step).toBe('back');
    go(-1, 3);
    expect(intro.step).toBe('straighten');
    drive.setWheel(0);
    go(0, 0.1);
    expect(intro.step).toBe('done');
  });

  it('is shown once, and not to someone who already has progress', () => {
    const storage = memoryStorage();
    const progress = newProgress(storage);
    expect(progress.introDone).toBe(false);
    progress.finishIntro();
    expect(newProgress(storage).introDone).toBe(true);

    const other = memoryStorage();
    newProgress(other).update(1, 'top', { guidedDone: true });
    expect(newProgress(other).introDone).toBe(true);
  });
});
