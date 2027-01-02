import { describe, expect, it } from 'vitest';
import { buildLayout, type LessonId } from '../src/lessons/layout';
import { finishState } from '../src/lessons/finish';
import { planRoute } from '../src/lessons/route';
import { Drive } from '../src/session/drive';
import { demoPlaybackRate, driveMoves } from '../src/session/demo';
import { driveRoute } from './helpers';

const IDS: LessonId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const EVERY_LAYOUT = IDS.flatMap((id) =>
  [true, false].flatMap((guided) => [false, true].map((mirrored) => ({ id, guided, mirrored }))),
);

describe('every lesson can be finished', () => {
  it.each(EVERY_LAYOUT)(
    'lesson $id, guided $guided, mirrored $mirrored, without touching anything',
    ({ id, guided, mirrored }) => {
      const drive = new Drive(buildLayout(id, guided, mirrored));
      driveRoute(id, drive);
      expect(drive.mistake).toBeNull();
      expect(drive.complete).toBe(true);
    },
  );
});

describe('the typical mistake fails', () => {
  it('lesson 1: full lock as soon as the nose reaches the corner touches the inner side', () => {
    const drive = new Drive(buildLayout(1, false));
    driveMoves(drive, [
      { gear: 'D', wheel: 0, distance: 8 - 3.3 - 1.2 },
      { gear: 'D', wheel: 1, distance: 6 },
    ]);
    expect(drive.mistake?.sentence).toBe(
      'The back left cut the corner. Go a bit further forward before you turn.',
    );
  });

  it.each([false, true])('lesson 2: never correcting touches the wall, mirrored %s', (mirrored) => {
    const drive = new Drive(buildLayout(2, false, mirrored));
    driveMoves(drive, [{ gear: 'R', wheel: 0, distance: 12 }]);
    expect(drive.mistake?.sentence).toContain('went straight into it');
  });

  it.each([
    { mirrored: false, wheel: 1, side: 'right' },
    { mirrored: true, wheel: -1, side: 'left' },
  ])('lesson 4: turning straight away swings the nose $side', ({ mirrored, wheel, side }) => {
    const drive = new Drive(buildLayout(4, false, mirrored));
    driveMoves(drive, [{ gear: 'R', wheel, distance: 6 }]);
    expect(drive.mistake?.sentence).toBe(
      `The nose swung out to the ${side}. Go back a bit further before you turn.`,
    );
  });

  it.each([true, false])('lesson 5: one full-lock move is not enough, guided %s', (guided) => {
    const drive = new Drive(buildLayout(5, guided));
    driveMoves(drive, [{ gear: 'D', wheel: -1, distance: 12 }]);
    expect(drive.mistake?.part).toMatch(/^front/);
  });
});

describe('parallel parking', () => {
  it.each([true, false])('swings the back in, then turns the other way, guided %s', (guided) => {
    const layout = buildLayout(7, guided);
    const moves = planRoute(7, layout, layout.start)!;
    expect(moves[0]).toMatchObject({ gear: 'D', wheel: 0 });
    const turns = moves.filter((move) => move.wheel !== 0);
    expect(turns.map(({ gear, wheel }) => [gear, wheel])).toEqual([
      ['R', 1],
      ['R', -1],
    ]);
  });

  it('turning in before passing the space touches the parked car', () => {
    const drive = new Drive(buildLayout(7, false));
    driveMoves(drive, [
      { gear: 'D', wheel: 0, distance: 3 },
      { gear: 'R', wheel: 1, distance: 6 },
    ]);
    expect(drive.mistake).not.toBeNull();
  });

  it('needs the car to be straight by the kerb', () => {
    const layout = buildLayout(7, false);
    const pose = { x: 1.8, y: 7.1, heading: 0 };
    expect(finishState(pose, layout)).toBe('done');
    expect(finishState({ ...pose, heading: 0.2 }, layout)).not.toBe('done');
  });
});

describe('busy car park', () => {
  it.each([true, false])('goes into the lane, past the bay, then back in, guided %s', (guided) => {
    const layout = buildLayout(8, guided);
    const gears = planRoute(8, layout, layout.start)!.map((move) => move.gear);
    expect(gears.join('')).toMatch(/^D+R+$/);
  });
});

describe('planning', () => {
  it.each(IDS)('of lesson %d is quick enough not to freeze a phone', (id) => {
    const layout = buildLayout(id, false);
    planRoute(id, layout, layout.start);
    const from = performance.now();
    planRoute(id, layout, layout.start);
    expect(performance.now() - from).toBeLessThan(150);
  });
});

describe('small gap turn', () => {
  it.each([false, true])('takes 3 moves in the 7 m road, mirrored %s', (mirrored) => {
    const layout = buildLayout(5, false, mirrored);
    expect(planRoute(5, layout, layout.start)?.map((move) => move.gear)).toEqual(['D', 'R', 'D']);
  });
});

describe('finishing in the bay', () => {
  const layout = buildLayout(6, false);

  it('needs the back end in first', () => {
    expect(finishState({ x: 0, y: 7.2, heading: Math.PI / 2 }, layout)).toBe('wrong way round');
  });

  it('needs the car to be straight', () => {
    expect(finishState({ x: 0, y: 9.8, heading: -Math.PI / 2 + 0.15 }, layout)).toBe('crooked');
  });

  it('needs the whole car inside', () => {
    expect(finishState({ x: 0, y: 8.5, heading: -Math.PI / 2 }, layout)).toBe('partly in');
  });

  it('accepts a straight car fully inside', () => {
    expect(finishState({ x: 0, y: 9.8, heading: -Math.PI / 2 }, layout)).toBe('done');
  });
});

describe('suggested route', () => {
  it('is redrawn from where the car stands', () => {
    const layout = buildLayout(6, true);
    const route = planRoute(6, layout, { x: 2, y: 3, heading: 0.1 });
    expect(route).not.toBeNull();
  });

  it('is absent when no simple move gets there', () => {
    const layout = buildLayout(6, true);
    expect(planRoute(6, layout, { x: -12, y: 3.5, heading: Math.PI / 2 })).toBeNull();
  });
});

describe('demo', () => {
  it.each(IDS)('of lesson %d plays in under 20 seconds', (id) => {
    const seconds = driveRoute(id, new Drive(buildLayout(id, true)));
    expect(seconds / demoPlaybackRate(seconds)).toBeLessThan(20);
  });
});

describe('small corrections', () => {
  it('suggests only a little wheel for a small correction', () => {
    const layout = buildLayout(1, true);
    const route = planRoute(1, layout, { x: 10, y: 5, heading: Math.PI / 2 + 0.1 })!;
    expect(route.every((move) => Math.abs(move.wheel) <= 0.3)).toBe(true);
  });
});
