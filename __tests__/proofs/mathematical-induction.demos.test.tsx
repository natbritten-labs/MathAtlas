import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DominoChain } from '@/components/ProofTechniques/MathematicalInduction/DominoChain';
import { InductionChecker } from '@/components/ProofTechniques/MathematicalInduction/InductionChecker';
import { HorsesProof } from '@/components/ProofTechniques/MathematicalInduction/HorsesProof';
import { driveOptions, exerciseComponent, expectFinite, pressButtons, typeIntoInputs } from './driveDemo';

afterEach(cleanup);

describe('Mathematical induction demos', () => {
  it('survives every control', () => {
    for (const Demo of [DominoChain, InductionChecker, HorsesProof]) exerciseComponent(Demo);
  });

  it('dominoes: the chain for 2ⁿ > n² stops early from 0 and is proved from 5', () => {
    const { container } = render(<DominoChain />);
    expect(container.textContent).toMatch(/The chain stops at n = 1/);
    fireEvent.change(screen.getByLabelText('Base case n₀'), { target: { value: '5' } });
    expect(container.textContent).toMatch(/Proved for every n ≥ 5/);
    fireEvent.click(screen.getByRole('radio', { name: 'n² + n + 1 is even' }));
    expect(container.textContent).toMatch(/perfect inductive step with no true base case/);
    driveOptions(container);
    pressButtons(container, /Push/);
    expectFinite(container);
  });

  it('checker: proves the presets and finds each kind of failure', () => {
    const { container } = render(<InductionChecker />);
    expect(container.textContent).toMatch(/Both parts hold/);
    fireEvent.click(screen.getByRole('radio', { name: 'step works, base fails' }));
    expect(container.textContent).toMatch(/The step is perfect, and the formula is still false/);
    fireEvent.click(screen.getByRole('radio', { name: 'base works, step fails' }));
    expect(container.textContent).toMatch(/breaks at n = 2/);
    fireEvent.change(screen.getByLabelText('Claimed total'), { target: { value: 'n((' } });
    expect(container.textContent).toMatch(/Fix the formula/);
    fireEvent.change(screen.getByLabelText('Claimed total'), { target: { value: 'n^4/4 + n^3/2 + n^2/4' } });
    expect(container.textContent).toMatch(/Both parts hold/);
    typeIntoInputs(container);
    expectFinite(container);
  });

  it('horses: the overlap line breaks at k = 1 only', () => {
    const { container } = render(<HorsesProof />);
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: 'Next line' }));
    expect(container.textContent).toMatch(/proof went wrong at line 4/);
    fireEvent.change(screen.getByLabelText('k (the step goes from k horses to k + 1)'), { target: { value: '3' } });
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: 'Next line' }));
    expect(container.textContent).not.toMatch(/proof went wrong/);
    fireEvent.click(screen.getByRole('button', { name: /Horse 2,/ }));
    expectFinite(container);
  });
});
