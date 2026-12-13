import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ParityAlgebra } from '@/components/ProofTechniques/DirectProof/ParityAlgebra';
import { ProofBuilder } from '@/components/ProofTechniques/DirectProof/ProofBuilder';
import { IdentityChecker } from '@/components/ProofTechniques/DirectProof/IdentityChecker';
import { exerciseComponent, expectFinite, typeIntoInputs } from './driveDemo';

afterEach(cleanup);

describe('Direct Proof demos', () => {
  it('survives every control', () => {
    for (const Demo of [ParityAlgebra, ProofBuilder, IdentityChecker]) exerciseComponent(Demo);
  });

  it('parity algebra: case tables, constant remainders and large input', () => {
    const { container } = render(<ParityAlgebra />);
    expect(container.textContent).toMatch(/4ab \+ 2a \+ 2b \+ 1 = 2\(2ab \+ a \+ b\) \+ 1/);
    expect(container.textContent).toMatch(/The remainder depends on the case/);
    fireEvent.click(screen.getByRole('radio', { name: 'n² + n' }));
    expect(container.textContent).toMatch(/is always even/);
    fireEvent.click(screen.getByRole('radio', { name: 'n³ − n' }));
    fireEvent.click(screen.getByRole('radio', { name: 'remainders mod 3' }));
    expect(container.textContent).toMatch(/always leaves remainder 0 on division by 3/);
    const input = container.querySelector('input[type="text"]')!;
    fireEvent.change(input, { target: { value: 'm^40 n^40' } });
    expect(container.textContent).toMatch(/smaller expression/);
    fireEvent.change(input, { target: { value: 'x + 1' } });
    expect(container.textContent).toMatch(/Use only the letters m, n/);
    expectFinite(container);
  });

  it('proof builder: the model proof completes, a wrong expansion is caught, typed lines are checked', () => {
    const { container } = render(<ProofBuilder />);
    const add = (text: string) => fireEvent.click(screen.getByRole('button', { name: text }));
    add('Assume m and n are odd.');
    add('Then m = 2a + 1 and n = 2b + 1 for some integers a and b.');
    add('So mn = (2a + 1)(2b + 1).');
    add('= 4ab + 1');
    expect(container.textContent).toMatch(/does not equal the line before/);
    fireEvent.click(screen.getByRole('button', { name: 'Remove line 4' }));
    fireEvent.change(container.querySelector('input[type="text"]')!, { target: { value: '= 2(2ab + a + b) + 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add my line' }));
    add('Since 2ab + a + b is an integer, mn is odd.');
    expect(container.textContent).toMatch(/this is a complete direct proof/);
    typeIntoInputs(container);
    fireEvent.click(screen.getByRole('radio', { name: 'a | b and b | c give a | c' }));
    add('Assume a divides b and b divides c.');
    add('Then b = ak and c = bk for some integer k.');
    expect(container.textContent).toMatch(/stands for two different multipliers/);
    expectFinite(container);
  });

  it('identity checker: the freshman’s dream fails exactly and holds modulo 2', () => {
    const { container } = render(<IdentityChecker />);
    expect(container.textContent).toMatch(/Not an identity/);
    expect(container.textContent).toMatch(/counterexample:/);
    fireEvent.click(screen.getByRole('radio', { name: 'modulo 2' }));
    expect(container.textContent).toMatch(/freshman’s dream/);
    fireEvent.click(screen.getByRole('radio', { name: 'exactly' }));
    fireEvent.click(screen.getByRole('radio', { name: /a³ − b³/ }));
    expect(container.textContent).toMatch(/same polynomial/);
    const [left, right] = container.querySelectorAll('input[type="text"]');
    fireEvent.change(left, { target: { value: 'n^2' } });
    fireEvent.change(right, { target: { value: 'n' } });
    fireEvent.click(screen.getByRole('radio', { name: 'modulo 2' }));
    expect(container.textContent).toMatch(/every remainder of every letter/);
    // Twelve letters: too many classes to list, decided exactly by reduction instead.
    const letters = 'abcdefghijkl'.split('');
    fireEvent.change(left, { target: { value: `(${letters.join(' + ')})^2` } });
    fireEvent.change(right, { target: { value: letters.map((v) => `${v}^2`).join(' + ') } });
    expect(container.textContent).toMatch(/reducing it with Fermat/);
    fireEvent.click(screen.getByRole('radio', { name: 'modulo 3' }));
    expect(container.textContent).toMatch(/Not an identity/);
    expectFinite(container);
  });
});
