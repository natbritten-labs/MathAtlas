import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SquareDivisibility } from '@/components/ProofTechniques/ProofByContrapositive/SquareDivisibility';
import { FourStatements } from '@/components/ProofTechniques/ProofByContrapositive/FourStatements';
import { ChooseTheRoute } from '@/components/ProofTechniques/ProofByContrapositive/ChooseTheRoute';
import { driveOptions, exerciseComponent, expectFinite, pressButtons } from './driveDemo';

afterEach(cleanup);

describe('Proof by contrapositive demos', () => {
  it('survives every control', () => {
    for (const Demo of [SquareDivisibility, FourStatements, ChooseTheRoute]) exerciseComponent(Demo);
  });

  it('proves “n² even ⇒ n even” and finds the counterexample when m has a square factor', () => {
    const { container } = render(<SquareDivisibility />);
    expect(container.textContent).toMatch(/If n is odd, then n² is odd/);
    expect(container.textContent).toMatch(/For m = 2 there is one case/);
    fireEvent.change(screen.getByLabelText('The divisor m'), { target: { value: '4' } });
    expect(container.textContent).toMatch(/So n = 2 is a counterexample/);
    fireEvent.change(screen.getByLabelText('The divisor m'), { target: { value: '30' } });
    expect(container.textContent).toMatch(/30 has no square factor/);
    fireEvent.change(screen.getByLabelText('The divisor m'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('Your number n (yellow outline)'), { target: { value: '18' } });
    expect(container.textContent).toMatch(/Your n = 18 is another counterexample/);
    expectFinite(container);
  });

  it('pairs the implication with the contrapositive on the reader’s statements', () => {
    const { container } = render(<FourStatements />);
    expect(container.textContent).toMatch(/No counterexample to any of the four/);
    fireEvent.click(screen.getAllByRole('radio', { name: 'n is prime' })[0]);
    fireEvent.click(screen.getAllByRole('radio', { name: 'n is odd' })[1]);
    expect(container.textContent).toMatch(/Both pairs break\. n = 2 has P without Q/);
    fireEvent.click(screen.getAllByRole('radio', { name: 'n is even' })[0]);
    fireEvent.click(screen.getAllByRole('radio', { name: '4 divides n' })[1]);
    expect(container.textContent).toMatch(/The implication fails at n = 2, and the contrapositive fails at the very same n/);
    fireEvent.click(screen.getAllByRole('radio', { name: 'n is a perfect square' })[0]);
    fireEvent.click(screen.getAllByRole('radio', { name: 'n is a sum of two squares' })[1]);
    expect(container.textContent).toMatch(/But the converse fails at n = 2/);
    driveOptions(container);
    expectFinite(container);
  });

  it('checks the contrapositive route and shows where the others stall', () => {
    const { container } = render(<ChooseTheRoute />);
    expect(container.textContent).toMatch(/This route goes through/);
    expect(container.textContent).toMatch(/n² = 4k² \+ 4k \+ 1 = 2\(2k² \+ 2k\) \+ 1/);
    fireEvent.click(screen.getByRole('radio', { name: 'Direct' }));
    expect(container.textContent).toMatch(/This route stalls at line 1/);
    fireEvent.click(screen.getByRole('radio', { name: 'If 5n + 3 is even, then n is odd.' }));
    expect(container.textContent).toMatch(/only by borrowing a fact/);
    fireEvent.click(screen.getByRole('radio', { name: 'If n is odd, then 8 divides n² − 1.' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Direct, n = 2k + 1' }));
    expect(container.textContent).toMatch(/The check fails/);
    fireEvent.click(screen.getByRole('radio', { name: 'Direct, two cases' }));
    expect(container.textContent).toMatch(/n² − 1 = 16j² \+ 8j = 8\(2j² \+ j\)/);
    expect(container.textContent).toMatch(/This route goes through/);
    pressButtons(container);
    expectFinite(container);
  });
});
