import { expect } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';

/** Fail if the rendered text shows NaN or Infinity anywhere. */
export function expectFiniteText(root: HTMLElement = document.body) {
  const text = root.textContent ?? '';
  expect(text).not.toMatch(/NaN|Infinity/);
}

/**
 * Drive a mounted demo through its controls: every option in turn, every slider to both
 * extremes and back, and every enabled button, checking the text stays finite after each.
 */
export function exerciseDemo(root: HTMLElement = document.body) {
  const scope = within(root);
  const sliders = () => scope.queryAllByRole('slider') as HTMLInputElement[];
  const pushSliders = () => {
    for (const s of sliders()) {
      const { min, max } = s;
      for (const v of [min, max, min]) {
        fireEvent.change(s, { target: { value: v } });
        expectFiniteText(root);
      }
    }
  };
  const radios = scope.queryAllByRole('radio').map((r) => r.getAttribute('aria-label') ?? r.textContent ?? '');
  for (const name of radios) {
    const radio = scope.queryAllByRole('radio').find((r) => (r.getAttribute('aria-label') ?? r.textContent ?? '') === name);
    if (!radio) continue;
    fireEvent.click(radio);
    expectFiniteText(root);
    pushSliders();
    for (const b of scope.queryAllByRole('button')) {
      if ((b as HTMLButtonElement).disabled) continue;
      fireEvent.click(b);
      expectFiniteText(root);
    }
  }
  pushSliders();
  for (const b of scope.queryAllByRole('button')) {
    if ((b as HTMLButtonElement).disabled) continue;
    fireEvent.click(b);
    expectFiniteText(root);
  }
  return screen;
}
