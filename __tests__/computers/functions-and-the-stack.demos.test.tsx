import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CallReturnDemo } from '@/components/HowComputersWork/FunctionsAndTheStack/CallReturnDemo';
import { ConventionDemo } from '@/components/HowComputersWork/FunctionsAndTheStack/ConventionDemo';
import { RecursionDemo } from '@/components/HowComputersWork/FunctionsAndTheStack/RecursionDemo';
import { exerciseDemo, installResizeObserver, settleUntil } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Functions and the Stack demos', () => {
  it('CallReturnDemo explains jal and ret, and catches the lost return address', async () => {
    const { container, unmount } = render(<CallReturnDemo />);
    expect(container.textContent).toMatch(/Step to the first call/);
    fireEvent.click(screen.getByText('Step'));
    fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/call triple at 0x0004 set ra = 0x0008/);
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/jump to the address in ra, 0x0008/);
    fireEvent.click(screen.getByText('Run'));
    await settleUntil(container, /Finished with a0 = 36/);
    expect(container.textContent).toMatch(/Finished with a0 = 36/);
    fireEvent.click(screen.getByText('Forgetting to save ra'));
    for (let i = 0; i < 12; i++) fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/should return to 0x0008. The inner call overwrote ra/);
    exerciseDemo(container);
    unmount();
  });

  it('ConventionDemo shows the clobbered s0 and the lost t0', () => {
    const { container, unmount } = render(<ConventionDemo />);
    expect(container.textContent).toMatch(/a0 = 32 instead of 30/);
    fireEvent.click(screen.getByText('Both keep the rules'));
    expect(container.textContent).toMatch(/a0 = 30, which is 1 \+ 4 \+ 9 \+ 16/);
    fireEvent.click(screen.getByText('Caller keeps its counter in t0'));
    expect(container.textContent).toMatch(/goes in as 1 and comes back as 0/);
    exerciseDemo(container);
    unmount();
  });

  it('RecursionDemo grows and shrinks the stack', () => {
    const { container, unmount } = render(<RecursionDemo />);
    fireEvent.click(screen.getByText('Next call or return'));
    expect(container.textContent).toMatch(/fact\(5\) called/);
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/fact\(5\) = 120 .* never more than 5 frames deep \(40 bytes\)/);
    fireEvent.click(screen.getByText('Fibonacci'));
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/fib\(5\) = 5 .* 15 calls/);
    exerciseDemo(container);
    unmount();
  });
});
