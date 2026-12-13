import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CantorDiagonal } from '@/components/ProofTechniques/DiagonalArguments/CantorDiagonal';
import { PowerSetDiagonal } from '@/components/ProofTechniques/DiagonalArguments/PowerSetDiagonal';
import { HaltingTable } from '@/components/ProofTechniques/DiagonalArguments/HaltingTable';
import { exerciseComponent, expectFinite } from './driveDemo';

afterEach(cleanup);

const radio = (name: string | RegExp) => screen.getByRole('radio', { name });
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('Diagonal arguments demos', () => {
  it('survives every control', () => {
    for (const Demo of [CantorDiagonal, PowerSetDiagonal, HaltingTable]) exerciseComponent(Demo);
  });

  it('builds the diagonal, springs the 0.4999… trap and escapes it', () => {
    const { container } = render(<CantorDiagonal />);
    expect(container.textContent).toMatch(/D uses only the digits 4 and 5/);
    fireEvent.click(button('The 0.4999… list'));
    expect(container.textContent).not.toMatch(/yet it is the same number/);
    fireEvent.click(radio('Rule: 9 − d'));
    expect(container.textContent).toMatch(/yet it is the same number: row 1 is 0\.500000000…/);
    fireEvent.click(radio('Binary sequences'));
    fireEvent.click(button('The 0.4999… list'));
    expect(container.textContent).toMatch(/As a sequence of bits D is new/);
    fireEvent.click(button('Random list'));
    fireEvent.click(button('Add D to the list'));
    expect(container.textContent).toMatch(/D was added as row 7/);
    // Clicking a diagonal cell moves D with it.
    const cells = container.querySelectorAll('svg g[style] rect');
    fireEvent.click(cells[0].parentElement!);
    expect(container.textContent).toMatch(/You changed row 1’s diagonal digit/);
    expectFinite(container);
  });

  it('keeps the diagonal set out of the image, and checks every map', async () => {
    const { container } = render(<PowerSetDiagonal />);
    // f(a) = {a, b}, f(b) = ∅, f(c) = {a, c, d}, f(d) = {b, d}: D = {b}.
    expect(container.textContent).toMatch(/D = \{b\} differs from every row/);
    fireEvent.click(button('Set row b equal to the diagonal set'));
    expect(container.textContent).toMatch(/You set f\(b\) to \{b\}.*D is now ∅/);
    fireEvent.click(radio('Russell: sets that contain themselves'));
    expect(container.textContent).toMatch(/Russell’s paradox/);
    fireEvent.click(button('Check every map for |A| = 4'));
    expect(await screen.findByText(/all 65,536 maps from a 4-element set to its subsets, and 0 of them/, undefined, { timeout: 15_000 })).toBeTruthy();
    expectFinite(container);
  }, 30_000);

  it('the 33-million-map check can be stopped, and a new set size never starts one by itself', async () => {
    const { container } = render(<PowerSetDiagonal />);
    fireEvent.change(screen.getByLabelText('Size of A'), { target: { value: '5' } });
    fireEvent.click(button('Check every map for |A| = 5'));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop the check' }));
    expect(button('Check every map for |A| = 5')).toBeTruthy();
    expect(container.textContent).not.toMatch(/maps checked of/);
    fireEvent.click(button('Check every map for |A| = 5'));
    fireEvent.change(screen.getByLabelText('Size of A'), { target: { value: '4' } });
    expect(screen.queryByRole('button', { name: 'Stop the check' })).toBeNull();
    expect(container.textContent).not.toMatch(/maps checked of/);
  });

  it('differs from every program and contradicts any decider', () => {
    const { container } = render(<HaltingTable />);
    expect(container.textContent).toMatch(/P₀ on 0 is claimed H, so D loops on 0/);
    expect(container.textContent).toMatch(/Goldbach’s conjecture/);
    fireEvent.click(button('Flip the whole diagonal'));
    expect(container.textContent).toMatch(/contradicts 5 settled answers/);
    fireEvent.click(radio('Decider: D halts on its own number'));
    expect(container.textContent).toMatch(/so D, doing the opposite, loops/);
    fireEvent.click(radio('Decider: D loops on its own number'));
    expect(container.textContent).toMatch(/so D, doing the opposite, halts/);
    expectFinite(container);
  });
});
