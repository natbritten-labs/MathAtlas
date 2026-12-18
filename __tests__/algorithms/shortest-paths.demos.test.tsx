import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DijkstraDemo } from '@/components/Algorithms/ShortestPaths/DijkstraDemo';
import { TerrainDemo } from '@/components/Algorithms/ShortestPaths/TerrainDemo';
import { NegativeEdgesDemo } from '@/components/Algorithms/ShortestPaths/NegativeEdgesDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Shortest Paths demos', () => {
  it('DijkstraDemo settles every town', () => {
    const { container, unmount } = render(<DijkstraDemo />);
    fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/Settled A at 0/);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/All 8 towns settled, in order A, C, B/);
    exerciseDemo(container);
    unmount();
  });

  it('TerrainDemo: A* matches Dijkstra with fewer cells, weighted A* may not', () => {
    const { container, unmount } = render(<TerrainDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/A\* found a route of cost \d+ after expanding \d+ cells; Dijkstra needs \d+ for the same cost/);
    fireEvent.click(screen.getByText('Weighted A* (×3)'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Weighted A\* expanded/);
    exerciseDemo(container);
    unmount();
  });

  it('NegativeEdgesDemo shows Dijkstra failing and finds the negative cycle', () => {
    const { container, unmount } = render(<NegativeEdgesDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Dijkstra got A, C, D, T wrong/);
    fireEvent.click(screen.getByText('Negative cycle'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/has total length −2/);
    fireEvent.click(screen.getByText('All positive'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Both agree/);
    exerciseDemo(container);
    unmount();
  });
});
