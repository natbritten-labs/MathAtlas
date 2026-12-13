import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TruthTableLab } from '@/components/ProofTechniques/StatementsAndQuantifiers/TruthTableLab';
import { StatementForms } from '@/components/ProofTechniques/StatementsAndQuantifiers/StatementForms';
import { QuantifierGrid } from '@/components/ProofTechniques/StatementsAndQuantifiers/QuantifierGrid';
import { EpsilonNGame } from '@/components/ProofTechniques/StatementsAndQuantifiers/EpsilonNGame';
import { exerciseComponent, exerciseDemo, expectFinite, typeIntoInputs } from './driveDemo';

afterEach(cleanup);

describe('Statements and Quantifiers demos', () => {
  it('survives every control', () => {
    for (const Demo of [TruthTableLab, StatementForms, QuantifierGrid, EpsilonNGame]) exerciseComponent(Demo);
  });

  it('truth tables: tautologies, comparisons, bad input, and formulas for clicked columns', () => {
    const { container } = render(<TruthTableLab />);
    // P → Q to start: false on one row only.
    expect(container.textContent).toMatch(/P → Q is false only on the row/);
    const input = container.querySelector('input[type="text"]')!;
    fireEvent.change(input, { target: { value: '(P -> Q) & P -> Q' } });
    expect(container.textContent).toMatch(/a tautology/);
    fireEvent.change(input, { target: { value: 'P -> Q' } });
    fireEvent.click(screen.getByRole('button', { name: 'Compare with another formula' }));
    expect(container.textContent).toMatch(/equivalent/);
    fireEvent.change(container.querySelectorAll('input[type="text"]')[1], { target: { value: 'Q -> P' } });
    expect(container.textContent).toMatch(/disagree on 2 rows/);
    fireEvent.change(input, { target: { value: 'P ∧ (' } });
    expect(container.textContent).toMatch(/cannot be read yet/);
    typeIntoInputs(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Click a table' }));
    fireEvent.click(screen.getByRole('button', { name: 'Row 2: F' }));
    expect(container.textContent).toMatch(/Your column is the table of/);
    expectFinite(container);
  });

  it('statement forms: contrapositive shares the counterexamples, converse differs', () => {
    const { container } = render(<StatementForms />);
    expect(container.textContent).toMatch(/Neither the statement nor its converse fails/);
    fireEvent.click(screen.getAllByRole('radio', { name: '4 divides n²' })[0]);
    fireEvent.click(screen.getAllByRole('radio', { name: '4 divides n' })[1]);
    expect(container.textContent).toMatch(/The statement fails at n = −?\d+, and so does its contrapositive/);
    fireEvent.click(screen.getAllByRole('radio', { name: 'n is prime' })[0]);
    fireEvent.click(screen.getAllByRole('radio', { name: 'n > 2' })[1]);
    expect(container.textContent).toMatch(/statement fails at n = 2/);
  });

  it('quantifier grid: the order of ∀ and ∃ matters, and negation flips the value', () => {
    const { container } = render(<QuantifierGrid />);
    expect(container.textContent).toMatch(/True: every x has a partner y/);
    fireEvent.click(screen.getByRole('radio', { name: '∃y ∀x' }));
    expect(container.textContent).toMatch(/False: no single y works/);
    fireEvent.click(screen.getByRole('radio', { name: 'Its negation' }));
    expect(container.textContent).toMatch(/The negation is true, the statement false/);
    exerciseDemo(container);
  });

  it('ε–N game: the computer answers, concedes, and presses', () => {
    const { container } = render(<EpsilonNGame />);
    expect(container.textContent).toMatch(/the computer answers N = 101/);
    fireEvent.click(screen.getByRole('radio', { name: /limit is 0\.1/ }));
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '-2' } });
    expect(container.textContent).toMatch(/The computer concedes/);
    fireEvent.click(screen.getByRole('radio', { name: 'You are the prover' }));
    fireEvent.click(screen.getByRole('button', { name: 'Answer with this N' }));
    expect(container.textContent).toMatch(/no N can beat it/);
    fireEvent.click(screen.getByRole('radio', { name: /limit is 0$/ }));
    const slider = container.querySelector('input[type="range"]')!;
    fireEvent.change(slider, { target: { value: '6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Answer with this N' }));
    expect(container.textContent).toMatch(/held/);
    expect(container.textContent).toMatch(/presses with a smaller ε/);
    fireEvent.click(screen.getByRole('radio', { name: '1/ln(n + 1)' }));
    fireEvent.click(screen.getByRole('radio', { name: 'You are the sceptic' }));
    expect(container.textContent).toMatch(/very slowly/);
    expectFinite(container);
  });

  it('ε–N game: after a lost round the retry is judged against the same ε', () => {
    const { container } = render(<EpsilonNGame />);
    fireEvent.click(screen.getByRole('radio', { name: 'You are the prover' }));
    const slider = () => container.querySelector('input[type="range"]')!;
    // The computer opens with ε = 0.5 for (−1)ⁿ/n; N = 2 loses, since |a₂| = 0.5.
    expect(container.textContent).toMatch(/picked ε = 0\.5000/);
    fireEvent.change(slider(), { target: { value: String(Math.log10(2)) } });
    fireEvent.click(screen.getByRole('button', { name: 'Answer with this N' }));
    expect(container.textContent).toMatch(/found n = 2 with/);
    fireEvent.change(slider(), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Answer with this N' }));
    expect(container.textContent).toMatch(/Your N = 10 held/);
    expect(container.textContent).toMatch(/0\.5000Smallest ε you have answered/);
  });
});
