import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FirstMachineDemo } from '@/components/TheoryOfComputation/WhatIsComputation/FirstMachineDemo';
import { HandTuringDemo } from '@/components/TheoryOfComputation/WhatIsComputation/HandTuringDemo';
import { RuleTableAdditionDemo } from '@/components/TheoryOfComputation/WhatIsComputation/RuleTableAdditionDemo';
import { exerciseDemo, expectFinite, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('What Is Computation? demos', () => {
  it('FirstMachineDemo opens the turnstile with a coin and sells a snack at 20p', () => {
    const { container, unmount } = render(<FirstMachineDemo />);
    expect(container.textContent).toMatch(/starts Locked/);
    fireEvent.click(screen.getByText('Insert a coin'));
    expect(container.textContent).toMatch(/moves to Open/);
    fireEvent.click(screen.getByText('Insert a coin'));
    expect(container.textContent).toMatch(/already Open/);
    fireEvent.click(screen.getByText('Push'));
    expect(container.textContent).toMatch(/locks again/);
    expect(container.textContent).toMatch(/2 \/ 1/);
    fireEvent.click(screen.getByText('Vending machine'));
    fireEvent.click(screen.getByText('5p coin'));
    fireEvent.click(screen.getByText('10p coin'));
    fireEvent.click(screen.getByText('10p coin'));
    expect(container.textContent).toMatch(/returns 5p change/);
    fireEvent.click(screen.getByText('Vend'));
    expect(container.textContent).toMatch(/snack drops/);
    exerciseDemo(container);
    unmount();
  });

  it('HandTuringDemo increments 1011 to 1100 and adds in unary', () => {
    const { container, unmount } = render(<HandTuringDemo />);
    for (let i = 0; i < 20; i++) fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/Halted after 8 steps\. The tape reads 1100, which is 12 in binary: 11 \+ 1/);
    fireEvent.click(screen.getByText('Unary addition'));
    for (let i = 0; i < 20; i++) fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/5 ones on the tape: 3 \+ 2 = 5/);
    const input = container.querySelector('input[type="text"]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1+1+1' } });
    expect(container.textContent).toMatch(/use one \+ sign/i);
    exerciseDemo(container);
    unmount();
  });

  it('RuleTableAdditionDemo adds 1011 + 110 = 10001 by lookups', () => {
    const { container, unmount } = render(<RuleTableAdditionDemo />);
    fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/Column 1: digits 1 and 0 with carry 0 match row 100\. Write 1, carry 0/);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Done in 4 lookups: 1011 \+ 110 = 10001\. In decimal that is 11 \+ 6 = 17/);
    const inputs = container.querySelectorAll('input[type="text"]');
    fireEvent.change(inputs[0], { target: { value: '1'.repeat(24) } });
    fireEvent.change(inputs[1], { target: { value: '1' } });
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/= 16777216/);
    expectFinite(container);
    exerciseDemo(container);
    unmount();
  });
});
