import { STEP_SECONDS, type Pose } from '../sim/car';
import { lookAhead } from '../sim/lookahead';
import { Autopilot } from '../lessons/autopilot';
import { finishState } from '../lessons/finish';
import { routePoints } from '../lessons/guidance';
import { YARD, type LessonId } from '../lessons/layout';
import { LESSONS, lessonById } from '../lessons/lessons';
import { planRoute } from '../lessons/route';
import { Clock } from '../session/clock';
import { demoPlaybackRate, driveMoves, stepAutopilot } from '../session/demo';
import { Drive } from '../session/drive';
import { Hints } from '../session/hints';
import { Intro, type IntroStep } from '../session/intro';
import { KeySteering } from '../session/steering';
import { RUNS_TO_PASS, type Progress, type Stage, type View } from '../session/progress';
import { Run } from '../session/run';
import type { MirrorName } from '../view/mirrors';
import type { SeatView } from '../view/seat';
import { TopDownView } from '../view/topdown';
import { ControlPanel } from './controls';
import { button, el } from './dom';

export type Place = { id: LessonId; view: View } | 'yard';

interface PlayActions {
  toMenu: () => void;
  toLesson: (id: LessonId, view: View) => void;
  seatFailed: () => void;
}

const STAGE_NAMES: Record<Stage, string> = {
  demo: 'Watch',
  guided: 'Practice',
  unguided: 'On my own',
};
const PATH_METRES = 5;
/** Longer while she stands still, so she can set the wheel by where the lines end. */
const AIMING_METRES = 8;
const hasKeys = window.matchMedia('(hover: hover) and (pointer: fine)');
const INTRO_TEXT: Record<IntroStep, { keys: string; touch: string }> = {
  forward: { keys: 'Hold ↑ to go', touch: 'Hold Forward to go' },
  turn: { keys: 'Hold ← to turn the wheel', touch: 'Drag the wheel round to the left' },
  curve: {
    keys: 'Hold ↑ and follow the blue lines',
    touch: 'Hold Forward and follow the blue lines',
  },
  back: { keys: 'Hold ↓ and watch the back swing', touch: 'Hold Back and watch the back swing' },
  straighten: {
    keys: 'Hold → until the wheel is straight',
    touch: 'Turn the wheel back to straight',
  },
  done: { keys: '', touch: '' },
};
const sidewaysNeeded = window.matchMedia('(orientation: portrait) and (pointer: coarse)');

export class PlayScreen {
  private readonly root = el('div', { class: 'play' });
  private readonly top = new TopDownView();
  private readonly controls: ControlPanel;
  private readonly message = el('p', { class: 'message', 'aria-live': 'polite' });
  private readonly furtherBack = button('Go back a bit more', 'quiet further', () => this.rewind());
  private readonly talk = el('div', { class: 'talk' }, this.message, this.furtherBack);
  private readonly hintButton = button('Hint', 'quiet hint', () => {
    this.controls.release();
    this.hints?.ask();
  });
  private readonly tabs = el('div', { class: 'stages', role: 'group', 'aria-label': 'Stage' });
  private readonly sheet = el('div', { class: 'sheet', role: 'dialog', 'aria-live': 'assertive' });
  private readonly mirrors: Record<MirrorName, HTMLElement> = {
    left: el('div', { class: 'mirror left', role: 'img', 'aria-label': 'Left mirror' }),
    centre: el('div', { class: 'mirror centre', role: 'img', 'aria-label': 'Centre mirror' }),
    right: el('div', { class: 'mirror right', role: 'img', 'aria-label': 'Right mirror' }),
  };
  private readonly peek = el('button', { type: 'button', class: 'quiet peek' }, 'Peek from above');
  private readonly lookBack = button('Look back', 'quiet look-back', () => {
    this.lookingBack = !this.lookingBack;
  });
  private seat: SeatView | null = null;

  private run: Run | null = null;
  private drive = new Drive(YARD, true);
  private clock = new Clock();
  private pilot: Autopilot | null = null;
  private demoRate = 1;
  private hints: Hints | null = null;
  private shownRoute: Pose[] = [];
  private lookingBack = false;
  private sheetFor: unknown = null;
  private readonly steering = new KeySteering();
  private readonly intro: Intro | null = null;
  private hasDriven = false;
  private frame = 0;
  private last = performance.now();
  private disposed = false;

  constructor(
    parent: HTMLElement,
    private readonly progress: Progress,
    private readonly place: Place,
    private readonly actions: PlayActions,
  ) {
    this.controls = new ControlPanel((change) => {
      if (!this.pilot) this.drive.setWheel(this.drive.car.wheel + change);
    });
    this.top.canvas.className = 'scene';
    this.root.append(
      this.top.canvas,
      el(
        'header',
        { class: 'bar' },
        button('Menu', 'quiet', actions.toMenu),
        el('h1', {}, place === 'yard' ? 'Warm up' : lessonById(place.id).name),
        ...(place === 'yard' ? [] : [this.hintButton]),
        this.tabs,
      ),
      this.talk,
      this.controls.feet,
      this.controls.steering,
      this.sheet,
    );
    parent.replaceChildren(this.root);

    if (place === 'yard') this.intro = new Intro();
    else {
      if (place.view === 'seat') this.buildSeat();
      this.startStage(progress.firstUnfinishedStage(place.id, place.view));
    }
    this.frame = requestAnimationFrame(this.tick);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.controls.dispose();
    this.seat?.dispose();
  }

  private buildSeat() {
    this.root.classList.add('from-seat');
    this.root.append(...Object.values(this.mirrors), this.peek, this.lookBack);
    const peekWhileHeld = (held: boolean) => () => {
      if (this.run) this.run.peeking = held;
    };
    this.peek.addEventListener('pointerdown', (event) => {
      this.peek.setPointerCapture(event.pointerId);
      peekWhileHeld(true)();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      this.peek.addEventListener(type, peekWhileHeld(false));
    this.peek.addEventListener('contextmenu', (event) => event.preventDefault());
    void this.loadSeat();
  }

  private async loadSeat() {
    const canvas = el('canvas', { class: 'scene' });
    try {
      const { SeatView } = await import('../view/seat');
      if (this.disposed) return;
      this.seat = new SeatView(canvas);
    } catch {
      if (!this.disposed) this.actions.seatFailed();
      return;
    }
    this.root.prepend(canvas);
    this.seat.setLayout(this.drive.layout);
  }

  private startStage(stage: Stage) {
    if (this.place === 'yard') return;
    const { id, view } = this.place;
    this.run = new Run(id, view, stage, this.progress);
    this.drive = this.run.drive;
    this.clock = new Clock();
    this.pilot = null;
    this.lookingBack = false;
    this.hasDriven = false;
    this.controls.release();
    const isOwn = stage === 'unguided';
    this.hints = new Hints(id, isOwn ? 2 : 3, view === 'top' && !isOwn);
    this.shownRoute = [];
    if (stage === 'demo') {
      const { layout } = this.drive;
      const moves = planRoute(id, layout, layout.start) ?? [];
      this.demoRate = demoPlaybackRate(driveMoves(new Drive(layout), moves));
      this.pilot = new Autopilot(moves);
      this.shownRoute = routePoints(layout.start, moves);
    }
    this.seat?.setLayout(this.drive.layout);
    this.showStages(stage);
    this.closeSheet();
  }

  private showStages(current: Stage) {
    if (this.place === 'yard') return;
    const { id, view } = this.place;
    const { guidedDone } = this.progress.of(id, view);
    const stages: Stage[] =
      view === 'top' ? ['demo', 'guided', 'unguided'] : ['guided', 'unguided'];
    this.tabs.replaceChildren(
      ...stages.map((stage) => {
        const tab = button(STAGE_NAMES[stage], 'stage', () => this.startStage(stage));
        tab.setAttribute('aria-pressed', String(stage === current));
        tab.disabled = stage === 'unguided' && !guidedDone;
        return tab;
      }),
    );
  }

  private rewind() {
    this.drive.rewind();
    this.closeSheet();
    this.hints?.clear();
  }

  private readonly tick = (now: number) => {
    const seconds = (now - this.last) / 1000;
    this.last = now;
    if (sidewaysNeeded.matches) {
      this.controls.release();
      this.drive.halt();
    } else {
      this.advance(this.clock.steps(seconds, this.pilot ? this.demoRate : 1));
    }
    this.render(now);
    if (!this.disposed) this.frame = requestAnimationFrame(this.tick);
  };

  private advance(steps: number) {
    const { direction, side } = this.controls;
    if (direction > 0) this.lookingBack = false;
    for (let i = 0; i < steps; i++) {
      if (this.pilot) {
        stepAutopilot(this.drive, this.pilot);
        continue;
      }
      const { wheel } = this.drive.car;
      this.drive.setWheel(this.steering.next(wheel, side, STEP_SECONDS));
      if (this.run) this.run.go(direction);
      else this.drive.go(direction);
    }
    this.intro?.update(this.drive.car);
    this.hints?.update(this.drive);
    if (this.run && this.hints?.text) this.run.hinted = true;
    this.hasDriven ||= this.drive.car.speed > 0;
  }

  private render(now: number) {
    const { drive, run } = this;
    const { car, mistake } = drive;
    const fromAbove = !this.seat || !run || run.seenFromAbove;
    const helped = !run || (run.view === 'top' && run.stage !== 'unguided');
    const peeking = run?.view === 'seat' && !mistake;

    this.root.classList.toggle('above', fromAbove);
    if (fromAbove) {
      this.top.render(
        {
          layout: drive.layout,
          car,
          route: peeking ? [] : this.shownRoute,
          ahead:
            helped && !mistake && !drive.complete
              ? lookAhead(
                  car.pose,
                  car.wheel,
                  car.gear,
                  drive.layout.obstacles,
                  car.speed === 0 ? AIMING_METRES : PATH_METRES,
                )
              : null,
          showSides: helped && !mistake,
          braking: car.speed === 0,
          mistake,
        },
        this.insets(),
        now,
      );
    } else {
      this.seat?.render(
        car.pose,
        this.lookingBack,
        {
          left: this.mirrors.left.getBoundingClientRect(),
          centre: this.mirrors.centre.getBoundingClientRect(),
          right: this.mirrors.right.getBoundingClientRect(),
        },
        now,
      );
    }

    this.controls.show(car);
    this.controls.setEnabled(!mistake && !drive.complete && !this.pilot);
    this.hintButton.disabled =
      mistake !== null || drive.complete || this.pilot !== null || !this.hints?.hasMore;
    const hintLabel = this.hints?.text && this.hints.hasMore ? 'More' : 'Hint';
    if (this.hintButton.textContent !== hintLabel) this.hintButton.textContent = hintLabel;
    this.hintButton.classList.toggle('offered', this.hints?.isOffered ?? false);
    this.message.classList.toggle('long', run !== null);
    this.lookBack.textContent = this.lookingBack ? 'Look forward' : 'Look back';
    this.furtherBack.hidden = !drive.canRewind || mistake !== null;

    const text = this.messageText();
    if (this.message.textContent !== text) this.message.textContent = text;
    this.updateSheet();
  }

  private insets() {
    const page = this.root.getBoundingClientRect();
    const feet = this.controls.feet.getBoundingClientRect();
    const wheel = this.controls.steering.getBoundingClientRect();
    return {
      left: feet.right - page.left + 8,
      right: page.right - wheel.left + 8,
      top: 56,
      bottom: 8,
    };
  }

  private messageText(): string {
    const { run, drive } = this;
    if (drive.mistake || drive.complete) return '';
    if (!run) return INTRO_TEXT[this.intro?.step ?? 'done'][hasKeys.matches ? 'keys' : 'touch'];
    if (run.stage === 'demo') return lessonById(run.id).idea;
    if (this.hints?.text) return this.hints.text;
    if (!this.hasDriven) {
      const { goal } = lessonById(run.id);
      return run.stage === 'unguided' ? `${goal}. A run with hints doesn't count.` : goal;
    }
    const parked = drive.car.speed === 0 ? finishState(drive.car.pose, drive.layout) : 'not there';
    if (parked === 'wrong way round')
      return run.id === 9 ? 'This one is front end first' : 'This one is back end first';
    if (parked === 'crooked') return 'Nearly there, straighten up a little';
    if (parked === 'partly in') return 'Nearly there, the whole car must be in the green';
    return '';
  }

  private closeSheet() {
    this.sheetFor = null;
    this.sheet.replaceChildren();
    this.sheet.classList.remove('open');
  }

  private openSheet(reason: unknown, title: string, ...buttons: HTMLButtonElement[]) {
    if (this.sheetFor === reason) return;
    this.sheetFor = reason;
    this.sheet.replaceChildren(el('p', {}, title), el('div', { class: 'choices' }, ...buttons));
    this.sheet.classList.add('open');
    buttons[0]?.focus({ preventScroll: true });
  }

  private updateSheet() {
    const { run, drive } = this;
    if (!run) {
      if (this.intro?.step === 'done') this.openIntroSheet(this.intro);
      return;
    }
    if (drive.mistake) {
      const again = button('Try again', 'choice', () => this.startStage(run.stage));
      const watch = button('Show me', 'choice', () => this.startStage('demo'));
      const back = button('Go back a bit', 'choice main', () => this.rewind());
      this.openSheet(
        drive.mistake,
        drive.mistake.sentence,
        ...(drive.canRewind ? [back] : []),
        again,
        ...(run.stage === 'guided' && run.view === 'top' ? [watch] : []),
      );
      return;
    }
    if (drive.complete) this.openFinishSheet(run);
  }

  private openIntroSheet(intro: Intro) {
    if (this.sheetFor === intro) return;
    this.progress.finishIntro();
    this.openSheet(
      intro,
      "That's all the controls. The blue lines show where the car will go, and a red dot shows what it will touch.",
      button('Start lesson 1', 'choice main', () => this.actions.toLesson(1, 'top')),
      button('Keep driving', 'choice', () => this.sheet.classList.remove('open')),
    );
  }

  private openFinishSheet(run: Run) {
    const start = (label: string, stage: Stage, main = false) =>
      button(label, main ? 'choice main' : 'choice', () => this.startStage(stage));

    if (run.stage === 'demo') {
      this.openSheet(
        run.drive,
        'Now you try it.',
        start('Try it', 'guided', true),
        start('Watch again', 'demo'),
      );
      return;
    }
    if (run.stage === 'guided') {
      this.openSheet(
        run.drive,
        `You made it. ${lessonById(run.id).idea}`,
        start('Now on my own', 'unguided', true),
        start('Do it again', 'guided'),
      );
      return;
    }
    if (!run.clean) {
      this.openSheet(
        run.drive,
        run.drive.touched
          ? 'You made it. Now try it without touching anything.'
          : 'You made it. Now try it without hints.',
        start('Try again', 'unguided', true),
      );
      return;
    }
    const { cleanRuns } = this.progress.of(run.id, run.view);
    if (cleanRuns < RUNS_TO_PASS) {
      this.openSheet(
        run.drive,
        `Clean run, ${cleanRuns} of ${RUNS_TO_PASS}. The next one goes the other way.`,
        start('Next run', 'unguided', true),
      );
      return;
    }
    const next = LESSONS.find(
      (lesson) => lesson.id > run.id && !lesson.isDrill && (run.view === 'top' || lesson.fromSeat),
    );
    this.openSheet(
      run.drive,
      `Clean run, ${RUNS_TO_PASS} of ${RUNS_TO_PASS}. Lesson passed!`,
      ...(next
        ? [
            button(`Next: ${next.name}`, 'choice main', () =>
              this.actions.toLesson(next.id, run.view),
            ),
          ]
        : []),
      button('Menu', 'choice', this.actions.toMenu),
      start('Drive it again', 'unguided'),
    );
  }
}
