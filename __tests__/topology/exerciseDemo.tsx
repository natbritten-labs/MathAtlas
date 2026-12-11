import React from 'react';
import { expect } from 'vitest';
import { fireEvent, render } from '@testing-library/react';

/**
 * Mount a demo and push every control: each option, each button (twice), each slider to both ends.
 * After every step the rendered text must not show NaN or Infinity.
 */
export function exerciseDemo(Demo: React.ComponentType) {
  const { container, unmount } = render(<Demo />);
  const clean = () => {
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/NaN|Infinity/);
  };
  clean();
  // Plain selectors, not role queries: SVG edges with role="button" make role queries slow, and only real controls matter here.
  const SELECTORS: Record<string, string> = {
    radio: 'input[type="radio"], [role="radio"]',
    slider: 'input[type="range"]',
    button: 'button',
  };
  const all = (role: string) => Array.from(container.querySelectorAll<HTMLElement>(SELECTORS[role]));
  const count = (role: string) => all(role).length;
  for (let i = 0; i < count('radio'); i++) {
    const radios = all('radio');
    if (!radios[i]) continue;
    fireEvent.click(radios[i]);
    clean();
    for (let k = 0; k < count('slider'); k++) {
      const slider = all('slider')[k] as HTMLInputElement | undefined;
      if (!slider) continue;
      for (const v of [slider.min, slider.max, slider.min]) {
        fireEvent.change(slider, { target: { value: v } });
        clean();
      }
    }
  }
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < count('button'); i++) {
      const b = all('button')[i] as HTMLButtonElement | undefined;
      if (!b || b.disabled) continue;
      fireEvent.click(b);
      clean();
    }
  }
  for (let k = 0; k < count('slider'); k++) {
    const slider = all('slider')[k] as HTMLInputElement | undefined;
    if (!slider) continue;
    for (const v of [slider.max, slider.min]) {
      fireEvent.change(slider, { target: { value: v } });
      clean();
    }
  }
  unmount();
}
