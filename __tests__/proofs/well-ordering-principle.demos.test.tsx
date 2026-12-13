import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LeastCounterexample } from '@/components/ProofTechniques/WellOrdering/LeastCounterexample';
import { FermatDescentDemo } from '@/components/ProofTechniques/WellOrdering/FermatDescentDemo';
import { TerminationDemo } from '@/components/ProofTechniques/WellOrdering/TerminationDemo';
import { driveOptions, exerciseComponent, expectFinite, pressButtons, typeIntoInputs } from './driveDemo';

afterEach(cleanup);

describe('Well-ordering demos', () => {
  it('survives every control', () => {
    for (const Demo of [LeastCounterexample, FermatDescentDemo, TerminationDemo]) exerciseComponent(Demo);
  });

  it('least counterexample: finds 5777, and runs the proof on true claims', () => {
    const { container } = render(<LeastCounterexample />);
    fireEvent.click(screen.getByRole('button', { name: /Search upward/ }));
    expect(container.textContent).toMatch(/The least counterexample is 5777/);
    fireEvent.click(screen.getByRole('button', { name: 'Go to the least counterexample' }));
    expect(container.textContent).toMatch(/n = 5777: 5777 − 2s² is never prime/);
    fireEvent.click(screen.getByRole('radio', { name: 'every n ≥ 2 has a prime factor' }));
    fireEvent.change(screen.getByLabelText('Your case n'), { target: { value: '358' } });
    expect(container.textContent).toMatch(/360 → 180 → 90 → 45 → 15 → 5/);
    fireEvent.click(screen.getByRole('button', { name: /Search upward/ }));
    expect(container.textContent).toMatch(/a search can only ever check finitely many/);
    driveOptions(container);
    pressButtons(container);
    expectFinite(container);
  });

  it('Fermat descent: (9, 40, 41) passes the odd leg and fails the even leg', () => {
    const { container } = render(<FermatDescentDemo />);
    expect(container.textContent).toMatch(/The odd leg is 9, a square/);
    expect(container.textContent).toMatch(/Triples with m ≤ 300 and both legs square/);
    fireEvent.change(screen.getByLabelText('m'), { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText('n'), { target: { value: '5' } });
    expect(container.textContent).toMatch(/opposite parity/);
    fireEvent.change(screen.getByLabelText('n'), { target: { value: '2' } });
    expect(container.textContent).toMatch(/Neither leg is a square/);
    driveOptions(container);
    expectFinite(container);
  });

  it('termination: Euclid stops, subtraction counts huge totals, Collatz rises', () => {
    const { container } = render(<TerminationDemo />);
    expect(container.textContent).toMatch(/consecutive Fibonacci numbers, which are the slowest/);
    fireEvent.click(screen.getByRole('radio', { name: 'Euclid by subtraction' }));
    fireEvent.click(screen.getByRole('button', { name: '10¹⁰⁰ and 7' }));
    expect(container.textContent).toMatch(/subtractions here, against/);
    fireEvent.click(screen.getByRole('radio', { name: 'Collatz 3n + 1' }));
    fireEvent.click(screen.getByRole('button', { name: '27' }));
    expect(container.textContent).toMatch(/reached 1 after 111 steps/);
    fireEvent.click(screen.getByRole('button', { name: 'a 100-digit number' }));
    typeIntoInputs(container);
    fireEvent.change(screen.getByLabelText('First number'), { target: { value: '9'.repeat(300) } });
    expectFinite(container);
  });
});
