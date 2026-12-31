import { describe, expect, it } from 'vitest';
import { mirrorSees } from '../src/view/mirrors';

const POSE = { x: 0, y: 0, heading: 0 };

describe('mirrors', () => {
  it('shows something behind on the left in the left and centre mirrors only', () => {
    const point = { x: -6, y: 2.2 };
    expect(mirrorSees('left', POSE, point)).toBe(true);
    expect(mirrorSees('centre', POSE, point)).toBe(true);
    expect(mirrorSees('right', POSE, point)).toBe(false);
  });

  it('shows something behind on the right in the right and centre mirrors only', () => {
    const point = { x: -6, y: -2.2 };
    expect(mirrorSees('right', POSE, point)).toBe(true);
    expect(mirrorSees('centre', POSE, point)).toBe(true);
    expect(mirrorSees('left', POSE, point)).toBe(false);
  });

  it("shows the car's own back corner in each door mirror", () => {
    expect(mirrorSees('left', POSE, { x: -0.7, y: 0.85 })).toBe(true);
    expect(mirrorSees('right', POSE, { x: -0.7, y: -0.85 })).toBe(true);
  });
});
