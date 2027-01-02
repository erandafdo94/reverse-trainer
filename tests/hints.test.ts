import { describe, expect, it } from 'vitest';
import { hintFor } from '../src/lessons/hint';
import { buildLayout, type LessonId } from '../src/lessons/layout';
import { planRoute } from '../src/lessons/route';
import { Drive } from '../src/session/drive';
import { Hints } from '../src/session/hints';

const go = (drive: Drive, hints: Hints, direction: number, seconds: number) => {
  for (let i = 0; i < seconds * 120; i++) {
    drive.go(direction);
    hints.update(drive);
  }
};

// In the small gap, driving on past "close to the wall" does touch it.
const CASES = ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as LessonId[]).flatMap((id) =>
  [true, false].flatMap((guided) =>
    (id === 5 ? [0.9, 0.95, 1] : [0.95, 1, 1.05]).map((judgement) => ({ id, guided, judgement })),
  ),
);

describe('hints', () => {
  it.each(CASES)(
    'lead to the finish of lesson $id, guided $guided, when she drives $judgement of each move',
    ({ id, guided, judgement }) => {
      const drive = new Drive(buildLayout(id, guided));
      const hints: string[] = [];
      while (!drive.complete && !drive.mistake && hints.length < 15) {
        const { pose, wheel } = drive.car;
        hints.push(hintFor(id, drive.layout, drive.car));
        const move = planRoute(id, drive.layout, pose, wheel)?.[0];
        if (!move) break;
        drive.setWheel(move.wheel);
        let driven = 0;
        do {
          // Lets go a moment early, because the car needs a short way to stop.
          const stopping = (drive.car.speed * drive.car.speed) / 8;
          const direction = driven + stopping < move.distance * judgement ? 1 : 0;
          drive.go(direction * (move.gear === 'D' ? 1 : -1));
          driven += drive.car.speed / 120;
        } while (drive.car.speed > 0);
      }
      expect(drive.mistake, hints.join(' / ')).toBeNull();
      expect(drive.complete, hints.join(' / ')).toBe(true);
    },
  );

  it('say which way to turn the wheel, which way to go and when to stop', () => {
    const { layout, car } = new Drive(buildLayout(5, true));
    expect(hintFor(5, layout, car)).toBe(
      'Turn the wheel all the way right, then go forward until you are close to the wall.',
    );
  });

  it('ask first, then say how much to turn, and only tell the move in Practice', () => {
    const drive = new Drive(buildLayout(13, true));
    const texts = (hints: Hints) =>
      [1, 2, 3].map(() => {
        hints.ask();
        hints.update(drive);
        return hints.text;
      });
    const practice = texts(new Hints(13, 3, true));
    expect(practice[0]).toContain('Which way');
    expect(practice[1]).toContain('medium turn');
    expect(practice[1]).toContain('blue lines');
    expect(practice[2]).toMatch(/^Turn the wheel about half way left, then go back/);
    const own = texts(new Hints(13, 2, false));
    expect(own[1]).toBe('It needs a medium turn of the wheel.');
    expect(own[2]).toBe(own[1]);
  });

  it('suggest making room when there is no simple way', () => {
    const { layout, car } = new Drive(buildLayout(6, true));
    const pose = { x: -12, y: 3.5, heading: Math.PI / 2 };
    expect(hintFor(6, layout, { ...car, pose })).toContain('make room');
  });

  it('appear only when asked for, once the car has stopped, and go after the next move', () => {
    const drive = new Drive(buildLayout(1, true));
    const hints = new Hints(1, 3, true);
    go(drive, hints, 1, 1);
    expect(hints.text).toBe('');
    hints.ask();
    go(drive, hints, 1, 0.1);
    expect(hints.text).toBe('');
    go(drive, hints, 0, 1);
    expect(hints.text).not.toBe('');
    go(drive, hints, 1, 0.5);
    expect(hints.text).not.toBe('');
    go(drive, hints, 0, 1);
    expect(hints.text).toBe('');
  });

  it('are offered after two touches, until she asks', () => {
    const hints = new Hints(1, 3, true);
    const drive = new Drive(buildLayout(1, true));
    go(drive, hints, 1, 15);
    expect(hints.isOffered).toBe(false);
    drive.rewind();
    go(drive, hints, 1, 15);
    expect(hints.isOffered).toBe(true);
    drive.rewind();
    hints.ask();
    expect(hints.isOffered).toBe(false);
  });
});
