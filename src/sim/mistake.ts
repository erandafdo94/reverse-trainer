import { CAR, NOSE, TAIL, type Gear } from './car';
import type { TouchPoint } from './collision';

type Side = 'left' | 'right';
export type Part =
  | 'front left'
  | 'front right'
  | 'front'
  | 'back left'
  | 'back right'
  | 'back'
  | 'left side'
  | 'right side';

export interface Mistake {
  part: Part;
  point: TouchPoint;
  sentence: string;
}

const CORNER = 0.3;
const NEARLY_STRAIGHT = 0.1;

function partAt({ ahead, left }: TouchPoint): Part {
  const side: Side = left > 0 ? 'left' : 'right';
  const nearSide = Math.abs(left) > CAR.halfWidth - CORNER;
  if (ahead > NOSE - CORNER) return nearSide ? `front ${side}` : 'front';
  if (ahead < TAIL + CORNER) return nearSide ? `back ${side}` : 'back';
  return `${side} side`;
}

interface Rule {
  matches: (part: Part, ahead: number) => boolean;
  sentence: string;
}

function rulesFor(wheel: number, gear: Gear): Rule[] {
  if (Math.abs(wheel) < NEARLY_STRAIGHT) {
    return [
      {
        matches: () => true,
        sentence: 'The car went straight into it. Turn the wheel a little, or stop sooner.',
      },
    ];
  }
  const inner: Side = wheel > 0 ? 'left' : 'right';
  const outer: Side = wheel > 0 ? 'right' : 'left';
  if (gear === 'D') {
    return [
      {
        matches: (part) => part === `${inner} side` || part === `back ${inner}`,
        sentence: `The back ${inner} cut the corner. Go a bit further forward before you turn.`,
      },
      {
        matches: (part) => part === `front ${inner}`,
        sentence: `The front ${inner} turned in too soon. Go a bit further forward before you turn.`,
      },
      {
        matches: (part) => part.startsWith('front'),
        sentence: 'The front ran out of room. Turn the wheel sooner or further.',
      },
    ];
  }
  return [
    {
      matches: (part, ahead) =>
        part === `front ${outer}` || (part === `${outer} side` && ahead > 0),
      sentence: `The nose swung out to the ${outer}. Go back a bit further before you turn.`,
    },
    {
      matches: (part) => part === `${inner} side` || part === `back ${inner}`,
      sentence: `The back went ${inner} too soon. Go back a bit further before you turn.`,
    },
    {
      matches: (part) => part === 'back' || part === `back ${outer}`,
      sentence: 'The back ran out of room. Turn the wheel sooner or further.',
    },
  ];
}

/** When several points touch in the same moment, the first matching rule decides which one to explain. */
export function explain(points: TouchPoint[], wheel: number, gear: Gear): Mistake {
  for (const rule of rulesFor(wheel, gear)) {
    const point = points.find((candidate) => rule.matches(partAt(candidate), candidate.ahead));
    if (point) return { part: partAt(point), point, sentence: rule.sentence };
  }
  const point = points[0] ?? { ahead: NOSE, left: 0 };
  const part = partAt(point);
  return { part, point, sentence: `The ${part} touched. Go back a bit and try again.` };
}
