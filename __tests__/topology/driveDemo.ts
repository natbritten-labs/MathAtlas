import { expect } from 'vitest';
import { fireEvent, within } from '@testing-library/react';

/** No number on screen or in the drawing may be NaN or infinite. */
export function expectFinite(container: HTMLElement) {
  expect(container.textContent ?? '').not.toMatch(/NaN|Infinity/);
  expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
}

/** Every slider to its minimum and maximum, checking the output each time. */
export function driveSliders(container: HTMLElement) {
  for (const slider of within(container).queryAllByRole('slider') as HTMLInputElement[]) {
    for (const value of [slider.min, slider.max, slider.min]) {
      fireEvent.change(slider, { target: { value } });
      expectFinite(container);
    }
  }
}

/** Click every option of every option group in turn, driving the sliders under each. */
export function driveOptions(container: HTMLElement, sliders = true) {
  const count = within(container).queryAllByRole('radio').length;
  for (let i = 0; i < count; i++) {
    const radios = within(container).queryAllByRole('radio');
    if (!radios[i]) continue;
    fireEvent.click(radios[i]);
    expectFinite(container);
    if (sliders) driveSliders(container);
  }
}

/** Click every enabled button whose name matches, a few times over. */
export function pressButtons(container: HTMLElement, name?: RegExp, rounds = 2) {
  for (let r = 0; r < rounds; r++) {
    const buttons = within(container)
      .queryAllByRole('button')
      .filter((b) => !(b as HTMLButtonElement).disabled && (!name || name.test(b.textContent ?? b.getAttribute('aria-label') ?? '')));
    for (const b of buttons.slice(0, 80)) {
      fireEvent.click(b);
      expectFinite(container);
    }
  }
}
