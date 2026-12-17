import { act } from '@testing-library/react';

/**
 * The shared helper for the Theory of Computation demo tests: the generic drivers from
 * __tests__/proofs/driveDemo, a ResizeObserver stand-in for jsdom, and a way to let chunked runs
 * (setTimeout loops) make progress.
 */
export { exerciseDemo, expectFinite, typeIntoInputs } from '../proofs/driveDemo';

export function installResizeObserver() {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

/** Let timers run for `ms` milliseconds inside act(). */
const settle = (ms = 30) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

/**
 * Keep settling until the text matches or the time runs out. The budget is wall-clock time, so a
 * busy machine cannot stretch it. A search that never pauses can still hold one act() open (act
 * waits for its updates to stop), so for those use runSlicesUntil with fake timers instead.
 */
export async function settleUntil(root: HTMLElement, pattern: RegExp, maxMs = 5000) {
  const end = Date.now() + maxMs;
  while (Date.now() < end && !pattern.test(root.textContent ?? '')) await settle(50);
}

/**
 * With `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })` (Date stays real, so
 * useChunkLoop's time slices still end), run one chunk-loop slice at a time until the text matches.
 */
export function runSlicesUntil(root: HTMLElement, pattern: RegExp, advance: () => void, maxSlices = 500) {
  for (let i = 0; i < maxSlices && !pattern.test(root.textContent ?? ''); i++) act(() => advance());
}
