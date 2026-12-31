import { describe, expect, it } from 'vitest';
import { NOSE, TAIL, toWorld, travel } from '../src/sim/car';
import { toScreen, turnedSize } from '../src/view/camera';

describe('view from above', () => {
  const headings = [0, 1, Math.PI / 2, 2.5, Math.PI, -Math.PI / 2, -3, 7];

  it.each(headings)('keeps her nose up and her right on the right, heading %s', (heading) => {
    const pose = { x: 3, y: -2, heading };
    const camera = { ...pose, scale: 20 };
    const nose = toScreen(camera, toWorld(pose, NOSE, 0));
    expect(nose.x).toBeCloseTo(0);
    expect(nose.y).toBeCloseTo(-20 * NOSE);
    const right = toScreen(camera, toWorld(pose, 0, -1));
    expect(right.x).toBeCloseTo(20);
    expect(right.y).toBeCloseTo(0);
  });

  it.each(headings)('shows the back going right in reverse, wheel right, heading %s', (heading) => {
    const pose = { x: 0, y: 0, heading };
    const later = travel(pose, -1, -2);
    const back = toScreen({ ...pose, scale: 20 }, toWorld(later, TAIL, 0));
    expect(back.x).toBeGreaterThan(5);
    expect(back.y).toBeGreaterThan(0);
  });

  it('swaps width and height when the car starts facing along x', () => {
    const { width, height } = turnedSize({ width: 17, height: 12 }, 0);
    expect(width).toBeCloseTo(12);
    expect(height).toBeCloseTo(17);
  });
});
