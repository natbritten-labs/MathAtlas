import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BiasVarianceDemo } from '@/components/MachineLearning/Overfitting/BiasVarianceDemo';
import { RidgeCvDemo } from '@/components/MachineLearning/Overfitting/RidgeCvDemo';
import { DoubleDescentDemo } from '@/components/MachineLearning/Overfitting/DoubleDescentDemo';
import { exerciseDemo, installStubs } from './demoHelpers';

beforeAll(installStubs);

// Exercising every control re-renders the whole demo many times; on a busy CI runner that
// has taken more than 25 s.
const HEAVY_DEMO_TIMEOUT = 90_000;

describe('Overfitting and Generalisation demos', () => {
  it('BiasVarianceDemo splits the error', () => {
    const { container, unmount } = render(<BiasVarianceDemo />);
    fireEvent.change(container.querySelectorAll('input[type="range"]')[0], { target: { value: '0' } });
    expect(container.textContent).toMatch(/too stiff/);
    exerciseDemo(container);
    unmount();
  });

  it('RidgeCvDemo picks λ by cross-validation', () => {
    const { container, unmount } = render(<RidgeCvDemo />);
    fireEvent.click(screen.getByText('Use the cross-validated λ'));
    expect(container.textContent).toMatch(/cross-validation&apos;s choice|cross-validation’s choice|This is cross-validation/);
    exerciseDemo(container);
    unmount();
  });

  it('DoubleDescentDemo shows the peak at p = n', () => {
    const { container, unmount } = render(<DoubleDescentDemo />);
    expect(container.textContent).toMatch(/Around p = n = 20/);
    exerciseDemo(container);
    unmount();
  }, HEAVY_DEMO_TIMEOUT);
});
