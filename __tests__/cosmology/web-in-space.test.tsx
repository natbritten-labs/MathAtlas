import React from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { WebInSpaceDemo } from '@/components/Cosmology/Web/WebInSpaceDemo';
import { exerciseDemo } from '../proofs/driveDemo';

/** The cube is drawn with WebGL alone, which is missing here: the page must say so and go on working. */
describe('the cosmic web in space without WebGL', () => {
  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(cleanup);
  it('shows a message and keeps its controls and numbers', async () => {
    const { container } = render(<WebInSpaceDemo />);
    await act(() => new Promise((r) => setTimeout(r, 60)));
    expect(container.textContent).toMatch(/WebGL/);
    exerciseDemo(container);
    expect(container.querySelectorAll('input[type=range]').length).toBeGreaterThan(1);
    expect(container.textContent).not.toMatch(/NaN|undefined|Infinity/);
  }, 60000);
});
