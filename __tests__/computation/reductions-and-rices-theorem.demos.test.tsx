import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DovetailDemo } from '@/components/TheoryOfComputation/Reductions/DovetailDemo';
import { ReductionDemo } from '@/components/TheoryOfComputation/Reductions/ReductionDemo';
import { RiceDemo } from '@/components/TheoryOfComputation/Reductions/RiceDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Reductions and Rice’s Theorem demos', () => {
  it('ReductionDemo: Q prints 1 exactly when P halts', () => {
    const { container, unmount } = render(<ReductionDemo />);
    expect(container.textContent).toMatch(/P on x: halts after 517 steps/);
    expect(container.textContent).toMatch(/Q on blank input: halts, printing “1”/);
    fireEvent.click(screen.getByText('Loops if x is even'));
    expect(container.textContent).not.toMatch(/printing “1”/);
    fireEvent.click(screen.getByText('Do two programs agree?'));
    fireEvent.click(screen.getByText('Doubles x'));
    expect(container.textContent).not.toMatch(/NaN/);
    exerciseDemo(container);
    unmount();
  });

  it('RiceDemo: R has the property exactly when P halts', () => {
    const { container, unmount } = render(<RiceDemo />);
    expect(container.textContent).toMatch(/R has the property “computes doubling”/);
    fireEvent.click(screen.getByText('Climbs for ever, x = 0'));
    expect(container.textContent).not.toMatch(/R has the property/);
    exerciseDemo(container);
    unmount();
  });

  it('DovetailDemo lists halting programs stage by stage', () => {
    const { container, unmount } = render(<DovetailDemo />);
    fireEvent.click(screen.getByText('100 stages'));
    expect(container.textContent).toMatch(/100Stage/);
    expect(container.textContent).not.toMatch(/none yet/);
    fireEvent.click(screen.getByText('Reset'));
    expect(container.textContent).toMatch(/0Stage/);
    exerciseDemo(container);
    unmount();
  });
});
