import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HandTuringDemo } from '@/components/TheoryOfComputation/WhatIsComputation/HandTuringDemo';
import { MyhillNerodeDemo } from '@/components/TheoryOfComputation/LimitsOfFiniteMemory/MyhillNerodeDemo';
import { TwoCounterDemo } from '@/components/TheoryOfComputation/ChurchTuring/TwoCounterDemo';
import { BetaReductionDemo } from '@/components/TheoryOfComputation/LambdaCalculus/BetaReductionDemo';
import { GrammarDemo } from '@/components/TheoryOfComputation/GrammarsAndStacks/GrammarDemo';
import { RegexToAutomataDemo } from '@/components/TheoryOfComputation/RegularExpressions/RegexToAutomataDemo';
import { DfaBuilderDemo } from '@/components/TheoryOfComputation/FiniteAutomata/DfaBuilderDemo';
import { TwoTapesDemo } from '@/components/TheoryOfComputation/TuringMachines/TwoTapesDemo';
import { SkiDemo } from '@/components/TheoryOfComputation/LambdaCalculus/SkiDemo';
import { expectFinite, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

const slider = (name: string) => screen.getByRole('slider', { name }) as HTMLInputElement;

describe('fixes found in review (lessons 1–9)', () => {
  it('HandTuringDemo refuses unary addition without a + rather than claiming 3 = 2', () => {
    const { container, unmount } = render(<HandTuringDemo />);
    fireEvent.click(screen.getByText('Unary addition'));
    const input = container.querySelector('input[type="text"]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '111' } });
    expect(container.textContent).toMatch(/use one \+ sign/i);
    expect(container.textContent).not.toMatch(/3 = 2/);
    unmount();
  });

  it('MyhillNerodeDemo states both halves of the separating suffix in full', () => {
    const { container, unmount } = render(<MyhillNerodeDemo />);
    // aⁿbⁿ: the empty suffix separates a (out) from ε (in), so the second half reads “ε is.”
    fireEvent.click(screen.getByRole('button', { name: 'a' }));
    fireEvent.click(screen.getByRole('button', { name: 'ε' }));
    expect(container.textContent).toMatch(/a is not in the language and ε is\. So/);
    fireEvent.change(slider('Prefix length up to'), { target: { value: '0' } });
    fireEvent.click(screen.getByText('Ends in ab'));
    expect(container.textContent).toMatch(/fall into 1 distinguishable class,/);
    unmount();
  });

  it('TwoCounterDemo clamps a and b when switching to multiplication', () => {
    const { container, unmount } = render(<TwoCounterDemo chartN={0} />);
    fireEvent.change(slider('a'), { target: { value: '6' } });
    fireEvent.change(slider('b'), { target: { value: '6' } });
    fireEvent.click(screen.getByText('a × b'));
    expect(slider('a').value).toBe('3');
    expect(container.textContent).toMatch(/x = 2³ · 3³/);
    unmount();
  });

  it('BetaReductionDemo counts the g’s that Y g has produced', () => {
    const { container, unmount } = render(<BetaReductionDemo />);
    fireEvent.click(screen.getByText('Y g'));
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByText('β-step'));
    // After 4 steps the term is g (g (g ((λx.g (x x)) (λx.g (x x))))): three g’s in front.
    expect(container.textContent).toMatch(/After 4 steps: g \(g \(g \(…/);
    unmount();
  });

  it('GrammarDemo reports a grammar whose normal form is too large instead of freezing', () => {
    const { container, unmount } = render(<GrammarDemo />);
    const letters = 'ABCDEFGHIJKLMNOPQRTUVWXYZ';
    const alts = Array.from({ length: 8 }, (_, k) => Array.from({ length: 12 }, (_, j) => letters[(k * 7 + j * 3) % letters.length]).join(''));
    const text = ['S -> ' + alts.join(' | ') + ' | a', ...[...letters].map((L) => `${L} -> ε | a`)].join('\n');
    const t = Date.now();
    fireEvent.change(container.querySelector('textarea')!, { target: { value: text } });
    expect(container.textContent).toMatch(/normal form would be too large/);
    expect(container.textContent).toMatch(/Shortest words generated/);
    expect(Date.now() - t).toBeLessThan(1500);
    unmount();
  });

  it('RegexToAutomataDemo rejects runaway + signs and stays quick on a 26-letter alphabet', () => {
    const { container, unmount } = render(<RegexToAutomataDemo />);
    const field = screen.getByRole('textbox', { name: /Regular expression/ });
    fireEvent.change(field, { target: { value: 'a' + '+'.repeat(40) } });
    expect(container.textContent).toMatch(/nested \+ signs/);
    const t = Date.now();
    fireEvent.change(field, { target: { value: 'abcdefghijklmnopqrstuvwxyz' } });
    expect(container.textContent).toMatch(/Matched words up to length 6: none/);
    expect(Date.now() - t).toBeLessThan(1000);
    expectFinite(container);
    unmount();
  });

  it('DfaBuilderDemo will not delete the last state from the diagram', () => {
    const { container, unmount } = render(<DfaBuilderDemo />);
    fireEvent.click(screen.getByText('Start from scratch'));
    fireEvent.click(screen.getByText('Delete'));
    expect(container.textContent).toMatch(/last state cannot be deleted/);
    unmount();
  });

  it('TwoTapesDemo no longer claims the one-tape machine beats the copying phase', () => {
    const { container, unmount } = render(<TwoTapesDemo />);
    fireEvent.click(screen.getByText('Change the last letter'));
    expect(container.textContent).toMatch(/about as long as the two-tape machine spends just copying/);
    expect(container.textContent).not.toMatch(/before the two-tape machine has finished copying/);
    unmount();
  });

  it('SkiDemo says when a growing term hits the size limit instead of ignoring clicks', () => {
    const { container, unmount } = render(<SkiDemo />);
    fireEvent.change(screen.getByRole('textbox', { name: /λ-term to translate/ }), { target: { value: '(λx.x x x) (λx.x x x)' } });
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Stopped after \d+ steps: the term would grow past 1,500 symbols/);
    expect((screen.getByText('Step') as HTMLButtonElement).disabled).toBe(true);
    unmount();
  });
});
