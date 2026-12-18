import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FibCallsDemo } from '@/components/Algorithms/DynamicProgramming/FibCallsDemo';
import { EditDistanceDemo } from '@/components/Algorithms/DynamicProgramming/EditDistanceDemo';
import { KnapsackDemo } from '@/components/Algorithms/DynamicProgramming/KnapsackDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Dynamic Programming demos', () => {
  it('FibCallsDemo counts calls with and without a table', () => {
    const { container, unmount } = render(<FibCallsDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/41 calls to get fib\(7\) = 13\. fib\(1\) alone was computed 13 times/);
    fireEvent.click(screen.getByText('With a table (memoised)'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/13 calls instead of 41/);
    exerciseDemo(container);
    unmount();
  });

  it('EditDistanceDemo: saturday to sunday is 3, common subsequence 5', () => {
    const { container, unmount } = render(<EditDistanceDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Edit distance 3: delete a, delete t, change r to n/);
    fireEvent.click(screen.getByText('Longest common subsequence'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/is “suday”, 5 letters/);
    exerciseDemo(container);
    unmount();
  });

  it('KnapsackDemo agrees with brute force', () => {
    const { container, unmount } = render(<KnapsackDemo />);
    fireEvent.click(screen.getByText('Finish'));
    const m = container.textContent!.match(/Best value (\d+),.*and agrees: (\d+)\./);
    expect(m).not.toBeNull();
    expect(m![1]).toBe(m![2]);
    exerciseDemo(container);
    unmount();
  });
});
