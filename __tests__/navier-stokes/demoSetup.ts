import { beforeAll } from 'vitest';
import { act } from '@testing-library/react';

/** jsdom has no ResizeObserver; the demos only need it to exist. */
export function stubObservers() {
  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });
}

/** Let animation frames and timers run for a while. */
export const letRun = (ms = 50) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
