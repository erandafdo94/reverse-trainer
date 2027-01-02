import {
  CAR,
  NOSE,
  TAIL,
  carCorners,
  steerAngle,
  toWorld,
  type CarState,
  type Gear,
  type Point,
  type Pose,
} from '../sim/car';
import type { LookAhead } from '../sim/lookahead';
import type { Mistake } from '../sim/mistake';
import type { Layout } from '../lessons/layout';
import { toScreen, turnedSize, worldTurn, type Camera } from './camera';

export interface TopDownScene {
  layout: Layout;
  car: CarState;
  route: readonly Pose[];
  ahead: LookAhead | null;
  /** Names her left and right, and marks the side the back swings to. */
  showSides: boolean;
  braking: boolean;
  mistake: Mistake | null;
}

export interface Insets {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const COLOURS = {
  outside: '#7d9c74',
  asphalt: '#46515c',
  joint: '#566370',
  wall: '#e4e7e4',
  wallEdge: '#9aa39f',
  paint: '#f4f6f4',
  finish: '#3fae6a',
  route: '#ffffff',
  path: '#7fe0ff',
  glass: '#2b3640',
  touch: '#ff3b30',
  swing: '#ff9f1c',
  cone: '#ff7a1a',
};
const HERS = { body: '#ffd23f', roof: '#ffe27a', edge: '#8a6a00' };
const PARKED = { body: '#a9b7c4', roof: '#c3ced8', edge: '#6c7a87' };
const LIGHTS = { head: '#fffbe0', tail: '#a3161c', brake: '#ff2d2d', reverse: '#ffffff' };
const DRIVER = { seat: '#2b3640', shirt: '#2f6fd0', skin: '#f0c29a', hair: '#3a2417' };
const CLOSE_UP = { width: 12, height: 12.5 };
/** Metres the picture shifts towards where the car is going. */
const LOOK_AHEAD = { D: 1.8, R: -2.2 };
const SLAB_METRES = 2;
const OVERVIEW_MS = 1100;
const CAMERA_SPEED = 4;
const TURN_SPEED = 14;

export class TopDownView {
  readonly canvas = document.createElement('canvas');
  private readonly ctx = this.canvas.getContext('2d')!;
  private scale = 1;
  private camera: Camera = { x: 0, y: 0, heading: 0, scale: 0 };
  private shown: Layout | null = null;
  private shownAt = 0;
  private last = 0;

  render(scene: TopDownScene, insets: Insets, now: number) {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const ratio = Math.min(2, window.devicePixelRatio);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }
    const { ctx } = this;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = COLOURS.outside;
    ctx.fillRect(0, 0, width, height);
    this.aim(scene, insets, width, height, now);

    this.drawGround(scene.layout);
    if (scene.route.length > 0) this.drawRoute(scene.route);
    this.drawObstacles(scene.layout);
    if (scene.ahead) this.drawAhead(scene.ahead, scene.car.gear);
    this.drawCar(scene.car, scene.braking);
    if (scene.showSides) this.drawSides(scene.car);
    if (scene.mistake) this.drawTouch(scene.car, scene.mistake);
    this.drawFinishPointer(scene, insets, width, height, ratio);
  }

  /** Shows the whole layout for a moment, then follows the car up close, always nose up. */
  private aim(
    { layout, car }: TopDownScene,
    insets: Insets,
    width: number,
    height: number,
    now: number,
  ) {
    const { view } = layout;
    const freeWidth = width - insets.left - insets.right;
    const freeHeight = height - insets.top - insets.bottom;
    const whole = turnedSize(view, layout.start.heading);
    const fit = Math.min(freeWidth / whole.width, freeHeight / whole.height);
    const close = Math.min(freeWidth / CLOSE_UP.width, freeHeight / CLOSE_UP.height);
    const isNew = this.shown !== layout;
    if (isNew) {
      this.shown = layout;
      this.shownAt = now;
    }

    const overview = {
      x: view.x + view.width / 2,
      y: view.y + view.height / 2,
      scale: fit,
    };
    const lead = LOOK_AHEAD[car.gear];
    const followed = {
      ...toWorld(car.pose, (NOSE + TAIL) / 2 + lead, 0),
      scale: Math.max(fit, close),
    };
    const wanted = now - this.shownAt < OVERVIEW_MS && car.speed === 0 ? overview : followed;
    const seconds = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const share = (speed: number) => (isNew ? 1 : 1 - Math.exp(-speed * seconds));
    for (const key of ['x', 'y', 'scale'] as const)
      this.camera[key] += (wanted[key] - this.camera[key]) * share(CAMERA_SPEED);
    this.camera.heading += (car.pose.heading - this.camera.heading) * share(TURN_SPEED);

    this.scale = this.camera.scale;
    this.ctx.translate(insets.left + freeWidth / 2, insets.top + freeHeight / 2);
    this.ctx.scale(this.scale, -this.scale);
    this.ctx.rotate(worldTurn(this.camera.heading));
    this.ctx.translate(-this.camera.x, -this.camera.y);
  }

  /** Points at the finish from the edge of the picture when it is out of sight. */
  private drawFinishPointer(
    { layout: { finish } }: TopDownScene,
    insets: Insets,
    width: number,
    height: number,
    ratio: number,
  ) {
    if (!finish) return;
    const { ctx } = this;
    const freeWidth = width - insets.left - insets.right;
    const freeHeight = height - insets.top - insets.bottom;
    const { x: dx, y: dy } = toScreen(this.camera, {
      x: finish.x + finish.width / 2,
      y: finish.y + finish.height / 2,
    });
    const size = turnedSize(finish, this.camera.heading);
    const shrink = Math.min(
      (freeWidth / 2 - 18) / Math.abs(dx),
      (freeHeight / 2 - 18) / Math.abs(dy),
    );
    const isInSight =
      Math.abs(dx) - (size.width / 2) * this.scale < freeWidth / 2 - 30 &&
      Math.abs(dy) - (size.height / 2) * this.scale < freeHeight / 2 - 30;
    if (isInSight) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.translate(
      insets.left + freeWidth / 2 + dx * shrink,
      insets.top + freeHeight / 2 + dy * shrink,
    );
    ctx.fillStyle = COLOURS.finish;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(Math.atan2(dy, dx));
    this.shape(
      [
        [9, 0],
        [-5, 7],
        [-5, -7],
      ],
      '#ffffff',
    );
  }

  private pixels(count: number) {
    return count / this.scale;
  }

  private drawGround({ obstacles, finish, paint }: Layout) {
    const { ctx } = this;
    const left = Math.min(...obstacles.map((o) => o.x));
    const right = Math.max(...obstacles.map((o) => o.x + o.width));
    const bottom = Math.min(...obstacles.map((o) => o.y));
    const top = Math.max(...obstacles.map((o) => o.y + o.height));
    ctx.fillStyle = COLOURS.asphalt;
    ctx.fillRect(left, bottom, right - left, top - bottom);

    // Joints in the ground, so she can see the car moving when the camera follows it.
    ctx.strokeStyle = COLOURS.joint;
    ctx.lineWidth = this.pixels(1.5);
    ctx.beginPath();
    for (let x = Math.ceil(left / SLAB_METRES) * SLAB_METRES; x < right; x += SLAB_METRES) {
      ctx.moveTo(x, bottom);
      ctx.lineTo(x, top);
    }
    for (let y = Math.ceil(bottom / SLAB_METRES) * SLAB_METRES; y < top; y += SLAB_METRES) {
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
    }
    ctx.stroke();

    if (finish) {
      ctx.fillStyle = COLOURS.finish;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(finish.x, finish.y, finish.width, finish.height);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = COLOURS.finish;
      ctx.lineWidth = this.pixels(3);
      ctx.strokeRect(finish.x, finish.y, finish.width, finish.height);
    }
    ctx.fillStyle = COLOURS.paint;
    for (const line of paint) ctx.fillRect(line.x, line.y, line.width, line.height);
  }

  private drawObstacles({ obstacles, facing }: Layout) {
    const { ctx } = this;
    for (const { kind, x, y, width, height } of obstacles) {
      if (kind === 'cone') {
        ctx.fillStyle = COLOURS.cone;
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = COLOURS.paint;
        ctx.beginPath();
        ctx.arc(x + width / 2, y + height / 2, width / 4, 0, 2 * Math.PI);
        ctx.fill();
        continue;
      }
      if (kind === 'car') {
        const axleToMiddle = (NOSE + TAIL) / 2;
        const pose = {
          x: x + width / 2 - axleToMiddle * Math.cos(facing.heading),
          y: y + height / 2 - axleToMiddle * Math.sin(facing.heading),
          heading: facing.heading,
        };
        this.inCar(pose, () => this.drawBody(PARKED));
        continue;
      }
      ctx.fillStyle = COLOURS.wall;
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = COLOURS.wallEdge;
      ctx.lineWidth = this.pixels(1);
      ctx.strokeRect(x, y, width, height);
    }
  }

  private line(points: readonly Point[]) {
    const { ctx } = this;
    ctx.beginPath();
    points.forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }

  private drawRoute(route: readonly Pose[]) {
    const { ctx } = this;
    ctx.strokeStyle = COLOURS.route;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = this.pixels(3);
    ctx.setLineDash([this.pixels(3), this.pixels(8)]);
    this.line(route.map((point) => toWorld(point, CAR.wheelbase / 2, 0)));
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  private outline(pose: Pose) {
    const { ctx } = this;
    carCorners(pose).forEach(({ x, y }, index) =>
      index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y),
    );
    ctx.closePath();
  }

  /** Two lines showing where the leading corners go, over the ground the car will cover. */
  private drawAhead({ poses, touch }: LookAhead, gear: Gear) {
    const { ctx } = this;
    ctx.beginPath();
    for (const pose of poses) this.outline(pose);
    ctx.fillStyle = COLOURS.path;
    ctx.globalAlpha = 0.16;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = COLOURS.path;
    ctx.lineWidth = this.pixels(4);
    const edge = gear === 'D' ? NOSE : TAIL;
    for (const side of [CAR.halfWidth, -CAR.halfWidth])
      this.line(poses.map((pose) => toWorld(pose, edge, side)));
    if (!touch) return;
    ctx.fillStyle = COLOURS.touch;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = this.pixels(2);
    ctx.beginPath();
    ctx.arc(touch.x, touch.y, this.pixels(9), 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }

  private inCar(pose: Pose, draw: () => void) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.heading);
    draw();
    ctx.restore();
  }

  private shape(points: readonly (readonly [ahead: number, left: number])[], colour: string) {
    const { ctx } = this;
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (const [ahead, left] of points) ctx.lineTo(ahead, left);
    ctx.closePath();
    ctx.fill();
  }

  /** A square back and a rounded nose, kept close to the box that decides what the car touches. */
  private drawBody({ body, roof, edge }: typeof HERS) {
    const { ctx } = this;
    const side = CAR.halfWidth;
    for (const sign of [1, -1]) {
      this.shape(
        [
          [1.75, sign * side],
          [1.95, sign * side],
          [1.85, sign * (side + 0.2)],
          [1.68, sign * (side + 0.2)],
        ],
        edge,
      );
    }

    ctx.fillStyle = body;
    ctx.strokeStyle = edge;
    ctx.lineWidth = this.pixels(1);
    ctx.beginPath();
    ctx.moveTo(TAIL, -side);
    ctx.lineTo(2.5, -side);
    ctx.quadraticCurveTo(NOSE - 0.05, -side, NOSE, -0.35);
    ctx.lineTo(NOSE, 0.35);
    ctx.quadraticCurveTo(NOSE - 0.05, side, 2.5, side);
    ctx.lineTo(TAIL, side);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    for (const left of [0.42, -0.42]) {
      ctx.moveTo(2.15, left * 1.25);
      ctx.lineTo(3.05, left);
    }
    ctx.stroke();

    this.shape(
      [
        [1.3, 0.6],
        [2.05, 0.74],
        [2.05, -0.74],
        [1.3, -0.6],
      ],
      COLOURS.glass,
    );
    this.shape(
      [
        [-0.3, 0.55],
        [-0.1, 0.6],
        [-0.1, -0.6],
        [-0.3, -0.55],
      ],
      COLOURS.glass,
    );
    ctx.fillStyle = roof;
    ctx.fillRect(-0.1, -0.62, 1.4, 1.24);

    for (const sign of [1, -1]) {
      this.shape(
        [
          [2.95, sign * 0.72],
          [3.24, sign * 0.52],
          [3.24, sign * 0.3],
          [3.0, sign * 0.45],
        ],
        LIGHTS.head,
      );
      ctx.fillStyle = LIGHTS.tail;
      ctx.fillRect(TAIL, sign > 0 ? 0.35 : -side, 0.17, side - 0.35);
    }
  }

  private drawCar({ pose, wheel, gear }: CarState, braking: boolean) {
    const { ctx } = this;
    this.inCar(pose, () => {
      const beam = ctx.createLinearGradient(NOSE, 0, NOSE + 2, 0);
      beam.addColorStop(0, 'rgb(255 251 224 / 0.55)');
      beam.addColorStop(1, 'rgb(255 251 224 / 0)');
      for (const sign of [1, -1]) {
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(NOSE - 0.1, sign * 0.3);
        ctx.lineTo(NOSE - 0.1, sign * 0.65);
        ctx.lineTo(NOSE + 2, sign * 1.1);
        ctx.lineTo(NOSE + 2, sign * 0.05);
        ctx.fill();
      }

      this.drawBody(HERS);
      this.drawDriver();

      if (braking) {
        ctx.fillStyle = LIGHTS.brake;
        ctx.shadowColor = LIGHTS.brake;
        ctx.shadowBlur = 14;
        ctx.fillRect(TAIL - 0.04, 0.35, 0.24, 0.5);
        ctx.fillRect(TAIL - 0.04, -0.85, 0.24, 0.5);
        ctx.shadowBlur = 0;
      }
      if (gear === 'R') {
        ctx.fillStyle = LIGHTS.reverse;
        ctx.fillRect(TAIL - 0.02, 0.32, 0.2, 0.2);
        ctx.fillRect(TAIL - 0.02, -0.52, 0.2, 0.2);
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(TAIL + 0.02, -0.21, 0.34, 0.42);
      ctx.fillStyle = '#d3202a';
      ctx.fillRect(TAIL + 0.08, 0.05, 0.22, 0.07);
      ctx.fillRect(TAIL + 0.08, -0.12, 0.07, 0.24);

      const steer = steerAngle(wheel);
      for (const side of [CAR.halfTrack, -CAR.halfTrack]) {
        this.drawTyre(0, side, 0);
        this.drawTyre(CAR.wheelbase, side, steer);
      }
    });
  }

  private drawTyre(ahead: number, left: number, angle: number) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(ahead, left);
    ctx.rotate(angle);
    ctx.fillStyle = '#14191e';
    ctx.fillRect(-0.34, -0.13, 0.68, 0.26);
    ctx.restore();
  }

  /** Seen through the roof, in the right-hand seat with hands on the wheel. */
  private drawDriver() {
    const { ctx } = this;
    const oval = (ahead: number, left: number, long: number, wide: number, colour: string) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.ellipse(ahead, left, long, wide, 0, 0, 2 * Math.PI);
      ctx.fill();
    };
    const seat = -0.32;
    ctx.fillStyle = DRIVER.seat;
    ctx.beginPath();
    ctx.roundRect(0.1, -0.62, 1.2, 0.6, 0.12);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    ctx.ellipse(1.14, seat, 0.08, 0.2, 0, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = DRIVER.shirt;
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    for (const sign of [1, -1]) {
      ctx.moveTo(0.55, seat + sign * 0.2);
      ctx.lineTo(1.08, seat + sign * 0.16);
    }
    ctx.stroke();
    oval(0.5, seat, 0.18, 0.28, DRIVER.shirt);
    oval(0.58, seat, 0.19, 0.17, DRIVER.skin);
    oval(0.52, seat, 0.17, 0.18, DRIVER.hair);
  }

  private drawSides({ pose, wheel, gear }: CarState) {
    const { ctx } = this;
    if (gear === 'R' && Math.abs(wheel) > 0.05) {
      const sign = Math.sign(wheel);
      this.inCar(pose, () => {
        ctx.strokeStyle = COLOURS.swing;
        ctx.lineWidth = this.pixels(5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(TAIL + 0.9, sign * (CAR.halfWidth + 0.12));
        ctx.lineTo(TAIL - 0.12, sign * (CAR.halfWidth + 0.12));
        ctx.lineTo(TAIL - 0.12, sign * 0.1);
        ctx.stroke();
        ctx.lineCap = 'butt';
      });
    }
    for (const [text, sign] of [
      ['LEFT', 1],
      ['RIGHT', -1],
    ] as const) {
      const { x, y } = toWorld(pose, 1.2, sign * (CAR.halfWidth + 0.35 + this.pixels(23)));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-worldTurn(this.camera.heading));
      ctx.scale(1 / this.scale, -1 / this.scale);
      ctx.fillStyle = 'rgb(23 33 43 / 0.8)';
      ctx.beginPath();
      ctx.roundRect(-23, -9, 46, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px Overpass, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 1);
      ctx.restore();
    }
  }

  private drawTouch(car: CarState, { point }: Mistake) {
    const { ctx } = this;
    this.inCar(car.pose, () => {
      ctx.fillStyle = COLOURS.touch;
      ctx.beginPath();
      ctx.arc(point.ahead, point.left, 0.28, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = COLOURS.touch;
      ctx.lineWidth = this.pixels(4);
      ctx.beginPath();
      ctx.arc(point.ahead, point.left, 0.65, 0, 2 * Math.PI);
      ctx.stroke();
    });
  }
}
