import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RecursionTreeDemo } from '@/components/Algorithms/Recurrences/RecursionTreeDemo';
import { MasterCheckDemo } from '@/components/Algorithms/Recurrences/MasterCheckDemo';
import { UnevenSplitDemo } from '@/components/Algorithms/Recurrences/UnevenSplitDemo';
import { DecisionTreeDemo } from '@/components/Algorithms/LowerBound/DecisionTreeDemo';
import { AdversaryDemo } from '@/components/Algorithms/LowerBound/AdversaryDemo';
import { RadixSortDemo } from '@/components/Algorithms/LowerBound/RadixSortDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Recurrences demos', () => {
  it('RecursionTreeDemo names all three cases', () => {
    const { container, unmount } = render(<RecursionTreeDemo />);
    expect(container.textContent).toMatch(/Θ\(n log n\)/);
    fireEvent.click(screen.getByText('Karatsuba'));
    expect(container.textContent).toMatch(/leaves dominate/);
    fireEvent.click(screen.getByText('One half, linear work'));
    expect(container.textContent).toMatch(/top level dominates/);
    exerciseDemo(container);
    unmount();
  });

  it('MasterCheckDemo measures Karatsuba at 3^10 multiplications', () => {
    const { container, unmount } = render(<MasterCheckDemo />);
    expect(container.textContent).toMatch(/59,049 instead of the schoolbook 1,048,576/);
    exerciseDemo(container);
    unmount();
  });

  it('UnevenSplitDemo gives the 1/H(α) constant', () => {
    const { container, unmount } = render(<UnevenSplitDemo />);
    expect(container.textContent).toMatch(/2\.13/);
    exerciseDemo(container);
    unmount();
  });
});

describe('Sorting lower bound demos', () => {
  it('DecisionTreeDemo: insertion sort on 3 items meets the bound', () => {
    const { container, unmount } = render(<DecisionTreeDemo />);
    expect(container.textContent).toMatch(/meets the lower bound for n = 3/);
    exerciseDemo(container);
    unmount();
  });

  it('AdversaryDemo forces ⌈log₂ n!⌉ questions', () => {
    const { container, unmount } = render(<AdversaryDemo />);
    const hint = screen.getByText('Ask the most even question for me');
    for (let k = 0; k < 10; k++) fireEvent.click(hint);
    expect(container.textContent).toMatch(/Sorted: [A-D] < [A-D] < [A-D] < [A-D], after 5 questions/);
    fireEvent.click(screen.getByText('Start again'));
    fireEvent.click(screen.getByLabelText('Item A'));
    fireEvent.click(screen.getByLabelText('Item B'));
    expect(container.textContent).toMatch(/24 → 12/);
    exerciseDemo(container);
    unmount();
  });

  it('RadixSortDemo sorts without comparisons', () => {
    const { container, unmount } = render(<RadixSortDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Sorted after 3 passes/);
    exerciseDemo(container);
    unmount();
  });
});
