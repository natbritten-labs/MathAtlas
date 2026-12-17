import { act, fireEvent } from '@testing-library/react';
import { expect } from 'vitest';

/**
 * The shared helper for the How Computers Work demo tests: the generic drivers from
 * __tests__/proofs/driveDemo, a ResizeObserver stand-in for jsdom, a way to let chunked runs
 * (useChunkLoop) make progress, and a variant of the finite-number check for the floating-point
 * lesson, where NaN and Infinity are legitimate values on screen.
 */
export { exerciseDemo, expectFinite, typeIntoInputs, pressButtons } from '../proofs/driveDemo';

export function installResizeObserver() {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  // useInView (used by the chunked runners) treats a missing IntersectionObserver as visible.
}

/** Let timers run for `ms` milliseconds inside act(). */
export const settle = (ms = 30) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

/** Keep settling until the text matches or the time runs out. */
export async function settleUntil(root: HTMLElement, pattern: RegExp, maxMs = 5000) {
  const end = Date.now() + maxMs;
  while (Date.now() < end && !pattern.test(root.textContent ?? '')) await settle(50);
}

/**
 * Like expectFinite, but text may name IEEE 754's special values: only the drawing (SVG and
 * style attributes) must be free of NaN and Infinity, and text outside elements marked
 * data-ieee-special must be too.
 */
export function expectFiniteDrawing(root: HTMLElement) {
  const clone = root.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[data-ieee-special]').forEach((el) => el.remove());
  expect(clone.textContent ?? '').not.toMatch(/NaN|Infinity/);
  const attrs = [...root.querySelectorAll('*')].flatMap((el) => [...el.attributes].filter((a) => a.name !== 'value' && a.name !== 'aria-label' && a.name !== 'title').map((a) => a.value));
  expect(attrs.join(' ')).not.toMatch(/NaN|Infinity/);
}

/** exerciseDemo for demos that show NaN or ∞ on purpose: the same drivers, checking the drawing instead of all text. */
export function exerciseDemoAllowingSpecials(root: HTMLElement) {
  const all = <T extends HTMLElement>(sel: string) => Array.from(root.querySelectorAll<T>(sel));
  const check = () => expectFiniteDrawing(root);
  check();
  const sliders = () => {
    for (let k = 0; k < all('input[type="range"]').length; k++) {
      const s = all<HTMLInputElement>('input[type="range"]')[k];
      if (!s) continue;
      for (const value of [s.min, s.max, s.min]) {
        fireEvent.change(s, { target: { value } });
        check();
      }
    }
  };
  for (let i = 0; i < all('[role="radio"], input[type="radio"]').length; i++) {
    const r = all('[role="radio"], input[type="radio"]')[i];
    if (!r) continue;
    fireEvent.click(r);
    check();
    sliders();
  }
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < Math.min(all('button').length, 80); i++) {
      const b = all<HTMLButtonElement>('button')[i];
      if (!b || b.disabled) continue;
      fireEvent.click(b);
      check();
    }
  }
  sliders();
  const AWKWARD = ['', ' ', '0', '-1', '1e9', '99999999999999999999', 'abc', '1/0', '()', '√2', '3.5', '-0', 'nan', 'inf', '1e-400'];
  for (let k = 0; k < all('input[type="text"], input:not([type]), textarea').length; k++) {
    for (const value of AWKWARD) {
      const input = all<HTMLInputElement>('input[type="text"], input:not([type]), textarea')[k];
      if (!input) continue;
      fireEvent.change(input, { target: { value } });
      check();
    }
  }
}
