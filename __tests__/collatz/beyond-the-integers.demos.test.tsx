import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { OtherStarts } from '@/components/CollatzConjecture/BeyondTheIntegers/OtherStarts';
import { TwoAdic } from '@/components/CollatzConjecture/BeyondTheIntegers/TwoAdic';
import { CollatzFractal } from '@/components/CollatzConjecture/BeyondTheIntegers/CollatzFractal';
import { exerciseComponent, expectFinite, typeIntoInputs } from '../proofs/driveDemo';

afterEach(cleanup);

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('Beyond the Integers demos', () => {
  it('survives every control', () => {
    for (const Demo of [OtherStarts, TwoAdic]) exerciseComponent(Demo);
  });

  it('negative starts and rational cycles', () => {
    const { container } = render(<OtherStarts />);
    expect(container.textContent).toMatch(/−17 reaches the cycle through −136 after 0 steps; the cycle has 11 steps/);
    expect(container.textContent).toMatch(/three cycles, through −1, −5 and −17/);
    // The census of −2000..−1 finds exactly the three negative cycles.
    expect(screen.getByText(/Cycles among −2000 to −1/).parentElement?.textContent).toMatch(/^3/);
    fireEvent.click(screen.getByRole('button', { name: '1/5' }));
    expect(container.textContent).toMatch(/1\/5 reaches the cycle through/);
    expect(container.textContent).toMatch(/\(3p \+ 5\)\/2/);
    fireEvent.change(screen.getByLabelText(/^Start/), { target: { value: '3/4' } });
    expect(container.textContent).toMatch(/denominator must be odd/);
    typeIntoInputs(container, ['', '-1/0', '2^200', 'x/3', '1/2/3']);
    expectFinite(container);
  });

  it('2-adic: Q is a bijection, conjugates T to the shift, and Φ has order 2ᵏ⁻⁴', () => {
    const { container } = render(<TwoAdic />);
    expect(container.textContent).toMatch(/1\/3 ends …101010101011/);
    expect(container.textContent).toMatch(/fixed point of Q/);
    expect(container.textContent).toMatch(/the same string with its final digit removed/);
    expect(container.textContent).toMatch(/measured: 256/);
    expect(screen.getByText(/Residues where Q\(T\(x\)\)/).parentElement?.textContent).toMatch(/^0/);
    fireEvent.click(screen.getByRole('button', { name: '27' }));
    expect(container.textContent).toMatch(/Q sends it to a different 2-adic integer/);
    expectFinite(container);
  });

  it('fractal: renders in chunks to completion and reports the shares', async () => {
    const { container } = render(<CollatzFractal />);
    for (let i = 0; i < 300 && /Drawing row/.test(container.textContent ?? ''); i++) await wait(20);
    expect(container.textContent).toMatch(/Real part −4 to 8/);
    expect(container.textContent).toMatch(/settle onto the cycle 1 ↔ 2/);
    // Chamberland's map repels at −1; the bounded points go to its other attractors.
    expect(container.textContent).toMatch(/attracting fixed point near −1\.28/);
    expect(container.textContent).not.toMatch(/0 or −1, both fixed/);
    fireEvent.click(screen.getByRole('radio', { name: 'Letherman–Schleicher–Wood' }));
    fireEvent.click(screen.getByRole('button', { name: 'Around 1 and 2' }));
    for (let i = 0; i < 300 && /Drawing row/.test(container.textContent ?? ''); i++) await wait(20);
    expect(container.textContent).toMatch(/superattracting basin/);
    expect(container.textContent).toMatch(/mostly settling at 0 or −1, which T fixes/);
    expectFinite(container);
  }, 20_000);
});
