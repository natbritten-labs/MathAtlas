import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RootDescent } from '@/components/ProofTechniques/ProofByContradiction/RootDescent';
import { EuclidPrimes } from '@/components/ProofTechniques/ProofByContradiction/EuclidPrimes';
import { LogRace } from '@/components/ProofTechniques/ProofByContradiction/LogRace';
import { exerciseComponent, expectFinite, typeIntoInputs } from './driveDemo';

afterEach(cleanup);

describe('Proof by contradiction demos', () => {
  it('survives every control', () => {
    for (const Demo of [RootDescent, EuclidPrimes, LogRace]) exerciseComponent(Demo);
  });

  it('runs the descent on the reader’s fraction and rejects bad input', () => {
    const { container } = render(<RootDescent />);
    expect(container.textContent).toMatch(/The descent ran 5 steps, from denominator 70 down to 1/);
    fireEvent.change(screen.getByLabelText('Numerator p'), { target: { value: 'abc' } });
    expect(container.textContent).toMatch(/Use whole numbers only/);
    fireEvent.change(screen.getByLabelText('Numerator p'), { target: { value: '9'.repeat(41) } });
    expect(container.textContent).toMatch(/capped at 40 digits/);
    fireEvent.change(screen.getByLabelText('Numerator p'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Denominator q'), { target: { value: '1' } });
    expect(container.textContent).toMatch(/5\/1 is too far from √2 for even one step/);
    // A fraction between a and a + 1 can still be too far: for √5, 27/10 > 5/2 gives a negative numerator.
    fireEvent.change(screen.getByLabelText('n (the claim: √n is irrational)'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Numerator p'), { target: { value: '27' } });
    fireEvent.change(screen.getByLabelText('Denominator q'), { target: { value: '10' } });
    expect(container.textContent).toMatch(/27\/10 is too far from √5/);
    fireEvent.change(screen.getByLabelText('n (the claim: √n is irrational)'), { target: { value: '2' } });
    for (let i = 0; i < 40; i++) fireEvent.click(screen.getByRole('button', { name: 'Closer fraction' }));
    expect(container.textContent).toMatch(/The descent ran \d+ steps/);
    fireEvent.change(screen.getByLabelText('n (the claim: √n is irrational)'), { target: { value: '9' } });
    expect(container.textContent).toMatch(/9 is a perfect square/);
    typeIntoInputs(container);
    expectFinite(container);
  });

  it('factors the reader’s Euclid number and grows the Euclid–Mullin sequence', async () => {
    const { container } = render(<EuclidPrimes />);
    expect(await screen.findByText(/N is not prime: it factors as 59 × 509/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(container.textContent).toMatch(/With no primes the product is 1/);
    fireEvent.click(screen.getByRole('button', { name: 'All 25 below 100' }));
    expect(await screen.findByText(/Each factor is a prime missing from your list/, undefined, { timeout: 10_000 })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Euclid–Mullin sequence' }));
    for (let i = 0; i < 6; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Next term' }));
      await screen.findByText(new RegExp(`^${i + 1} terms? computed`), undefined, { timeout: 10_000 });
    }
    expect(container.textContent).toMatch(/6 terms computed, the last 53\. Each agrees with the published sequence/);
    expectFinite(container);
  }, 30_000);

  it('shows log₂ 3 is irrational by parity and log₄ 8 is rational', () => {
    const { container } = render(<LogRace />);
    expect(container.textContent).toMatch(/2\^p is even and 3\^q is odd|2p is even and 3q is odd/);
    expect(container.textContent).toMatch(/differ by under 3 per cent/);
    fireEvent.change(screen.getByLabelText('Base a'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Number b'), { target: { value: '8' } });
    expect(container.textContent).toMatch(/is rational, equal to 3\/2/);
    fireEvent.change(screen.getByLabelText('Numerator p'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Denominator q'), { target: { value: '2' } });
    expect(container.textContent).toMatch(/= 64, so log/);
    fireEvent.change(screen.getByLabelText('Base a'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Number b'), { target: { value: '12' } });
    expect(container.textContent).toMatch(/have the same primes/);
    fireEvent.change(screen.getByLabelText('Base a'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Number b'), { target: { value: '3' } });
    expect(container.textContent).toMatch(/2 divides 10\^p but not 3\^q|2 divides 10p but not 3q/);
    expectFinite(container);
  });
});
