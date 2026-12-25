import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { installFakeCanvas } from './fakeCanvas';
import { CattleOfTheSun } from '@/components/NumberTheory/Fractions/CattleOfTheSun';
import { ContinuedFractionBuilder } from '@/components/NumberTheory/Fractions/ContinuedFractionBuilder';
import { KeepingInStep } from '@/components/NumberTheory/Fractions/KeepingInStep';
import { PellEquationSolver } from '@/components/NumberTheory/Fractions/PellEquationSolver';
import { EuclideanAlgorithmStepper } from '@/components/NumberTheory/Euclid/EuclideanAlgorithmStepper';
import { FourSquaresFloor } from '@/components/NumberTheory/Squares/FourSquaresFloor';
import { Windmills } from '@/components/NumberTheory/Squares/Windmills';
import { PollardsRho } from '@/components/NumberTheory/Testing/PollardsRho';
import { ProofOfPrimality } from '@/components/NumberTheory/Testing/ProofOfPrimality';
import { WitnessMap } from '@/components/NumberTheory/Testing/WitnessMap';
import { SwingTheLine } from '@/components/NumberTheory/Triples/SwingTheLine';
import { TreeOfTriples } from '@/components/NumberTheory/Triples/TreeOfTriples';
import { factorB, isPrimeB } from '@/lib/number-theory/big';

beforeAll(() => installFakeCanvas());
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterEach(cleanup);

const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const type = (value: string) => fireEvent.change(document.querySelector('input[type="text"], input:not([type])')!, { target: { value } });
const slide = (label: string | RegExp, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });

describe('what the demos say away from their first settings', () => {
  it('Pollard’s walk is offered only composite numbers, and says so when it is given a prime', () => {
    render(<PollardsRho />);
    expect(page()).not.toContain('nothing to find');
    for (const radio of screen.getAllByRole('radio')) {
      fireEvent.click(radio);
      expect(page(), radio.textContent ?? '').not.toContain('nothing to find');
    }
    type('1294609');
    expect(page()).toMatch(/that is prime, so there is nothing to find/i);
    expect(isPrimeB(BigInt(1294609))).toBe(true);
    expect(factorB(BigInt(603089)).factors.map((f) => Number(f.p))).toEqual([683, 883]);
  });

  it('a certificate is refused for composites and for 1', () => {
    render(<ProofOfPrimality />);
    type('561');
    expect(page()).toMatch(/not prime/);
    type('1');
    expect(page()).toMatch(/use 3 or more/i);
    type('65537');
    expect(page()).toContain('This tree proves that 65,537 is prime');
  });

  it('every number offered to the witnesses is judged rightly', () => {
    render(<WitnessMap />);
    for (const [n, verdict] of [['561', 'composite'], ['2^61-1', 'prime'], ['2^67-1', 'composite'], ['9', 'composite']]) {
      type(n);
      expect(page(), n).toContain(`The verdict${verdict}`);
    }
  });

  it('Euclid’s rectangle may be a square', () => {
    render(<EuclideanAlgorithmStepper />);
    const canvas = document.querySelector('canvas')!;
    for (let i = 0; i < 24; i++) fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
    expect(page()).toContain('Already a square');
    pick('144×89');
    expect(page()).toContain('neighbouring Fibonacci numbers');
  });

  it('dragging the corner of the rectangle resizes it', () => {
    render(<EuclideanAlgorithmStepper />);
    const canvas = document.querySelector('canvas')!;
    const before = page();
    fireEvent.pointerDown(canvas, { clientX: 200, clientY: 100, button: 0, pointerId: 1, isPrimary: true });
    fireEvent.pointerUp(canvas, { clientX: 200, clientY: 100, pointerId: 1, isPrimary: true });
    expect(page()).not.toBe(before);
    expect(page()).not.toContain('84 = 1 × 60');
  });

  it('the windmills of the smallest prime work', () => {
    render(<Windmills />);
    slide(/A prime that leaves 1/, 0);
    expect(page()).toContain('= 5');
    expect(page()).toContain('an odd number');
  });

  it('four squares are found for 0, for 7 and for sixty digits', () => {
    render(<FourSquaresFloor />);
    type('7');
    expect(page()).toContain('really needs all four');
    for (const n of ['0', '1', '9'.repeat(60)]) {
      type(n);
      expect(page(), n).not.toMatch(/NaN|undefined/);
    }
  });

  it('a circle without rational points offers no line, and coming back restores it', () => {
    render(<SwingTheLine />);
    pick('x² + y² = 3');
    expect(page()).toContain('nothing to turn a line about');
    pick('x² − 2y² = 1');
    for (let i = 0; i < 130; i++) press('Next slope');
    expect(page()).not.toMatch(/NaN|undefined/);
    pick('x² + y² = 1');
    expect(page()).toContain('sides 3, 4 and 5');
  });

  it('the tree finds triangles, reduces multiples and turns away the rest', () => {
    render(<TreeOfTriples />);
    type('6 8 10');
    expect(page()).toContain('root of the tree');
    type('3 4 6');
    expect(page()).toMatch(/not the sides of a right triangle/i);
    type('119, 120, 169');
    expect(page()).toContain('the two legs stay 1 apart, 119 and 120');
    type('7 24 25');
    expect(page()).toContain('stay 1 apart, 24 and 25');
    type('35 12 37');
    expect(page()).toContain('stay 2 apart, 35 and 37');
    for (let i = 0; i < 40; i++) { const b = screen.getByRole('button', { name: /Second child/ }); if (!(b as HTMLButtonElement).disabled) fireEvent.click(b); }
    expect(page()).not.toMatch(/NaN|e\+/);
  });

  it('continued fractions end for fractions and are exact there', () => {
    render(<ContinuedFractionBuilder />);
    expect(page()).toContain('355/113');
    type('415/93');
    slide('Terms kept', 4);
    expect(page()).toContain('The expansion ends here');
    type('5');
    expect(page()).toContain('5/1');
    pick('π');
    press('Best place to cut');
    expect(page()).toContain('355/113');
  });

  it('names the calendars at the right cycles', () => {
    render(<KeepingInStep />);
    expect(page()).toContain('8 leap years in every 33');
    slide(/Longest cycle/, 420);
    const canvas = document.querySelector('canvas')!;
    for (let i = 0; i < 37; i++) fireEvent.keyDown(canvas, { key: 'ArrowUp' });
    for (let i = 0; i < 3; i++) fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
    expect(page()).toContain('97 leap years in every 400');
    pick('Moon and Sun');
    expect(page()).toContain('7 of every 19 years');
    pick('Notes in an octave');
    expect(page()).toContain('flat by 1.96 cents');
    pick('Gears for Saturn');
    expect(page()).toContain('Gears of 206 and 7 teeth');
  });

  it('Pell’s equation says no for squares and solves 61', () => {
    render(<PellEquationSolver />);
    expect(page()).toContain('1,766,319,049');
    slide('d', 49);
    expect(page()).toContain('49 is a square');
    slide('d', 3);
    expect(page()).toContain('Solved after 1 stage,');
  });

  it('the cattle meet all nine conditions in the end', async () => {
    render(<CattleOfTheSun />);
    expect(page()).toContain('50,389,082');
    expect(page()).toContain('7 of 9');
    pick('Add the square');
    expect(page()).toContain('8 of 9');
    pick('All nine');
    await screen.findByText('9 of 9');
    expect(page()).toContain('206,545');
    press('Go to the last digit');
    expect(page()).toContain('719455081800');
  });
});
