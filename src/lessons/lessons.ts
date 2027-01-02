import type { LessonId } from './layout';

export interface Lesson {
  id: LessonId;
  isHard?: boolean;
  /** Steering practice to come back to, outside the order of the lessons. */
  isDrill?: boolean;
  name: string;
  /** What to do, shown until she starts driving. */
  goal: string;
  idea: string;
  fromSeat: boolean;
}

export const LESSONS: readonly Lesson[] = [
  {
    id: 1,
    name: 'Turning forward',
    goal: 'Drive round the corner and stop in the green box',
    idea: 'The back wheels cut the corner, so turn later than feels natural.',
    fromSeat: false,
  },
  {
    id: 2,
    name: 'Reversing straight',
    goal: 'Reverse straight back and stop in the green box',
    idea: 'Make small wheel movements, then straighten up.',
    fromSeat: false,
  },
  {
    id: 3,
    name: 'Reversing with a turn',
    goal: 'Reverse round the corner and stop in the green box',
    idea: 'Turn the wheel left and the back goes left.',
    fromSeat: true,
  },
  {
    id: 4,
    name: 'Front swing',
    goal: 'Reverse away from the wall and stop in the green box',
    idea: 'When you reverse and turn, the nose swings out the other way.',
    fromSeat: false,
  },
  {
    id: 5,
    name: 'Small gap turn',
    goal: 'Turn the car round to face the other way',
    idea: 'Go forward and back in several moves, turning the wheel the other way each time.',
    fromSeat: true,
  },
  {
    id: 6,
    name: 'Reverse into a parking bay',
    goal: 'Reverse into the green bay',
    idea: 'Drive past the bay, turn towards it as you reverse, then straighten up.',
    fromSeat: true,
  },
  {
    id: 7,
    name: 'Parallel parking',
    goal: 'Reverse into the green space by the kerb',
    idea: 'Drive past the space, swing the back in, then turn the wheel the other way to straighten.',
    fromSeat: true,
  },
  {
    id: 8,
    name: 'Busy car park',
    goal: 'Drive in, then reverse into the green bay',
    idea: 'Drive past the bay first, then let the back lead the way in.',
    fromSeat: true,
  },
  {
    id: 9,
    name: 'Park nose first',
    goal: 'Drive forward into the green bay',
    idea: 'Keep to the far side of the lane, so the front has room to swing in.',
    fromSeat: true,
  },
  {
    id: 10,
    isHard: true,
    name: 'Get out of a tight space',
    goal: 'Pull out onto the road and stop in the green box',
    idea: 'Go back as far as you can first, so the front has room to swing out.',
    fromSeat: true,
  },
  {
    id: 11,
    isHard: true,
    name: 'Reverse through an S-bend',
    goal: 'Reverse through both bends into the green box',
    idea: 'Turn one way for the first bend, then the other way before the second.',
    fromSeat: true,
  },
  {
    id: 12,
    isHard: true,
    name: 'Tight car park',
    goal: 'Drive in, then reverse into the bay between the pillars',
    idea: 'With less room, where you stop before reversing matters most.',
    fromSeat: true,
  },
  {
    id: 13,
    isDrill: true,
    name: 'How much to turn',
    goal: 'Set the wheel once, then reverse into the green box',
    idea: 'A big change of direction needs a big turn of the wheel, and a small change needs a small one.',
    fromSeat: false,
  },
];

export const lessonById = (id: LessonId): Lesson => LESSONS.find((lesson) => lesson.id === id)!;
