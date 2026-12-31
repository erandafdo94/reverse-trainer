import type { CarState, Gear } from '../sim/car';
import type { Layout, LessonId } from './layout';
import { planRoute, type Move } from './route';

const SAME_WHEEL = 0.08;
const CAR_LENGTH = 4;

const goText = (gear: Gear) => (gear === 'D' ? 'go forward' : 'go back');

function wheelText(wheel: number, now: number): string {
  if (Math.abs(wheel - now) <= SAME_WHEEL)
    return wheel === 0 ? '' : 'Keep the wheel where it is and ';
  if (wheel === 0) return 'Straighten the wheel, then ';
  const amount = Math.abs(wheel) < 0.5 ? 'a little' : 'all the way';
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

/** The next move from where the car stands, in one sentence. She decides when to stop. */
export function hintFor(id: LessonId, layout: Layout, car: CarState): string {
  const moves = planRoute(id, layout, car.pose, car.wheel);
  const move = moves?.[0];
  if (!move) {
    const other = car.gear === 'D' ? 'R' : 'D';
    return `It's tight here. Try to ${goText(other)} a little to make room.`;
  }
  const text = `${wheelText(move.wheel, car.wheel)}${goText(move.gear)} ${untilText(id, move, moves.length === 1)}`;
  return `${text[0]!.toUpperCase()}${text.slice(1)}.`;
}
