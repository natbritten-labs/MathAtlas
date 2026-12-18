import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { KnnDemo } from '@/components/MachineLearning/NeighboursTrees/KnnDemo';
import { DecisionTreeDemo } from '@/components/MachineLearning/NeighboursTrees/DecisionTreeDemo';
import { RandomForestDemo } from '@/components/MachineLearning/NeighboursTrees/RandomForestDemo';
import { exerciseDemo, installStubs } from './demoHelpers';

beforeAll(installStubs);

const slide = (container: HTMLElement, value: number) => fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: String(value) } });

describe('Nearest Neighbours and Trees demos', () => {
  it('KnnDemo explains k = 1 and large k', () => {
    const { container, unmount } = render(<KnnDemo />);
    expect(container.textContent).toMatch(/its own nearest neighbour/);
    slide(container, 41);
    expect(container.textContent).toMatch(/smoothed/);
    fireEvent.click(screen.getByText('Three clouds'));
    const plane = container.querySelector('[data-keyboard-scope]')!;
    fireEvent.keyDown(plane, { key: 'ArrowLeft' });
    exerciseDemo(container);
    unmount();
  });

  it('DecisionTreeDemo overfits when grown deep', () => {
    const { container, unmount } = render(<DecisionTreeDemo />);
    slide(container, 12);
    expect(container.textContent).toMatch(/pure leaf|Depth 12/);
    slide(container, 0);
    expect(container.textContent).toMatch(/single leaf/);
    exerciseDemo(container);
    unmount();
  });

  it('RandomForestDemo improves on a single tree', () => {
    const { container, unmount } = render(<RandomForestDemo />);
    expect(container.textContent).toMatch(/One tree on one bootstrap/);
    slide(container, 200);
    expect(container.textContent).toMatch(/never makes the forest/);
    exerciseDemo(container);
    unmount();
  });
});
