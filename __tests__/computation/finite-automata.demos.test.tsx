import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DfaBuilderDemo } from '@/components/TheoryOfComputation/FiniteAutomata/DfaBuilderDemo';
import { DivisibilityDemo } from '@/components/TheoryOfComputation/FiniteAutomata/DivisibilityDemo';
import { MinimiseDemo } from '@/components/TheoryOfComputation/FiniteAutomata/MinimiseDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Finite Automata demos', () => {
  it('DfaBuilderDemo runs words and lists the language', () => {
    const { container, unmount } = render(<DfaBuilderDemo />);
    expect(container.textContent).toMatch(/Accepted words up to length 5.*ε/);
    fireEvent.click(screen.getByText('Run to the end'));
    // 10110 has three 1s: odd.
    expect(container.textContent).toMatch(/ends in odd.*rejected/);
    fireEvent.click(screen.getByText('Ends in ab'));
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/accepted/);
    fireEvent.click(screen.getByText('Start from scratch'));
    expect(container.textContent).toMatch(/none\. Make some state accepting/);
    fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/dead state/);
    exerciseDemo(container);
    unmount();
  });

  it('DivisibilityDemo tracks the remainder and checks it exactly', () => {
    const { container, unmount } = render(<DivisibilityDemo />);
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/remainder 2.*Not divisible by 3.*11 mod 3 = 2/);
    fireEvent.click(screen.getByText('Decimal'));
    const input = container.querySelector('input[type="text"]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '123456789012345678901234567890' } });
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Divisible by 3: accepted.*mod 3 = 0/);
    exerciseDemo(container);
    unmount();
  });

  it('MinimiseDemo merges six states into three and drops the unreachable one', () => {
    const { container, unmount } = render(<MinimiseDemo />);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: slider.max } });
    expect(container.textContent).toMatch(/3 states merged away: the minimal machine has 3 states.*same words/);
    fireEvent.click(screen.getByText('Even number of a’s, with extras'));
    const slider2 = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider2, { target: { value: slider2.max } });
    expect(container.textContent).toMatch(/minimal machine has 2 states.*Unreachable q4 was dropped/);
    fireEvent.click(screen.getByText('Ends in ab'));
    const slider3 = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider3, { target: { value: slider3.max } });
    expect(container.textContent).toMatch(/Nothing merges: the minimal machine has 3 states/);
    fireEvent.click(screen.getByText('Edit this machine'));
    exerciseDemo(container);
    unmount();
  });
});
