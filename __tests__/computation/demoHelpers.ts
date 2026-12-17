import { act } from '@testing-library/react';

/**
 * The shared helper for the Theory of Computation demo tests: the generic drivers from
 * __tests__/proofs/driveDemo, a ResizeObserver stand-in for jsdom, and a way to let chunked runs
 * (setTimeout loops) make progress.
 */
export { exerciseDemo, expectFinite, pressButtons, typeIntoInputs, driveOptions } from '../proofs/driveDemo';

export function installResizeObserver() {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

/** Let timers run for `ms` milliseconds inside act(). */
export const settle = (ms = 30) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

/** Keep settling until the text matches or the time runs out. */
export async function settleUntil(root: HTMLElement, pattern: RegExp, maxMs = 5000) {
  for (let t = 0; t < maxMs && !pattern.test(root.textContent ?? ''); t += 50) await settle(50);
}
