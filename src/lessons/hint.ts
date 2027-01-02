import type { CarState, Gear } from '../sim/car';
import type { Layout, LessonId } from './layout';
import { planRoute, type Move } from './route';

/** A question first, then what to look for, then the move itself. */
export type HintLevel = 1 | 2 | 3;

const SAME_WHEEL = 0.08;
const CAR_LENGTH = 4;

const goText = (gear: Gear) => (gear === 'D' ? 'go forward' : 'go back');

function sizeOf(wheel: number): 'small' | 'medium' | 'big' {
  if (Math.abs(wheel) < 0.4) return 'small';
  return Math.abs(wheel) < 0.8 ? 'medium' : 'big';
}

function wheelText(wheel: number, now: number): string {
  if (Math.abs(wheel - now) <= SAME_WHEEL)
    return wheel === 0 ? '' : 'Keep the wheel where it is and ';
  if (wheel === 0) return 'Straighten the wheel, then ';
  const amount = { small: 'a little', medium: 'about half way', big: 'all the way' }[sizeOf(wheel)];
  return `Turn the wheel ${amount} ${wheel > 0 ? 'left' : 'right'}, then `;
}

function distanceText(distance: number): string {
  const halves = Math.round((distance / CAR_LENGTH) * 2);
  if (halves === 0) return 'a little';
  if (halves === 1) return 'about half a car length';
  if (halves === 2) return 'about one car length';
  return `about ${halves / 2} car lengths`;
}

function untilText(id: LessonId, move: Move, isLast: boolean): string {
  if (id === 5) return isLast ? 'until you face the other way' : 'until you are close to the wall';
  if (isLast) return 'until the whole car is in the green box';
  if (move.until) return move.until;
  return move.wheel === 0
    ? distanceText(move.distance)
    : 'until the car lines up with the green box';
}

function questionFor({ gear, wheel }: Move, isLast: boolean): string {
  if (wheel !== 0)
    return `Which way does the ${gear === 'D' ? 'front' : 'back'} of the car need to go, and how far round?`;
  return isLast
    ? 'Is the car lined up with the green box?'
    : 'Is there enough room to start turning here?';
}

function clueFor({ wheel }: Move, isLast: boolean, hasLines: boolean): string {
  if (wheel !== 0) {
    const size = sizeOf(wheel);
    return hasLines
      ? `It needs a ${size} turn, so turn the wheel before you move and see where the blue lines go.`
      : `It needs a ${size} turn of the wheel.`;
  }
  return isLast
    ? 'The car is lined up, so the wheel should be straight now.'
    : 'Not yet, go straight a bit first.';
}

/** Help with the next move from where the car stands, in one sentence. She decides when to stop. */
export function hintFor(
  id: LessonId,
  layout: Layout,
  car: CarState,
  level: HintLevel = 3,
  hasLines = false,
): string {
  const moves = planRoute(id, layout, car.pose, car.wheel);
  const move = moves?.[0];
  if (!move) {
    const other = car.gear === 'D' ? 'R' : 'D';
    return `It's tight here. Try to ${goText(other)} a little to make room.`;
  }
  const isLast = moves.length === 1;
  if (level === 1) return questionFor(move, isLast);
  if (level === 2) return clueFor(move, isLast, hasLines);
  const text = `${wheelText(move.wheel, car.wheel)}${goText(move.gear)} ${untilText(id, move, isLast)}`;
  return `${text[0]!.toUpperCase()}${text.slice(1)}.`;
}
