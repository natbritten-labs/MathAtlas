import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PowerResidueClock } from '@/components/ProofTechniques/ProofByCases/PowerResidueClock';
import { SumsOfSquaresCases } from '@/components/ProofTechniques/ProofByCases/SumsOfSquaresCases';
import { ResidueChecker } from '@/components/ProofTechniques/ProofByCases/ResidueChecker';
import { driveOptions, exerciseComponent, expectFinite } from './driveDemo';

afterEach(cleanup);

describe('Proof by cases demos', () => {
  it('survives every control', () => {
    for (const Demo of [PowerResidueClock, SumsOfSquaresCases, ResidueChecker]) exerciseComponent(Demo);
  });

  it('splits squares and cubes into one case per remainder', () => {
    const { container } = render(<PowerResidueClock />);
    expect(container.textContent).toMatch(/Even squares leave 0 and odd squares leave 1/);
    fireEvent.change(screen.getByLabelText('Modulus m'), { target: { value: '3' } });
    expect(container.textContent).toMatch(/Three cases/);
    fireEvent.click(screen.getByRole('radio', { name: 'cubes' }));
    fireEvent.change(screen.getByLabelText('Modulus m'), { target: { value: '7' } });
    expect(container.textContent).toMatch(/a cube never leaves any of the remainders 2, 3, 4, 5/);
    fireEvent.change(screen.getByLabelText('Modulus m'), { target: { value: '5' } });
    expect(container.textContent).toMatch(/Every remainder is reached/);
    driveOptions(container);
    expectFinite(container);
  });

  it('rules numbers out by cases, and only out', () => {
    const { container } = render(<SumsOfSquaresCases />);
    expect(container.textContent).toMatch(/23 leaves remainder 3, which none of the 16 cases reaches, so 23 is not a sum of 2 squares/);
    fireEvent.change(screen.getByLabelText('Your number n'), { target: { value: '21' } });
    expect(container.textContent).toMatch(/The cases can only rule numbers out, never in/);
    fireEvent.change(screen.getByLabelText('Number of squares t'), { target: { value: '4' } });
    expect(container.textContent).toMatch(/Lagrange proved in 1770/);
    fireEvent.change(screen.getByLabelText('Number of squares t'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Modulus m'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Your number n'), { target: { value: '28' } });
    expect(container.textContent).toMatch(/Legendre’s three-square theorem/);
    expectFinite(container);
  });

  it('checks every residue of a typed claim, live', async () => {
    const { container } = render(<ResidueChecker />);
    expect(await screen.findByText(/^Proved: in every one of the 6 cases/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '3 | n^2 + n + 1' }));
    expect(await screen.findByText(/^False: n = 0 gives f\(0\) = 1/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Divisor d'), { target: { value: 'abc' } });
    expect(container.textContent).toMatch(/The divisor d must be a whole number/);
    fireEvent.change(screen.getByLabelText('Polynomial f(n)'), { target: { value: 'n(n+1)' } });
    expect(container.textContent).toMatch(/no brackets/);
    fireEvent.change(screen.getByLabelText('Polynomial f(n)'), { target: { value: '500000n^2 + 500000n' } });
    fireEvent.change(screen.getByLabelText('Divisor d'), { target: { value: '1000000' } });
    expect(await screen.findByText(/^Proved: in every one of the 1,000,000 cases/, undefined, { timeout: 20_000 })).toBeTruthy();
    expectFinite(container);
  }, 30_000);
});
