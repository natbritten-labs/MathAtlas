import React from 'react';
import { expect } from 'vitest';
import { fireEvent, render } from '@testing-library/react';

/**
 * Helpers that drive a mounted demo through its controls and check that nothing on screen or in
 * the drawing becomes NaN or infinite. Controls are found with plain selectors rather than role
 * queries: SVG shapes with role="button" make role queries slow, and only real controls matter.
 */

const RADIOS = 'input[type="radio"], [role="radio"]';
const SLIDERS = 'input[type="range"]';
const BUTTONS = 'button';
const TEXT_INPUTS = 'input[type="text"], input[type="number"], input:not([type]), textarea';

const all = <T extends HTMLElement>(root: HTMLElement, selector: string) => Array.from(root.querySelectorAll<T>(selector));

/** No number in the text or the markup (SVG coordinates included) may be NaN or infinite. */
export function expectFinite(root: HTMLElement = document.body) {
  expect(root.textContent ?? '').not.toMatch(/NaN|Infinity/);
  expect(root.innerHTML).not.toMatch(/NaN|Infinity/);
}

/** Every slider to its minimum and maximum and back, checking after each move. */
export function driveSliders(root: HTMLElement) {
  const count = all(root, SLIDERS).length;
  for (let k = 0; k < count; k++) {
    const slider = all<HTMLInputElement>(root, SLIDERS)[k];
    if (!slider) continue;
    for (const value of [slider.min, slider.max, slider.min]) {
      fireEvent.change(slider, { target: { value } });
      expectFinite(root);
    }
  }
}

/** Click every option of every option group in turn, driving the sliders under each. */
export function driveOptions(root: HTMLElement, sliders = true) {
  const count = all(root, RADIOS).length;
  for (let i = 0; i < count; i++) {
    const radio = all(root, RADIOS)[i];
    if (!radio) continue;
    fireEvent.click(radio);
    expectFinite(root);
    if (sliders) driveSliders(root);
  }
}

/** Click every enabled button (whose label matches `name`, if given), a few rounds over. */
export function pressButtons(root: HTMLElement, name?: RegExp, rounds = 2) {
  for (let r = 0; r < rounds; r++) {
    const count = all(root, BUTTONS).length;
    for (let i = 0; i < Math.min(count, 80); i++) {
      const b = all<HTMLButtonElement>(root, BUTTONS)[i];
      if (!b || b.disabled) continue;
      if (name && !name.test(b.textContent || b.getAttribute('aria-label') || '')) continue;
      fireEvent.click(b);
      expectFinite(root);
    }
  }
}

/**
 * Type each value into every text or number input in turn, checking after each. The defaults
 * include empty, malformed, negative, huge and non-numeric entries, which a demo must reject
 * gracefully rather than crash or print NaN.
 */
export const AWKWARD_INPUTS = ['', ' ', '0', '-1', '1e9', '99999999999999999999', 'abc', '1/0', '()', '√2', '3.5', '-0'];

export function typeIntoInputs(root: HTMLElement, values: readonly string[] = AWKWARD_INPUTS) {
  const count = all(root, TEXT_INPUTS).length;
  for (let k = 0; k < count; k++) {
    for (const value of values) {
      const input = all<HTMLInputElement>(root, TEXT_INPUTS)[k];
      if (!input) continue;
      fireEvent.change(input, { target: { value } });
      expectFinite(root);
    }
  }
}

/** Every option with its sliders, every button twice, then every slider once more. */
export function exerciseDemo(root: HTMLElement = document.body) {
  expectFinite(root);
  driveOptions(root);
  pressButtons(root);
  driveSliders(root);
  typeIntoInputs(root);
}

/** Mount a demo, exercise all its controls, and unmount it. */
export function exerciseComponent(Demo: React.ComponentType) {
  const { container, unmount } = render(<Demo />);
  exerciseDemo(container);
  unmount();
}
