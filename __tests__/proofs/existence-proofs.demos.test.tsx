import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IrrationalPowers } from '@/components/ProofTechniques/ExistenceProofs/IrrationalPowers';
import { TriangleHunt } from '@/components/ProofTechniques/ExistenceProofs/TriangleHunt';
import { RandomColourings } from '@/components/ProofTechniques/ExistenceProofs/RandomColourings';
import { exerciseComponent, expectFinite } from './driveDemo';

afterEach(cleanup);

const radio = (name: string | RegExp) => screen.getByRole('radio', { name });
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('Existence proofs demos', () => {
  it('survives every control', () => {
    for (const Demo of [IrrationalPowers, TriangleHunt, RandomColourings]) exerciseComponent(Demo);
  });

  it('leaves Jarden’s case open until the transcendence theorems settle it', () => {
    const { container } = render(<IrrationalPowers />);
    fireEvent.click(button('Follow case 2'));
    expect(container.textContent).toMatch(/cannot point to this pair either/);
    fireEvent.click(radio('With Kuzmin and Gelfond–Schneider'));
    expect(container.textContent).toMatch(/This is the case that holds/);
    fireEvent.click(button('Follow case 1'));
    expect(container.textContent).toMatch(/this case never happens/);

    fireEvent.click(radio('A family you can decide'));
    // Default sliders: a = 2^(√2/2), b = √2, so aᵇ = 2.
    expect(container.textContent).toMatch(/A witness: a and b are both irrational/);
    fireEvent.click(radio('Elementary facts only'));
    expect(container.textContent).toMatch(/no witness can be\s+certified elementarily/);
    fireEvent.click(button('List every witness in the family'));
    expect(container.textContent).toMatch(/none certified/);
    fireEvent.click(radio('With Kuzmin and Gelfond–Schneider'));
    expect(container.textContent).not.toMatch(/none certified/);

    fireEvent.click(radio('A constructive witness'));
    expect(container.textContent).toMatch(/but 3 divides the right side/);
    fireEvent.change(screen.getByLabelText('m, the value of aᵇ'), { target: { value: '8' } });
    expect(container.textContent).toMatch(/8 is a power of 2/);
    expectFinite(container);
  });

  it('finds triangles, traces the proof and checks every colouring', async () => {
    const { container } = render(<TriangleHunt />);
    expect(container.textContent).toMatch(/The pentagon colouring had none on five vertices/);
    fireEvent.click(button('Trace the proof'));
    expect(container.textContent).toMatch(/at least three share a colour/);
    expect(container.textContent).toMatch(/Either way a triangle appears/);
    fireEvent.click(button('Next vertex'));
    expect(container.textContent).toMatch(/Vertex 2 has five edges/);
    fireEvent.click(button('Check all 32,768 colourings'));
    expect(await screen.findByText(/all 32,768 colourings of K₆ have a one-colour triangle, and the fewest in any is 2/, undefined, { timeout: 20_000 })).toBeTruthy();

    fireEvent.click(radio('K₅, 10 edges'));
    expect(container.textContent).toMatch(/R\(3, 3\) > 5/);
    // Clicking an edge breaks the pentagon colouring.
    fireEvent.click(container.querySelector('[data-edge="0"]')!);
    expect(container.textContent).toMatch(/one-colour triangles? on K₅/);
    fireEvent.click(button('Check all 1,024 colourings'));
    expect(await screen.findByText(/Checked: 12 of the 1,024 colourings of K₅ have none/, undefined, { timeout: 10_000 })).toBeTruthy();
    expectFinite(container);
  }, 40_000);

  it('computes Erdős’s expectation exactly and samples colourings', async () => {
    const { container } = render(<RandomColourings />);
    // k = 4, n = 10: E = 210/32 = 105/16.
    expect(container.textContent).toMatch(/105\/16/);
    expect(container.textContent).toMatch(/the argument proves nothing for n = 10/);
    fireEvent.change(screen.getByLabelText('n, the number of vertices'), { target: { value: '6' } });
    expect(container.textContent).toMatch(/15\/32/);
    expect(container.textContent).toMatch(/R\(4, 4\) > 6/);
    fireEvent.click(button('Draw random colourings'));
    expect(await screen.findByText(/the argument guarantees at least 53\.1%/, undefined, { timeout: 10_000 })).toBeTruthy();
    // Moving a slider cancels the run, so no stale sample sits beside the new E.
    fireEvent.change(screen.getByLabelText('n, the number of vertices'), { target: { value: '7' } });
    expect(container.textContent).not.toMatch(/Sample mean over/);
    fireEvent.change(screen.getByLabelText('k, the clique size'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('n, the number of vertices'), { target: { value: '30' } });
    fireEvent.click(button('Draw random colourings'));
    expect(await screen.findByText(/E = .* < 1/, undefined, { timeout: 10_000 })).toBeTruthy();
    expectFinite(container);
  }, 30_000);
});
