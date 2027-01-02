import type { LessonId } from '../lessons/layout';
import { LESSONS, type Lesson } from '../lessons/lessons';
import { RUNS_TO_PASS, type Progress, type View } from '../session/progress';
import { button, el } from './dom';

interface MenuActions {
  openLesson: (id: LessonId, view: View) => void;
  openYard: () => void;
}

function stateText(progress: Progress, id: LessonId, view: View) {
  const state = progress.stateOf(id, view);
  if (state === 'passed') return 'Passed';
  if (state === 'new') return 'New';
  const { cleanRuns } = progress.of(id, view);
  return cleanRuns > 0 ? `${cleanRuns} of ${RUNS_TO_PASS} clean runs` : 'Started';
}

function lessonSign(
  lesson: Lesson,
  view: View,
  progress: Progress,
  open: () => void,
  locked = false,
) {
  const sign = el(
    'button',
    { type: 'button', class: `sign ${progress.stateOf(lesson.id, view)}` },
    el('span', { class: 'sign-number' }, lesson.isDrill ? '↺' : String(lesson.id)),
    el('span', { class: 'sign-name' }, lesson.name),
    el('span', { class: 'sign-state' }, locked ? 'Locked' : stateText(progress, lesson.id, view)),
  );
  sign.disabled = locked;
  sign.addEventListener('click', open);
  return sign;
}

export function showMenu(
  root: HTMLElement,
  progress: Progress,
  seatWorks: boolean,
  actions: MenuActions,
) {
  const signs = (view: View, lessons: readonly Lesson[], locked = false) =>
    lessons.map((lesson) =>
      lessonSign(lesson, view, progress, () => actions.openLesson(lesson.id, view), locked),
    );
  const seatLocked = !progress.seatUnlocked;
  const seatNote = !seatWorks
    ? "This view doesn't work on this device"
    : seatLocked
      ? 'Pass lessons 1 to 6 to open this'
      : 'The same lessons, from inside the car';

  root.replaceChildren(
    el(
      'main',
      { class: 'menu' },
      el(
        'header',
        { class: 'menu-head' },
        el('h1', {}, 'Reverse trainer'),
        button('Warm up', 'quiet', actions.openYard),
      ),
      ...(progress.saves
        ? []
        : [el('p', { class: 'notice' }, "Progress won't be saved on this device")]),
      el(
        'div',
        { class: 'signs' },
        ...signs(
          'top',
          LESSONS.filter((lesson) => !lesson.isHard && !lesson.isDrill),
        ),
      ),
      el(
        'section',
        { class: 'section' },
        el('h2', {}, 'Steering practice'),
        el('p', {}, 'A new turn every time'),
        el(
          'div',
          { class: 'signs' },
          ...signs(
            'top',
            LESSONS.filter((lesson) => lesson.isDrill),
          ),
        ),
      ),
      el(
        'section',
        { class: 'section' },
        el('h2', {}, 'Harder'),
        el('p', {}, 'Less room and more moves'),
        el(
          'div',
          { class: 'signs' },
          ...signs(
            'top',
            LESSONS.filter((lesson) => lesson.isHard),
          ),
        ),
      ),
      el(
        'section',
        { class: 'section' },
        el('h2', {}, "Driver's seat"),
        el('p', {}, seatNote),
        el(
          'div',
          { class: 'signs' },
          ...signs(
            'seat',
            LESSONS.filter((lesson) => lesson.fromSeat),
            seatLocked || !seatWorks,
          ),
        ),
      ),
    ),
  );
}
