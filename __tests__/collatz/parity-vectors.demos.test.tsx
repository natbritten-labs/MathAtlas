import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ParityExplorer } from '@/components/CollatzConjecture/ParityVectors/ParityExplorer';
import { BijectionTable } from '@/components/CollatzConjecture/ParityVectors/BijectionTable';
import { DensityDemo } from '@/components/CollatzConjecture/ParityVectors/DensityDemo';
import { exerciseComponent, expectFinite, typeIntoInputs } from '../proofs/driveDemo';

afterEach(cleanup);

describe('Parity Vectors demos', () => {
  it('survives every control', () => {
    for (const Demo of [ParityExplorer, DensityDemo]) exerciseComponent(Demo);
    // The bijection check runs in chunks; drive its controls without waiting for k = 20 to finish.
    exerciseComponent(BijectionTable);
  });

  it('explorer: n and n + 2ᵏ share k parities; n + 2ᵏ⁻¹ splits at the last', () => {
    const { container } = render(<ParityExplorer />);
    expect(container.textContent).toMatch(/27 ≡ 27 \(mod 2¹⁰\)\. Adding 2¹⁰ or 5·2¹⁰ changes none of the first 10 parities/);
    expect(container.textContent).toMatch(/agrees for 9 steps and then differs, exactly at the last one/);
    fireEvent.change(screen.getByLabelText('k, the number of steps'), { target: { value: '1' } });
    expect(container.textContent).toMatch(/agrees for 0 steps and then differs, exactly at the last one/);
    fireEvent.change(screen.getByLabelText('n'), { target: { value: '5' } });
    expect(container.textContent).toMatch(/first drops below 1 at step 2, beyond k/);
    fireEvent.change(screen.getByLabelText('k, the number of steps'), { target: { value: '4' } });
    expect(container.textContent).toMatch(/After 2 steps, 1 of them odd, the coefficient 3¹\/2² is below 1/);
    expect(container.textContent).toMatch(/its stopping time under T is 2/);
    typeIntoInputs(container, ['9'.repeat(300), '2^1000', '']);
    expectFinite(container);
  });

  it('bijection: all 2ᵏ patterns occur once, and any pattern can be built', async () => {
    const { container } = render(<BijectionTable />);
    await waitFor(() => expect(container.textContent).toMatch(/All 16 residues mod 2⁴ checked: 16 different patterns and 0 repeats/), { timeout: 10_000 });
    fireEvent.change(screen.getByLabelText('k'), { target: { value: '14' } });
    await waitFor(() => expect(container.textContent).toMatch(/All 16,384 residues mod 2¹⁴ checked: 16,384 different patterns and 0 repeats/), { timeout: 10_000 });
    expect(container.textContent).toMatch(/as asked\./);
    fireEvent.click(screen.getByRole('button', { name: 'All odd' }));
    expect(container.textContent).toMatch(/The residue is 16383 \(binary 11111111111111\)/);
    fireEvent.click(screen.getByRole('button', { name: 'Step 1: odd' }));
    expect(container.textContent).toMatch(/as asked\./);
    expectFinite(container);
  });

  it('density: F(k) agrees with enumeration and with A076227', () => {
    const { container } = render(<DensityDemo />);
    expect(container.textContent).toMatch(/After 20 steps, 27,328 of the 1,048,576 residue classes mod 2²⁰ are not yet forced down/);
    fireEvent.change(screen.getByLabelText('k, the number of steps'), { target: { value: '10' } });
    expect(container.textContent).toMatch(/64 of the 1,024 residue classes/);
    expect(container.textContent).toMatch(/Running every residue mod 2¹⁰ gives 93\.750%, the same/);
    fireEvent.change(screen.getByLabelText('k, the number of steps'), { target: { value: '300' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Share left (log scale)' }));
    expectFinite(container);
  });
});
