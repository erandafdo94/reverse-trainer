import type { LessonId } from '../src/lessons/layout';
import { planRoute } from '../src/lessons/route';
import { driveMoves } from '../src/session/demo';
import type { Drive } from '../src/session/drive';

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
