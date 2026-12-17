import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BetaReductionDemo } from '@/components/TheoryOfComputation/LambdaCalculus/BetaReductionDemo';
import { EvaluationOrderDemo } from '@/components/TheoryOfComputation/LambdaCalculus/EvaluationOrderDemo';
import { SkiDemo } from '@/components/TheoryOfComputation/LambdaCalculus/SkiDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Lambda Calculus demos', () => {
  it('BetaReductionDemo reduces MULT 2 3 to 6 and never finishes Ω', () => {
    const { container, unmount } = render(<BetaReductionDemo />);
    fireEvent.click(screen.getByText('Reduce to normal form'));
    expect(container.textContent).toMatch(/It is the numeral 6/);
    fireEvent.click(screen.getByText('Ω'));
    fireEvent.click(screen.getByText('Reduce to normal form'));
    expect(container.textContent).toMatch(/3,000|no normal form/i);
    const field = container.querySelector('input[type="text"], textarea') as HTMLInputElement;
    fireEvent.change(field, { target: { value: '(λx.' } });
    expect(container.textContent).not.toMatch(/NaN/);
    exerciseDemo(container);
    unmount();
  });

  it('EvaluationOrderDemo: normal order finds K 1 Ω, applicative order does not', () => {
    const { container, unmount } = render(<EvaluationOrderDemo />);
    expect(container.textContent).toMatch(/Normal order reaches the numeral 1 in 2 steps; applicative order is still going/);
    exerciseDemo(container);
    unmount();
  });

  it('SkiDemo translates the numeral 2 and runs it on a and b', () => {
    const { container, unmount } = render(<SkiDemo />);
    expect(container.textContent).toMatch(/S\(S\(KS\)K\)I/);
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/a \(a b\)/);
    exerciseDemo(container);
    unmount();
  });
});
