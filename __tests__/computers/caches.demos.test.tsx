import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AccessPatternDemo } from '@/components/HowComputersWork/Caches/AccessPatternDemo';
import { AssociativityDemo } from '@/components/HowComputersWork/Caches/AssociativityDemo';
import { LatencyDemo } from '@/components/HowComputersWork/Caches/LatencyDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Caches demos', () => {
  it('AccessPatternDemo: columns miss, rows hit three in four', () => {
    const { container, unmount } = render(<AccessPatternDemo />);
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 0%\. Down a column/);
    fireEvent.click(screen.getByText('64 lines'));
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 75%\. This cache can hold every block a column touches/);
    fireEvent.click(screen.getByText('Matrix by rows'));
    fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/Read element 0 \(row 0, column 0\) at address 0: miss/);
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 75%\. Reading in memory order/);
    fireEvent.click(screen.getByText('Linked list'));
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 0%\. The nodes were allocated in shuffled order.*every node is a new block.*gets 75%/);
    // With 32-byte blocks two nodes share a block, so a few list reads hit: the callout must not
    // still say every node is a new block.
    fireEvent.click(screen.getByText('32-byte'));
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 23%\. .*the few hits are nodes that happen to share a block/);
    expect(container.textContent).not.toMatch(/every node is a new block/);
    exerciseDemo(container);
    unmount();
  });

  it('AssociativityDemo: conflicts vanish with two ways', () => {
    const { container, unmount } = render(<AssociativityDemo />);
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 0%: every read missed/);
    fireEvent.click(screen.getByText('2-way'));
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 75%: with 2 ways per set/);
    fireEvent.click(screen.getByText('a, b and c'));
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 0%/);
    // Three arrays in two ways with random replacement: some hits, but the blocks do not "live
    // side by side", and the callout must say why the hits happen.
    fireEvent.click(screen.getByText('Random'));
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Hit rate 22%: 3 arrays still compete for 2 ways per set/);
    expect(container.textContent).not.toMatch(/live side by side/);
    exerciseDemo(container);
    unmount();
  });

  it('LatencyDemo computes the average memory access time', () => {
    const { container, unmount } = render(<LatencyDemo />);
    expect(container.textContent).toMatch(/0\.5 \+ 0\.05 × \(7 \+ 0\.20 × 100\) = 1\.85 ns/);
    fireEvent.click(screen.getByText('If an L1 hit took one second'));
    expect(container.textContent).toMatch(/main-memory reference is 3\.3 min/);
    exerciseDemo(container);
    unmount();
  });
});
