import type { CarState } from '../sim/car';
import { el } from './dom';

const WHEEL_SVG = `
<svg viewBox="-60 -60 120 120" aria-hidden="true">
  <path class="gauge-track" d="M -40.3 -40.3 A 57 57 0 0 1 40.3 -40.3" />
  <circle class="gauge-dot" cx="0" cy="-57" r="3.5" />
  <g class="rim">
    <circle r="43" class="rim-ring" />
    <path class="rim-spokes" d="M -39 3 H 39 M 0 4 V 39" />
    <circle r="12" class="rim-hub" />
    <rect x="-4" y="-49" width="8" height="12" rx="1.5" class="rim-top" />
  </g>
</svg>`;
const GAUGE_DEGREES = 45;
const DEAD_CENTRE = 0.12;
const NEARLY_STRAIGHT = 0.04;

type Action = 'forward' | 'back' | 'left' | 'right' | 'stop';

const KEYS: Record<string, Action> = {
  ArrowUp: 'forward',
  KeyW: 'forward',
  ArrowDown: 'back',
  KeyS: 'back',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'stop',
};

function holdButton(label: string, arrow: string, className: string) {
  return el(
    'button',
    { type: 'button', class: `hold ${className}`, 'aria-label': label },
    el('span', { class: 'arrow', 'aria-hidden': 'true' }, arrow),
    ...(className.startsWith('go') ? [label] : []),
  );
}

/** The steering wheel and the forward and back buttons, for touch, mouse and arrow keys. */
export class ControlPanel {
  readonly wheel = el('div', {
    class: 'wheel',
    role: 'slider',
    'aria-label': 'Steering wheel, drag to turn',
    'aria-valuemin': '-100',
    'aria-valuemax': '100',
  });
  private readonly buttons = {
    forward: holdButton('Forward', '↑', 'go-forward'),
    back: holdButton('Back', '↓', 'go-back'),
    left: holdButton('Turn left', '←', 'steer'),
    right: holdButton('Turn right', '→', 'steer'),
  };
  readonly feet = el('div', { class: 'feet' }, this.buttons.forward, this.buttons.back);
  readonly steering = el(
    'div',
    { class: 'steering' },
    this.wheel,
    el('div', { class: 'steer-keys' }, this.buttons.left, this.buttons.right),
  );
  private readonly held = new Set<string>();
  private readonly listeners = new AbortController();
  private enabled = true;

  constructor(private readonly onWheel: (change: number) => void) {
    this.wheel.innerHTML = WHEEL_SVG;
    this.listenToWheel();
    for (const name of ['forward', 'back', 'left', 'right'] as const) this.listenToButton(name);
    this.listenToKeys();
  }

  /** 1 is forward, -1 is back, 0 is stop. */
  get direction(): number {
    if (this.isHeld('stop')) return 0;
    return Number(this.isHeld('forward')) - Number(this.isHeld('back'));
  }

  /** 1 is left, -1 is right, 0 is neither. */
  get side(): number {
    return Number(this.isHeld('left')) - Number(this.isHeld('right'));
  }

  show({ wheel, gear, speed }: CarState) {
    const { style } = this.wheel;
    style.setProperty('--turn', `${-wheel * 360}deg`);
    style.setProperty('--gauge', `${-wheel * GAUGE_DEGREES}deg`);
    this.wheel.setAttribute('aria-valuenow', String(Math.round(-wheel * 100)));
    this.wheel.setAttribute(
      'aria-valuetext',
      Math.abs(wheel) < 0.01
        ? 'Straight'
        : `${Math.round(Math.abs(wheel) * 100)}% ${wheel > 0 ? 'left' : 'right'}`,
    );

    const { forward, back, left, right } = this.buttons;
    forward.classList.toggle('held', speed > 0 && gear === 'D');
    back.classList.toggle('held', speed > 0 && gear === 'R');
    left.classList.toggle('held', this.side > 0);
    right.classList.toggle('held', this.side < 0);
  }

  setEnabled(enabled: boolean) {
    if (enabled === this.enabled) return;
    this.enabled = enabled;
    this.steering.inert = !enabled;
    this.feet.inert = !enabled;
    if (!enabled) this.release();
  }

  release() {
    this.held.clear();
  }

  dispose() {
    this.listeners.abort();
  }

  private isHeld(action: Action) {
    if (this.held.has(action)) return true;
    return [...this.held].some((code) => KEYS[code] === action);
  }

  private listenToWheel() {
    let pointer: number | null = null;
    let last = 0;
    const position = (event: PointerEvent) => {
      const box = this.wheel.getBoundingClientRect();
      const x = event.clientX - box.x - box.width / 2;
      const y = event.clientY - box.y - box.height / 2;
      return { angle: Math.atan2(-y, x), away: Math.hypot(x, y) / box.width };
    };
    this.wheel.addEventListener('pointerdown', (event) => {
      if (pointer !== null) return;
      pointer = event.pointerId;
      this.wheel.setPointerCapture(pointer);
      last = position(event).angle;
    });
    this.wheel.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointer) return;
      const { angle, away } = position(event);
      // Near the hub a tiny finger movement is a huge turn.
      if (away > DEAD_CENTRE) {
        const change = Math.atan2(Math.sin(angle - last), Math.cos(angle - last));
        this.onWheel(change / (2 * Math.PI));
      }
      last = angle;
    });
    this.wheel.addEventListener('lostpointercapture', (event) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      const wheel = -Number(this.wheel.getAttribute('aria-valuenow')) / 100;
      if (Math.abs(wheel) < NEARLY_STRAIGHT) this.onWheel(-wheel);
    });
  }

  private listenToButton(name: keyof typeof this.buttons) {
    const node = this.buttons[name];
    node.addEventListener('pointerdown', (event) => {
      if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
      this.held.add(name);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const)
      node.addEventListener(type, () => this.held.delete(name));
    node.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  private listenToKeys() {
    const { signal } = this.listeners;
    window.addEventListener(
      'keydown',
      (event) => {
        if (!this.enabled || event.metaKey || event.ctrlKey || event.altKey) return;
        if (!(event.code in KEYS)) return;
        event.preventDefault();
        // A key still down after a touch must be pressed again, so the car never leaps off.
        if (!event.repeat) this.held.add(event.code);
      },
      { signal },
    );
    window.addEventListener('keyup', (event) => this.held.delete(event.code), { signal });
    window.addEventListener('blur', () => this.release(), { signal });
    document.addEventListener('visibilitychange', () => document.hidden && this.release(), {
      signal,
    });
  }
}
