import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MyhillNerodeDemo } from '@/components/TheoryOfComputation/LimitsOfFiniteMemory/MyhillNerodeDemo';
import { PumpingGameDemo } from '@/components/TheoryOfComputation/LimitsOfFiniteMemory/PumpingGameDemo';
import { EveryDfaDemo } from '@/components/TheoryOfComputation/LimitsOfFiniteMemory/EveryDfaDemo';
import { exerciseDemo, installResizeObserver, settleUntil } from './demoHelpers';

beforeAll(installResizeObserver);

describe('The Limits of Finite Memory demos', () => {
  it('MyhillNerodeDemo finds growing classes for aⁿbⁿ and the minimal count for regular languages', () => {
    const { container, unmount } = render(<MyhillNerodeDemo />);
    expect(container.textContent).toMatch(/prefixes up to length 5, every pair told apart/);
    fireEvent.click(screen.getByRole('button', { name: 'aa' }));
    fireEvent.click(screen.getByRole('button', { name: 'aaa' }));
    expect(container.textContent).toMatch(/Add the suffix bb: aabb is in the language and aaabb is not/);
    fireEvent.click(screen.getByText('Ends in ab'));
    expect(container.textContent).toMatch(/3 distinguishable classes, and the count stops at 3/);
    fireEvent.click(screen.getByText('Even number of a’s'));
    expect(container.textContent).toMatch(/2 distinguishable classes/);
    exerciseDemo(container);
    unmount();
  });

  it('PumpingGameDemo catches the counting machine', () => {
    const { container, unmount } = render(<PumpingGameDemo />);
    expect(container.textContent).toMatch(/Your machine has 6 states \(counting the dead state\)/);
    expect(container.textContent).toMatch(/aaabbb/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '1' } });
    expect(container.textContent).toMatch(/Caught: your machine is wrong on aaaaaabbbbbb/);
    fireEvent.click(screen.getByText('Balanced brackets'));
    fireEvent.change(container.querySelector('input[type="range"]') as HTMLInputElement, { target: { value: '1' } });
    expect(container.textContent).toMatch(/Caught/);
    exerciseDemo(container);
    unmount();
  });

  it('EveryDfaDemo checks every 3-state machine', async () => {
    const { container, unmount } = render(<EveryDfaDemo maxStates={3} />);
    await settleUntil(container, /All 5,832 machines with 3 states checked/);
    expect(container.textContent).toMatch(/right on every word shorter than 4, and first fails on aabb/);
    fireEvent.click(screen.getByText('2 states'));
    await settleUntil(container, /All 64 machines/);
    expect(container.textContent).toMatch(/shorter than 2/);
    exerciseDemo(container);
    unmount();
  });
});
