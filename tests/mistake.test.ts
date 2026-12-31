import { describe, expect, it } from 'vitest';
import type { Gear } from '../src/sim/car';
import type { Obstacle } from '../src/sim/collision';
import type { Layout } from '../src/lessons/layout';
import { mirror } from '../src/lessons/layout';
import { driveMoves } from '../src/session/demo';
import { Drive } from '../src/session/drive';

const block = (x: number, y: number, width = 0.4, height = 0.4): Obstacle => ({
  kind: 'wall',
  x,
  y,
  width,
  height,
});

function layoutWith(obstacle: Obstacle, gear: Gear): Layout {
  return {
    obstacles: [obstacle],
    start: { x: 0, y: 0, heading: 0 },
    startGear: gear,
    finish: null,
    facing: { heading: Math.PI, tolerance: 0 },
    view: { x: -10, y: -10, width: 20, height: 20 },
    paint: [],
  };
}

const swapSides = (text: string) =>
  text.replace(/left|right/g, (side) => (side === 'left' ? 'right' : 'left'));

const CASES: { name: string; gear: Gear; wheel: number; obstacle: Obstacle; sentence: string }[] = [
  {
    name: 'forward, inner side',
    gear: 'D',
    wheel: 1,
    obstacle: block(2, 1.1),
    sentence: 'The back left cut the corner. Go a bit further forward before you turn.',
  },
  {
    name: 'forward, inner front corner',
    gear: 'D',
    wheel: 0.4,
    obstacle: block(-2, 1.3, 12, 2),
    sentence: 'The front left turned in too soon. Go a bit further forward before you turn.',
  },
  {
    name: 'forward, front',
    gear: 'D',
    wheel: 1,
    obstacle: block(5, -4, 0.4, 12),
    sentence: 'The front ran out of room. Turn the wheel sooner or further.',
  },
  {
    name: 'reverse, outer front corner',
    gear: 'R',
    wheel: 1,
    obstacle: block(-0.7, -1.65, 8, 0.3),
    sentence: 'The nose swung out to the right. Go back a bit further before you turn.',
  },
  {
    name: 'reverse, inner back corner',
    gear: 'R',
    wheel: 1,
    obstacle: block(-1.6, 0.95),
    sentence: 'The back went left too soon. Go back a bit further before you turn.',
  },
  {
    name: 'reverse, back bumper',
    gear: 'R',
    wheel: 1,
    obstacle: block(-1.6, 0),
    sentence: 'The back ran out of room. Turn the wheel sooner or further.',
  },
  {
    name: 'wheel nearly straight',
    gear: 'D',
    wheel: 0.05,
    obstacle: block(5, -2, 0.4, 4),
    sentence: 'The car went straight into it. Turn the wheel a little, or stop sooner.',
  },
];

describe('explaining a touch', () => {
  it.each(CASES)('$name', ({ gear, wheel, obstacle, sentence }) => {
    const drive = new Drive(layoutWith(obstacle, gear));
    driveMoves(drive, [{ gear, wheel, distance: 6 }]);
    expect(drive.mistake?.sentence).toBe(sentence);
  });

  it.each(CASES)('$name, turning the other way', ({ gear, wheel, obstacle, sentence }) => {
    const drive = new Drive(mirror(layoutWith(obstacle, gear)));
    driveMoves(drive, [{ gear, wheel: -wheel, distance: 6 }]);
    expect(drive.mistake?.sentence).toBe(swapSides(sentence));
  });

  it('falls back to naming the part when no rule fits', () => {
    const drive = new Drive(layoutWith(block(-0.7, -1.26, 0.2), 'D'));
    driveMoves(drive, [{ gear: 'D', wheel: 1, distance: 3 }]);
    expect(drive.mistake?.sentence).toBe('The back right touched. Go back a bit and try again.');
  });

  it('uses no physics words', () => {
    for (const { sentence } of CASES) expect(sentence).not.toMatch(/radius|axle|angle|pivot/i);
  });
});
