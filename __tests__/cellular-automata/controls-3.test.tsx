import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, describe, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { pretendCanvas } from './canvas';
import { DEMOS, loadDemo } from './demos';

beforeAll(() => pretendCanvas());
afterEach(cleanup);

// Four files, so that the parts run side by side.
describe('every demo survives every control', () => {
  it.each(DEMOS.filter((_, i) => i % 4 === 3))('%s/%s', async (folder, name) => exerciseComponent(await loadDemo(folder, name)), 60_000);
});
