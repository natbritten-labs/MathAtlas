import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, describe, it } from 'vitest';
import { loadLibrary } from '@/lib/proof-assistants/mathlib';
import { exerciseComponent } from '../proofs/driveDemo';
import { DEMOS, loadDemo } from './demos';

// With the Mathlib data at hand, its demos draw at once and their controls are exercised too.
beforeAll(async () => void (await loadLibrary()));
afterEach(cleanup);

// Three files, so that the parts run side by side.
describe('every demo survives every control', () => {
  it.each(DEMOS.filter((_, i) => i % 3 === 1))('%s/%s', async (folder, name) => exerciseComponent(await loadDemo(folder, name)), 60_000);
});
