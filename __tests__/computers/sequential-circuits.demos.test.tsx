import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CountersDemo } from '@/components/HowComputersWork/SequentialCircuits/CountersDemo';
import { TrafficLightDemo } from '@/components/HowComputersWork/SequentialCircuits/TrafficLightDemo';
import { ShiftRegisterDemo } from '@/components/HowComputersWork/SequentialCircuits/ShiftRegisterDemo';
import { exerciseDemo, installResizeObserver, typeIntoInputs } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Sequential Circuits demos', () => {
  it('CountersDemo shows the ripple counter passing through 6, 4 and 0 on the way to 8', () => {
    const { container, unmount } = render(<CountersDemo />);
    expect(container.textContent).toMatch(/From 7 to 8, the outputs read 6, 4, 0 on the way/);
    fireEvent.click(screen.getByText('Synchronous counter'));
    expect(container.textContent).toMatch(/No wrong counts appear/);
    exerciseDemo(container);
    unmount();
  });

  it('TrafficLightDemo holds main green until a car waits, then steps through the cycle', () => {
    const { container, unmount } = render(<TrafficLightDemo />);
    fireEvent.click(screen.getByText('Tick the clock'));
    expect(container.textContent).toMatch(/left the state unchanged.*Now in main green/);
    fireEvent.click(screen.getByText('Car waiting on the side road'));
    fireEvent.click(screen.getByText('Tick the clock'));
    expect(container.textContent).toMatch(/from main green to main yellow/);
    fireEvent.click(screen.getByText('Tick the clock'));
    expect(container.textContent).toMatch(/to side green.*sensor at C = 0/);
    fireEvent.click(screen.getByText('Tick the clock'));
    fireEvent.click(screen.getByText('Tick the clock'));
    expect(container.textContent).toMatch(/from side yellow to main green/);
    exerciseDemo(container);
    unmount();
  });

  it('ShiftRegisterDemo receives a character bit by bit and rotates a pattern', () => {
    const { container, unmount } = render(<ShiftRegisterDemo />);
    expect(container.textContent).toMatch(/“A” is 0x41 = 01000001/);
    fireEvent.click(screen.getByText('Clock once'));
    expect(container.textContent).toMatch(/1 of 8 bits sent/);
    fireEvent.click(screen.getByText('Send the rest'));
    expect(container.textContent).toMatch(/gives 0x41 = “A”/);
    typeIntoInputs(container, ['é', '', 'z']);
    fireEvent.click(screen.getByText('Send the rest'));
    expect(container.textContent).toMatch(/0x7A = “z”/);
    fireEvent.click(screen.getByText('Last output back to the input'));
    expect(container.textContent).toMatch(/repeats every 8 clocks/);
    exerciseDemo(container);
    unmount();
  });
});
