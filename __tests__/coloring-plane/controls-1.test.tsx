import { cleanup } from '@testing-library/react';
import { afterEach, describe, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { DEMOS, loadDemo } from './demos';

afterEach(cleanup);

// Three files, so that the parts run side by side.
describe('every demo survives every control', () => {
  it.each(DEMOS.filter((_, i) => i % 3 === 1))('%s/%s', async (folder, name) => exerciseComponent(await loadDemo(folder, name)), 60_000);
});
