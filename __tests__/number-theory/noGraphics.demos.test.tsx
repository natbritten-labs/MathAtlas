import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { DEMOS, loadDemo } from './demos';

/** Without a canvas the pictures are missing, but the words, figures and controls must still work. */
describe('every demo without graphics or workers', () => {
  beforeAll(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });
    vi.stubGlobal('Worker', class {
      constructor() { throw new Error('no workers here'); }
    });
  });
  afterAll(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  afterEach(cleanup);
  it.each(DEMOS)('%s/%s', async (folder, name) => {
    const Demo = await loadDemo(folder, name);
    const { container } = render(<Demo />);
    expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
    expect((container.textContent ?? '').length).toBeGreaterThan(80);
  }, 30_000);
});
