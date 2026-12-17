import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FiveModelsDemo } from '@/components/TheoryOfComputation/ChurchTuring/FiveModelsDemo';
import { MuRecursionDemo } from '@/components/TheoryOfComputation/ChurchTuring/MuRecursionDemo';
import { TwoCounterDemo } from '@/components/TheoryOfComputation/ChurchTuring/TwoCounterDemo';
import { exerciseDemo, installResizeObserver, settleUntil } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Church–Turing Thesis demos', () => {
  it('FiveModelsDemo has all five models agree on 2 × 3', async () => {
    const { container, unmount } = render(<FiveModelsDemo />);
    expect(container.textContent).toMatch(/Four models agree already: 2 × 3 = 6/);
    await settleUntil(container, /All five/i, 8000);
    expect(container.textContent).toMatch(/All five/i);
    unmount();
  }, 15000);

  it('FiveModelsDemo survives every control with a small two-counter cap', () => {
    const { container, unmount } = render(<FiveModelsDemo twoCounterCap={20000} />);
    exerciseDemo(container);
    unmount();
  });

  it('TwoCounterDemo decodes a + b from the packed number', async () => {
    const { container, unmount } = render(<TwoCounterDemo chartN={2} />);
    expect(container.textContent).toMatch(/x = 2³ · 3² = 72/);
    fireEvent.click(screen.getByText('Run'));
    await settleUntil(container, /= 5\b/, 5000);
    expect(container.textContent).toMatch(/= 5\b/);
    unmount();
    const small = render(<TwoCounterDemo cap={5000} chartN={1} />);
    exerciseDemo(small.container);
    small.unmount();
  });

  it('MuRecursionDemo evaluates isqrt by minimisation and caps a μ that never succeeds', () => {
    const { container, unmount } = render(<MuRecursionDemo />);
    expect(container.textContent).toMatch(/isqrt\(50\) = 7/);
    fireEvent.click(screen.getByText('fact'));
    expect(container.textContent).toMatch(/fact\(\d+\) = \d+/);
    fireEvent.click(screen.getByText('never'));
    expect(container.textContent).toMatch(/never/);
    const defs = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.change(defs, { target: { value: 'f(x) = g(' } });
    expect(container.textContent).toMatch(/line 1/i);
    exerciseDemo(container);
    unmount();
  });
});
