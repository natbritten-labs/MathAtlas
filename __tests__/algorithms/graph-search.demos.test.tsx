import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BfsDfsDemo } from '@/components/Algorithms/GraphSearch/BfsDfsDemo';
import { PercolationDemo } from '@/components/Algorithms/GraphSearch/PercolationDemo';
import { TopoSortDemo } from '@/components/Algorithms/GraphSearch/TopoSortDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Graph Search demos', () => {
  it('BfsDfsDemo finds a shortest path with breadth-first search', () => {
    const { container, unmount } = render(<BfsDfsDemo />);
    expect(container.textContent).toMatch(/queue/);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/the fewest possible/);
    fireEvent.click(screen.getByText('Depth-first (stack)'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/DFS finds a path, not the best one/);
    exerciseDemo(container);
    unmount();
  });

  it('PercolationDemo counts components and reacts to p', () => {
    const { container, unmount } = render(<PercolationDemo />);
    expect(container.textContent).toMatch(/islands are merging/);
    exerciseDemo(container);
    unmount();
  });

  it('TopoSortDemo orders tasks, then gets stuck on a cycle', () => {
    const { container, unmount } = render(<TopoSortDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/A valid order: Survey/);
    fireEvent.click(screen.getByText('Add a cycle (Paint before Frame)'));
    expect(container.textContent).toMatch(/There is a cycle/);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Stuck after/);
    exerciseDemo(container);
    unmount();
  });
});
