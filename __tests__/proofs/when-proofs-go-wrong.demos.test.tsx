import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FalseDerivation } from '@/components/ProofTechniques/WhenProofsGoWrong/FalseDerivation';
import { OneWaySteps } from '@/components/ProofTechniques/WhenProofsGoWrong/OneWaySteps';
import { MissingSquare } from '@/components/ProofTechniques/WhenProofsGoWrong/MissingSquare';
import { KempeChains } from '@/components/ProofTechniques/WhenProofsGoWrong/KempeChains';
import { exerciseComponent, expectFinite } from './driveDemo';

afterEach(cleanup);

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next line' }));

describe('When proofs go wrong demos', () => {
  it('survives every control', () => {
    for (const Demo of [FalseDerivation, OneWaySteps, MissingSquare, KempeChains]) exerciseComponent(Demo);
  });

  it('finds the division by zero in 2 = 1, line by line', () => {
    const { container } = render(<FalseDerivation />);
    expect(container.textContent).toMatch(/every line so far is true/);
    for (let i = 0; i < 4; i++) next();
    expect(container.textContent).toMatch(/Line 5 is the first false one \(6 ≠ 3\)/);
    expect(container.textContent).toMatch(/a − b = 3 − 3 = 0/);
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }));
    fireEvent.change(screen.getByLabelText('Value of a'), { target: { value: '0' } });
    for (let i = 0; i < 4; i++) next();
    expect(container.textContent).toMatch(/yet the line it produced is still true/);
    fireEvent.click(screen.getByRole('button', { name: 'Show every line' }));
    expect(container.textContent).toMatch(/A proof is broken at its first illegal step/);
    expectFinite(container);
  });

  it('flags the square root that drops a sign', () => {
    const { container } = render(<FalseDerivation />);
    fireEvent.click(screen.getByRole('radio', { name: 'a = b for any a and b' }));
    fireEvent.change(screen.getByLabelText('Value of a'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Value of b'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show every line' }));
    expect(container.textContent).toMatch(/Line 4 is the first false one/);
    fireEvent.change(screen.getByLabelText('Value of b'), { target: { value: '4' } });
    expect(container.textContent).toMatch(/These numbers slip through/);
  });

  it('separates real and extraneous solutions', () => {
    const { container } = render(<OneWaySteps />);
    expect(container.textContent).toMatch(/x = −1 passes every ⇒ step but fails the original/);
    fireEvent.change(screen.getByLabelText('a in √(x + a)'), { target: { value: '-6' } });
    expect(container.textContent).toMatch(/no real roots/);
    fireEvent.click(screen.getByRole('radio', { name: 'Divide by x' }));
    expect(container.textContent).toMatch(/The case x = 0 was assumed away/);
    fireEvent.change(screen.getByLabelText('c in x² = cx'), { target: { value: '0' } });
    expect(container.textContent).toMatch(/the two methods agree/);
  });

  it('exposes the bend in the missing-square triangles', () => {
    const { container } = render(<MissingSquare />);
    expect(container.textContent).toMatch(/figure B has room for an empty square/);
    expect(container.textContent).toMatch(/outline holds 32 squares \(the triangle would hold 32½\)/);
    expect(container.textContent).toMatch(/outline holds 33 squares/);
    fireEvent.change(screen.getByLabelText('Magnifier zoom'), { target: { value: '20' } });
    expect(container.textContent).toMatch(/Under the magnifier the edge visibly bends/);
    fireEvent.click(screen.getByRole('button', { name: 'Shade the gap' }));
    expect(container.textContent).toMatch(/Together they make the 1 square that moved/);
    fireEvent.click(screen.getByRole('radio', { name: 'Fibonacci sizes' }));
    expect(container.textContent).toMatch(/13 × 5 triangle and 8 × 3 triangle|13 × 5 and 8 × 3/);
    // k = 7: the 13 × 5 triangle has the steeper slope, so figure A, not B, has the extra room.
    expect(container.textContent).toMatch(/Figure B’s edge sags below the diagonal/);
    fireEvent.click(screen.getByRole('button', { name: 'Shade the gap' }));
    fireEvent.change(screen.getByLabelText('Magnifier zoom'), { target: { value: '1' } });
    expect(container.textContent).toMatch(/figure A has room for 1 more filler square/);
    expectFinite(container);
  });

  it('runs Kempe’s argument to the clash, and lets the reader repair it', () => {
    const { container } = render(<KempeChains />);
    const step = () => fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    for (let i = 0; i < 5; i++) step();
    expect(container.textContent).toMatch(/This is the gap Heawood found in 1890/);
    expect(container.textContent).toMatch(/now share colour B/);
    fireEvent.click(screen.getByRole('radio', { name: 'One swap, then the next' }));
    expect(container.textContent).toMatch(/no colour is free/);
    fireEvent.click(screen.getByRole('radio', { name: 'Swap chains yourself' }));
    expect(container.textContent).toMatch(/Click a vertex and try to free a colour for v/);
    fireEvent.click(screen.getByRole('button', { name: 'Next swap of a shortest fix' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next swap of a shortest fix' }));
    expect(container.textContent).toMatch(/is free for v after 2 swaps/);
    fireEvent.click(screen.getByRole('button', { name: 'Reset colouring' }));
    fireEvent.click(screen.getByRole('button', { name: 'v₂, colour B' }));
    fireEvent.click(screen.getByRole('radio', { name: 'A–C' }));
    expect(container.textContent).toMatch(/has no A–C chain/);
    expectFinite(container);
  });
});
