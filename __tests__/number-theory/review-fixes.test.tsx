import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { installFakeCanvas } from './fakeCanvas';
import { BertrandsPostulateDemo } from '@/components/NumberTheory/Distribution/BertrandsPostulateDemo';
import { MultiplicativeFunctionPlotter } from '@/components/NumberTheory/Multiplicative/MultiplicativeFunctionPlotter';
import { PrimesInStep } from '@/components/NumberTheory/Progressions/PrimesInStep';
import { RepeatingDecimalWheel } from '@/components/NumberTheory/Powers/RepeatingDecimalWheel';
import { SquaresFromPieces } from '@/components/NumberTheory/Testing/SquaresFromPieces';
import { foldSquare, lucasLehmer } from '@/lib/number-theory/aliquot';
import { factorB } from '@/lib/number-theory/big';
import { rhoMeeting, rhoPath, rhoRun } from '@/lib/number-theory/factoring';
import { polynomialRun } from '@/lib/number-theory/landscape';
import { cattleMultiple, herdReport } from '@/lib/number-theory/pell';
import { isPrime, sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { eisenstein, evenColumns } from '@/lib/number-theory/reciprocity';
import { parseExpression, valuesUpTo } from '@/lib/number-theory/weave';

beforeAll(() => installFakeCanvas());
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const type = (value: string) => fireEvent.change(document.querySelector('input[type="text"], input:not([type])')!, { target: { value } });
const read = (s: string) => { const e = parseExpression(s); if ('error' in e) throw new Error(e.error); return e; };

describe('sums that must stay exact', () => {
  it('large powers that cancel give only true solutions', () => {
    expect([...valuesUpTo(read('x^60 + 7 - x^60'), 119, 60).keys()]).toEqual([7]);
    expect([...valuesUpTo(read('(x^20)^3 - x^60 + y^2'), 119, 60).keys()].sort((a, b) => a - b)).toEqual([0, 1, 4, 9, 16, 25, 36, 49, 64, 81, 100]);
    expect(valuesUpTo(read('0 - x^60 - 5'), 119, 60).size).toBe(0);
  });

  it('counts every positive value of a polynomial, and no others', () => {
    expect(polynomialRun({ a: 0, b: 1, c: 0 }, isPrime, 1_500_000).tried).toBe(1_500_000);
    const run = polynomialRun({ a: 1, b: 0, c: -100 }, isPrime, 1000);
    expect(run).toMatchObject({ tried: 23, primes: 0, firstRun: 0 });
  });

  it('two walkers meet when the run on n finds its factor', () => {
    for (const n of [8051, 603089, 15, 21, 289, 4294967297, 1000036000099]) for (const c of [1, 2, 3, 7]) {
      const run = rhoRun(BigInt(n), c, 2, 60_000);
      if (run.capped) continue;
      expect(Math.min(...factorB(BigInt(n)).factors.map((f) => rhoMeeting(Number(f.p), c, 60_000))), `${n}, ${c}`).toBe(run.steps.length);
    }
    const { tail, loop } = rhoPath(1000000007, 1);
    expect(rhoMeeting(1000000007, 1, 1e6)).toBe(Math.max(1, Math.ceil(tail / loop)) * loop);
  });

  it('the long rho path is the exact one', () => {
    const p = 1000000007;
    const { points } = rhoPath(p, 5);
    for (let k = 1; k < 2000; k++) expect(points[k]).toBe(Number((BigInt(points[k - 1]) ** BigInt(2) + BigInt(5)) % BigInt(p)));
  });
});

describe('pictures of proofs', () => {
  it('Eisenstein’s half turn fills the block under the diagonal and keeps odd odd', () => {
    const primes = sieveOfEratosthenes(60).slice(1);
    for (const p of primes) for (const q of primes) {
      if (p === q) continue;
      const { under, staying, turning } = evenColumns(p, q);
      const after = [...staying, ...turning.map(([x, y]) => [p - x, q - y])].map(([x, y]) => `${x},${y}`);
      const block: string[] = [];
      for (let x = 1; x < p / 2; x++) for (let y = 1; y * p < x * q; y++) block.push(`${x},${y}`);
      expect(after.sort(), `${p}, ${q}`).toEqual(block.sort());
      expect(after.length).toBe(eisenstein(p, q).below);
      expect(under % 2).toBe(after.length % 2);
    }
  });

  it('folding the square gives the next row of the Lucas–Lehmer test', () => {
    for (const p of [3, 5, 7, 11, 13, 61, 127]) {
      const rows = lucasLehmer(p);
      for (let k = 0; k + 1 < rows.length; k++) expect(foldSquare(rows[k], p).next).toBe(rows[k + 1]);
    }
  });

  it('the whole herd meets nine conditions and ends as published', () => {
    const { digits, met } = herdReport(cattleMultiple());
    expect(met).toEqual(Array(9).fill(true));
    expect(digits.all).toHaveLength(206545);
    // Leading digits as in H. W. Lenstra, Solving the Pell equation (2002); last ones as in Ilan Vardi, Archimedes' cattle problem (1998).
    expect(digits.all.startsWith('77602714')).toBe(true);
    expect(digits.all.endsWith('6719455081800')).toBe(true);
    expect(herdReport(BigInt(1)).met.filter(Boolean)).toHaveLength(7);
  });
});

describe('what the demos say', () => {
  it('a function that has no value at some prime power is refused', () => {
    render(<MultiplicativeFunctionPlotter />);
    fireEvent.click(screen.getByRole('radio', { name: 'Your own' }));
    for (const [text, why] of [['1/(k-3)', /p = 2, k = 3 that has no value/], ['1/(p-1009)', /p = 1009, k = 1 that has no value/], ['p^p', /too large|no value/]] as const) {
      type(text);
      expect(page(), text).toMatch(why);
      expect(page()).not.toMatch(/NaN|Infinity/);
    }
  });

  it('the ring of digits always has a whole number on top', () => {
    render(<RepeatingDecimalWheel />);
    const canvas = document.querySelector('canvas')!;
    fireEvent.pointerDown(canvas, { clientX: 300, clientY: 150, button: 0, pointerId: 1, isPrimary: true });
    for (let y = 152; y < 200; y += 7) {
      fireEvent.pointerMove(canvas, { clientX: 300, clientY: y, buttons: 1, pointerId: 1, isPrimary: true });
      expect(page()).toMatch(/\d+\/61 = 0\./);
    }
  });

  it('at n = 2 the prime 2 is not said to cancel', () => {
    render(<BertrandsPostulateDemo />);
    fireEvent.change(screen.getByLabelText('n'), { target: { value: '2' } });
    // C(4, 2) = 6 = 2 × 3.
    expect(page()).toContain('0.8 digits');
  });

  it('a run of the reader’s own stops at a true multiple', async () => {
    render(<PrimesInStep />);
    await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
    fireEvent.change(screen.getByLabelText(/choose the step/), { target: { value: '7' } });
    expect(page()).toMatch(/one of every two terms is even/);
    expect(page()).not.toMatch(/NaN|undefined/);
  });

  it('the sieve splits its number from rows the reader picks', () => {
    render(<SquaresFromPieces />);
    fireEvent.click(screen.getByRole('button', { name: 'Show a choice that works' }));
    expect(page()).toContain('87,463 = ');
    fireEvent.click(screen.getByRole('button', { name: 'Clear the rows' }));
    const row = screen.getAllByRole('button', { name: /^Row for/ })[0];
    fireEvent.click(row);
    expect(row.getAttribute('aria-pressed')).toBe('true');
    expect(page()).toContain('Not a square yet');
    for (const [bad, why] of [['7919', /prime/], ['8052', /2 divides/], ['12', /4 to 9 digits/], ['', /./], ['4999'.repeat(4), /digits/]] as const) {
      type(bad);
      expect(page(), bad).toMatch(why);
    }
    type('1649');
    fireEvent.click(screen.getByRole('button', { name: /Show/ }));
    expect(page()).toMatch(/1,649 = (17 × 97|97 × 17)/);
  });
});
