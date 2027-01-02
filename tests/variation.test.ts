import { expect, it } from 'vitest';
import { buildLayout } from '../src/lessons/layout';
import { LESSONS } from '../src/lessons/lessons';
import { planRoute } from '../src/lessons/route';
import { varyLayout } from '../src/lessons/variation';
import { driveMoves } from '../src/session/demo';
import { Drive } from '../src/session/drive';
import { seeded } from './helpers';

const TRIES = 25;

it.each(LESSONS)('remembered moves often fail in lesson $id', ({ id }) => {
  const random = seeded(id);
  const usual = buildLayout(id, false);
  const remembered = planRoute(id, usual, usual.start)!;
  let failed = 0;
  for (let i = 0; i < TRIES; i++) {
    const drive = new Drive(varyLayout(id, false, false, random));
    driveMoves(drive, remembered);
    if (!drive.complete) failed++;
  }
  expect(failed / TRIES).toBeGreaterThanOrEqual(0.4);
});
