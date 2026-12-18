import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { OperationCounterDemo } from '@/components/Algorithms/MeasuringSpeed/OperationCounterDemo';
import { GrowthRaceDemo } from '@/components/Algorithms/MeasuringSpeed/GrowthRaceDemo';
import { FitBigODemo } from '@/components/Algorithms/MeasuringSpeed/FitBigODemo';
import { BinarySearchDemo } from '@/components/Algorithms/Searching/BinarySearchDemo';
import { BinarySearchBugsDemo } from '@/components/Algorithms/Searching/BinarySearchBugsDemo';
import { InterpolationDemo } from '@/components/Algorithms/Searching/InterpolationDemo';
import { exerciseDemo, installResizeObserver, settleUntil } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Measuring Speed demos', () => {
  it('OperationCounterDemo reports quadratic growth for all pairs', () => {
    const { container, unmount } = render(<OperationCounterDemo />);
    expect(container.textContent).toMatch(/quadratic growth/);
    exerciseDemo(container);
    unmount();
  });

  it('GrowthRaceDemo finds the crossover for a constant factor', () => {
    const { container, unmount } = render(<GrowthRaceDemo />);
    fireEvent.change(container.querySelectorAll('input[type="range"]')[1], { target: { value: '100' } });
    expect(container.textContent).toMatch(/smaller for every n beyond/);
    exerciseDemo(container);
    unmount();
  });

  it('FitBigODemo identifies n log n for merge sort', async () => {
    const { container, unmount } = render(<FitBigODemo />);
    await settleUntil(container, /Θ\(n log n\)/, 15000);
    expect(container.textContent).toMatch(/grows as Θ\(n log n\)/);
    fireEvent.click(screen.getByText('Closest pair of numbers (all pairs)'));
    await settleUntil(container, /Θ\(n²\)/, 15000);
    expect(container.textContent).toMatch(/grows as Θ\(n²\)/);
    unmount();
  }, 40000);
});

describe('Searching demos', () => {
  it('BinarySearchDemo finds the default target', () => {
    const { container, unmount } = render(<BinarySearchDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Found \d+ at position 22/);
    fireEvent.click(screen.getByText('Search for a missing value'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/is not in the list/);
    exerciseDemo(container);
    unmount();
  });

  it('BinarySearchBugsDemo catches each bug', () => {
    const { container, unmount } = render(<BinarySearchBugsDemo />);
    expect(container.textContent).toMatch(/targets loop/);
    fireEvent.click(screen.getByText('while lo < hi'));
    expect(container.textContent).toMatch(/reported missing/);
    fireEvent.click(screen.getByText('Correct'));
    expect(container.textContent).toMatch(/All 15 targets behave/);
    exerciseDemo(container);
    unmount();
  });

  it('InterpolationDemo measures both searches', () => {
    const { container, unmount } = render(<InterpolationDemo />);
    expect(container.textContent).toMatch(/close to log₂ log₂ n/);
    fireEvent.click(screen.getByText('Exponential'));
    expect(container.textContent).toMatch(/close to a linear scan/);
    unmount();
  });
});
