import { act } from '@testing-library/react';

/**
 * Shared setup for the Machine Learning demo tests: a ResizeObserver and a canvas context for
 * jsdom (the Fourier tests' stand-ins), and a way to let training loops run for a while.
 */
export { exerciseDemo, typeIntoInputs } from '../proofs/driveDemo';
import { installBrowserStubs } from '../fourier/driveDemo';

export function installStubs() {
  installBrowserStubs();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

/** Let animation frames and timers run for `ms` milliseconds inside act(). */
export const settle = (ms = 100) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
