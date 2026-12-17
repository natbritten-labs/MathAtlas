import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RegexToAutomataDemo } from '@/components/TheoryOfComputation/RegularExpressions/RegexToAutomataDemo';
import { StateEliminationDemo } from '@/components/TheoryOfComputation/RegularExpressions/StateEliminationDemo';
import { PrimeRegexDemo } from '@/components/TheoryOfComputation/RegularExpressions/PrimeRegexDemo';
import { exerciseDemo, installResizeObserver, typeIntoInputs } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Regular Expressions demos', () => {
  it('RegexToAutomataDemo builds Thompson, subset and minimal machines', () => {
    const { container, unmount } = render(<RegexToAutomataDemo />);
    // (a|b)*abb: the classic minimal DFA has 4 states.
    expect(container.textContent).toMatch(/Thompson’s construction gives 14 states.*minimising leaves 4/);
    expect(container.textContent).toMatch(/“babb” is matched, and both machines agree/);
    const field = screen.getByLabelText('Regular expression ( | * + ? and brackets)');
    fireEvent.change(field, { target: { value: '(a|b' } });
    expect(container.textContent).toMatch(/missing closing bracket/i);
    fireEvent.change(field, { target: { value: '(0|1)*1(0|1)(0|1)' } });
    expect(container.textContent).toMatch(/minimising leaves 8/);
    typeIntoInputs(container, ['', '*', ')', 'a**', '∅', 'ε', '(a|b)*(a|b)*(a|b)*(a|b)*(a|b)*(a|b)*(a|b)*(a|b)*', 'x'.repeat(90)]);
    exerciseDemo(container);
    unmount();
  });

  it('StateEliminationDemo ends with a checked expression', () => {
    const { container, unmount } = render(<StateEliminationDemo />);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: slider.max } });
    expect(container.textContent).toMatch(/Checked on all 511 words up to length 8: it agrees with the machine on every one/);
    fireEvent.click(screen.getByText('Binary, divisible by 3'));
    const slider2 = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider2, { target: { value: slider2.max } });
    expect(container.textContent).toMatch(/agrees with the machine on every one/);
    fireEvent.click(screen.getByText('Even a’s and even b’s'));
    const slider3 = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider3, { target: { value: slider3.max } });
    expect(container.textContent).toMatch(/agrees with the machine on every one/);
    exerciseDemo(container);
    unmount();
  });

  it('PrimeRegexDemo leaves exactly the primes unmatched', () => {
    const { container, unmount } = render(<PrimeRegexDemo />);
    expect(container.textContent).toMatch(/n = 51: the group \(11\+\?\) grabbed 3 ones/);
    const sliders = container.querySelectorAll('input[type="range"]');
    fireEvent.change(sliders[0], { target: { value: '200' } });
    fireEvent.change(sliders[1], { target: { value: '91' } });
    expect(container.textContent).toMatch(/91 = 7 × 13/);
    fireEvent.change(sliders[1], { target: { value: '97' } });
    expect(container.textContent).toMatch(/97 is prime/);
    expect(container.textContent).toMatch(/46not matched/);
    expect(container.textContent).toMatch(/yesunmatched exactly the primes/);
    exerciseDemo(container);
    unmount();
  });
});
