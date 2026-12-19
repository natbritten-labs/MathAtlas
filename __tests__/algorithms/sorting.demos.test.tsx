import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SortStepper } from '@/components/Algorithms/shared/SortStepper';
import { InputShapeDemo } from '@/components/Algorithms/SimpleSorts/InputShapeDemo';
import { InversionsDemo } from '@/components/Algorithms/SimpleSorts/InversionsDemo';
import { MergeTreeDemo } from '@/components/Algorithms/MergeQuick/MergeTreeDemo';
import { SortRaceDemo } from '@/components/Algorithms/MergeQuick/SortRaceDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('sorting demos', () => {
  it('SortStepper sorts with every algorithm and option', () => {
    const { container, unmount } = render(<SortStepper algorithms={['insertion', 'selection', 'bubble', 'merge', 'quick']} initial="insertion" quickControls />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Sorted with \d+ comparisons/);
    fireEvent.click(screen.getByText('Quicksort'));
    fireEvent.click(screen.getByText('Sorted'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Sorted with 120 comparisons/);
    exerciseDemo(container);
    unmount();
  });

  it('InputShapeDemo explains sorted input', () => {
    const { container, unmount } = render(<InputShapeDemo />);
    expect(container.textContent).toMatch(/never notices the list is already in order/);
    exerciseDemo(container);
    unmount();
  });

  it('InversionsDemo removes one inversion per swap', () => {
    const { container, unmount } = render(<InversionsDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Sorted after exactly (\d+) swaps, one for each of the \1 inversions/);
    exerciseDemo(container);
    unmount();
  });

  it('MergeTreeDemo counts levels', () => {
    const { container, unmount } = render(<MergeTreeDemo />);
    expect(container.textContent).toMatch(/5 levels/);
    exerciseDemo(container);
    unmount();
  });

  it('SortRaceDemo shows the quadratic quicksort on sorted input', () => {
    const { container, unmount } = render(<SortRaceDemo />);
    fireEvent.click(screen.getByText('Sorted'));
    expect(container.textContent).toMatch(/8,386,560 comparisons/);
    fireEvent.click(screen.getByText('Up then down'));
    expect(container.textContent).toMatch(/fools median-of-3/);
    unmount();
  }, 30000);
});
