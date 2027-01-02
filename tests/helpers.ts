import { expect, it } from 'vitest';
import { LESSONS } from '../src/lessons/lessons';
import { varyLayout } from '../src/lessons/variation';
import type { LessonId } from '../src/lessons/layout';
import { planRoute } from '../src/lessons/route';
import { driveMoves } from '../src/session/demo';
import { Drive } from '../src/session/drive';

export function driveRoute(id: LessonId, drive: Drive): number {
  const route = planRoute(id, drive.layout, drive.car.pose);
  if (!route) throw new Error(`No route for lesson ${id}`);
  return driveMoves(drive, route);
}

export function memoryStorage(initial: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(initial));
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

/** The same numbers on every test run (mulberry32). */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** In two test files, so they run side by side. */
export function testVariation(guided: boolean, tries = 25) {
  it.each(LESSONS)(
    'can always be finished and is rarely the same, lesson $id',
    ({ id }) => {
      const random = seeded(id);
      const starts = new Set<string>();
      for (let i = 0; i < tries; i++) {
        const drive = new Drive(varyLayout(id, guided, i % 2 === 1, random));
        starts.add(JSON.stringify(drive.layout.start));
        driveRoute(id, drive);
        expect(drive.mistake, `try ${i}`).toBeNull();
        expect(drive.complete, `try ${i}`).toBe(true);
      }
      expect(starts.size).toBeGreaterThan(tries * 0.9);
    },
    30_000,
  );
}
