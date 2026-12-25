import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { exerciseDemo } from '../proofs/driveDemo';
import { DEMOS, loadDemo, stubBrowser } from './demos';

/** Even when the browser gives no canvas of any kind, the controls and the counts go on working. */
describe('surfaces without a canvas', () => {
  beforeAll(() => stubBrowser({ graphics: false }));
  afterEach(cleanup);
  it.each(DEMOS.filter(([folder]) => folder === 'Surfaces' || folder === 'Lines'))('%s/%s', async (folder, name) => {
    const Demo = await loadDemo(folder, name);
    const { container } = render(<Demo />);
    exerciseDemo(container);
    expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
  }, 120_000);
});
