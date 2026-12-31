import { describe, expect, it } from 'vitest';
import {
  CAR,
  STEP_SECONDS,
  nextSpeed,
  toWorld,
  travel,
  type Pedals,
  type Pose,
} from '../src/sim/car';

const START: Pose = { x: 0, y: 0, heading: 0 };

function distanceToStop(pedals: Pedals) {
  let speed = 5 / 3.6;
  let distance = 0;
  while (speed > 0) {
    speed = nextSpeed(speed, pedals, STEP_SECONDS);
    distance += speed * STEP_SECONDS;
  }
  return distance;
}

describe('car movement', () => {
  it('turns a full-lock circle with the outer front wheel 5 m from the centre', () => {
    const halfCircle = travel(START, 1, (Math.PI * CAR.wheelbase) / Math.tan(CAR.maxSteer));
    const outerWheelAtStart = toWorld(START, CAR.wheelbase, -CAR.halfTrack);
    const outerWheelOpposite = toWorld(halfCircle, CAR.wheelbase, -CAR.halfTrack);
    const diameter = Math.hypot(
      outerWheelAtStart.x - outerWheelOpposite.x,
      outerWheelAtStart.y - outerWheelOpposite.y,
    );
    expect(Math.abs(diameter / 2 - 5)).toBeLessThan(0.1);
  });

  it('returns to the start when it drives out and reverses the same distance', () => {
    const back = travel(travel(START, 0.7, 6), 0.7, -6);
    expect(back.x).toBeCloseTo(0, 6);
    expect(back.y).toBeCloseTo(0, 6);
    expect(back.heading).toBeCloseTo(0, 6);
  });

  it('curves left going forward with the wheel turned left', () => {
    const pose = travel(START, 1, 3);
    expect(pose.y).toBeGreaterThan(0.5);
    expect(pose.heading).toBeGreaterThan(0);
  });

  it('sends the back left and the nose right when reversing with the wheel turned left', () => {
    const pose = travel(START, 1, -2);
    expect(toWorld(pose, -0.7, 0).y).toBeGreaterThan(0.3);
    expect(pose.heading).toBeLessThan(0);
    expect(toWorld(pose, 3.3, -0.85).y).toBeLessThan(-0.85);
  });

  it('keeps the back wheels on a tighter curve than the front wheels', () => {
    const centreY = CAR.wheelbase / Math.tan(CAR.maxSteer);
    const pose = travel(START, 1, 3);
    const back = Math.hypot(pose.x, pose.y - centreY);
    const front = toWorld(pose, CAR.wheelbase, 0);
    expect(back).toBeLessThan(Math.hypot(front.x, front.y - centreY));
  });

  it.each([5, -5])('goes straight with the wheel centred over %d m', (distance) => {
    expect(travel(START, 0, distance)).toEqual({ x: distance, y: 0, heading: 0 });
  });

  it('reaches at most 5 km/h', () => {
    let speed = 0;
    for (let i = 0; i < 1200; i++)
      speed = nextSpeed(speed, { gas: true, brake: false }, STEP_SECONDS);
    expect(speed * 3.6).toBeCloseTo(5, 6);
  });

  it('rolls to a stop within 1 m and brakes within 0.3 m', () => {
    expect(distanceToStop({ gas: false, brake: false })).toBeLessThan(1);
    expect(distanceToStop({ gas: false, brake: true })).toBeLessThan(0.3);
  });

  it('lets the brake win over the gas', () => {
    expect(nextSpeed(1, { gas: true, brake: true }, STEP_SECONDS)).toBeLessThan(1);
  });
});
