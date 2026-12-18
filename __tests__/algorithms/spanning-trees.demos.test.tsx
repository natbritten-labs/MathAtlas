import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MstBuildDemo } from '@/components/Algorithms/SpanningTrees/MstBuildDemo';
import { CutPropertyDemo } from '@/components/Algorithms/SpanningTrees/CutPropertyDemo';
import { ClusterDemo } from '@/components/Algorithms/SpanningTrees/ClusterDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Minimum Spanning Trees demos', () => {
  it('MstBuildDemo: Kruskal and Prim reach the same total', () => {
    const { container, unmount } = render(<MstBuildDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Finished: 17 edges join all 18 points, total length (\d+)\. Prim builds a tree of the same total, \1,/);
    fireEvent.click(screen.getByText('Prim (grow one tree)'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Kruskal builds a tree of the same total/);
    exerciseDemo(container);
    unmount();
  });

  it('CutPropertyDemo: the lightest crossing edge is in the tree', () => {
    const { container, unmount } = render(<CutPropertyDemo />);
    expect(container.textContent).toMatch(/is in the minimum spanning tree, as the cut property promises/);
    for (let i = 0; i < 6; i++) {
      fireEvent.click(screen.getByText('Random split'));
      expect(container.textContent).not.toMatch(/is not in the minimum spanning tree/);
    }
    exerciseDemo(container);
    unmount();
  });

  it('ClusterDemo recovers the clumps, and a bridge breaks it', () => {
    const { container, unmount } = render(<ClusterDemo />);
    expect(container.textContent).toMatch(/recovers exactly the 4 groups/);
    fireEvent.click(screen.getByText('Add a bridge between two clumps'));
    expect(container.textContent).toMatch(/chains through any trail/);
    exerciseDemo(container);
    unmount();
  });
});
