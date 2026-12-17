import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SrLatchDemo } from '@/components/HowComputersWork/MemoryFromFeedback/SrLatchDemo';
import { LatchFlipFlopDemo } from '@/components/HowComputersWork/MemoryFromFeedback/LatchFlipFlopDemo';
import { AccumulatorClockDemo } from '@/components/HowComputersWork/MemoryFromFeedback/AccumulatorClockDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Memory from Feedback demos', () => {
  it('SrLatchDemo starts unknown, sets, holds, and oscillates when released from the forbidden state', () => {
    const { container, unmount } = render(<SrLatchDemo />);
    expect(container.textContent).toMatch(/Q is X/);
    fireEvent.click(screen.getByText('Press S (set)'));
    expect(container.textContent).toMatch(/Set\./);
    fireEvent.click(screen.getByText('Release S'));
    expect(container.textContent).toMatch(/Hold\..*Q stays 1/);
    fireEvent.click(screen.getByText('Press S (set)'));
    fireEvent.click(screen.getByText('Press R (reset)'));
    expect(container.textContent).toMatch(/forbidden input/);
    fireEvent.click(screen.getByText('Release both together'));
    expect(container.textContent).toMatch(/Oscillating\./);
    fireEvent.click(screen.getByText('S a moment first'));
    fireEvent.click(screen.getByText('Press S (set)'));
    fireEvent.click(screen.getByText('Press R (reset)'));
    fireEvent.click(screen.getByText('Release both together'));
    expect(container.textContent).toMatch(/settled to Q = 0\..*S let go one gate delay before R/);
    exerciseDemo(container);
    unmount();
  });

  it('LatchFlipFlopDemo shows the latch passing a blip the flip-flop ignores', () => {
    const { container, unmount } = render(<LatchFlipFlopDemo />);
    expect(container.textContent).toMatch(/D changed 2 times while the clock was high \(at t = 84, 92\)/);
    expect(container.textContent).toMatch(/flip-flop never changed after the first edge/);
    fireEvent.click(screen.getByText('D changes while the clock is low'));
    expect(container.textContent).toMatch(/latch and the flip-flop agree/);
    exerciseDemo(container);
    unmount();
  });

  it('AccumulatorClockDemo finds the shortest safe period and the violation below it', () => {
    const { container, unmount } = render(<AccumulatorClockDemo />);
    expect(container.textContent).toMatch(/Every edge captured the right sum: 85, 170, 255, 84/);
    expect(container.textContent).toMatch(/must be at least 19/);
    const slider = container.querySelector<HTMLInputElement>('input[type="range"]')!;
    fireEvent.change(slider, { target: { value: '18' } });
    expect(container.textContent).toMatch(/Timing violation at edge 3\..*captured X/);
    fireEvent.click(screen.getByText('Flag setup violations as X'));
    fireEvent.change(slider, { target: { value: '14' } });
    expect(container.textContent).toMatch(/Wrong, and nothing says so\..*became 61 instead of 253/);
    exerciseDemo(container);
    unmount();
  });
});
