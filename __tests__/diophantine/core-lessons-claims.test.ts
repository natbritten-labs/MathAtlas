import { describe, expect, it } from 'vitest';
import { bestApproximationsFirstKind, convergentExponents, MAX_PIGEON_Q, MAX_SWEEP_Q, nearestFraction, pigeonhole, sweep } from '@/lib/diophantine/approx';
import { approximants, convergents } from '@/lib/diophantine/cf';
import { farey, fordTangent, sternBrocotPath, runLengths } from '@/lib/diophantine/farey';
import { liouvilleConstant, liouvilleRows, truncations, GROWTHS, type Growth } from '@/lib/diophantine/liouville';
import { FREIMAN, markovLagrange, markovTree, periodicLagrange, type MarkovNode } from '@/lib/diophantine/markov';
import { numberCF, numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { log10Error, toNumber } from '@/lib/diophantine/real';
import { bestExponentBy, countAbove, rothSolutions, siegelExponent } from '@/lib/diophantine/roth';
import { seededRandom } from '@/lib/diophantine/metric';

/** Claims made in the text and callouts of the first six lessons, checked against the library. */

describe('How Close Can a Fraction Get?', () => {
  it('the records for φ and √2 level off at 1/√5 and 1/√8, with the lowest one early', () => {
    for (const [id, limit, lowest] of [
      ['phi', 1 / Math.sqrt(5), '5/3'],
      ['sqrt2', 1 / Math.sqrt(8), '3/2'],
    ] as const) {
      const records = sweep(numberValue(id, 60), 20_000).filter((p) => p.record && p.q > 1);
      const best = records.reduce((b, p) => (p.scaled < b.scaled ? p : b));
      expect(`${best.p}/${best.q}`).toBe(lowest);
      expect(records[records.length - 1].scaled).toBeCloseTo(limit, 6);
    }
  });

  it('22/7 and 355/113 land inside the band, and no record falls between 113 and 33,102 for π', () => {
    const pi = numberValue('pi', 60);
    expect(nearestFraction(pi, 7).scaled).toBeLessThan(1);
    expect(nearestFraction(pi, 113).scaled).toBeLessThan(0.004);
    const records = sweep(pi, MAX_SWEEP_Q).filter((p) => p.record).map((p) => p.q);
    expect(records).toEqual([1, 7, 106, 113]);
  });

  it('the pigeonhole always finds q ≤ Q with q²·|α − p/q| < 1, from Q = 1 to the cap', () => {
    for (const id of ['pi', 'sqrt2', 'phi', 'e', 'log2'] as NumberId[]) {
      for (const Q of [1, 2, 10, 57, MAX_PIGEON_Q]) {
        const r = pigeonhole(numberValue(id, 60), Q);
        expect(r.q).toBeGreaterThanOrEqual(1);
        expect(r.q).toBeLessThanOrEqual(Q);
        expect(r.dist).toBeLessThan(1 / Q);
        expect(r.q * r.dist).toBeLessThan(1);
      }
    }
  });
});

describe('Continued Fractions and Best Approximations', () => {
  it('names the right semiconvergents of π', () => {
    const terms = numberCF('pi', 80);
    const semis = approximants(terms, BigInt(200)).filter((a) => a.kind === 'semi').map((a) => `${a.p}/${a.q}`);
    for (const f of ['4/1', '7/2', '10/3', '13/4', '16/5', '19/6', '25/8', '47/15', '69/22', '311/99']) expect(semis).toContain(f);
    const best = bestApproximationsFirstKind(numberValue('pi', 80), terms, BigInt(200)).map((a) => `${a.p}/${a.q}`);
    expect(best).toContain('13/4');
    expect(best).toContain('16/5');
    // 291 semiconvergents between 333/106 and 103993/33102, from π’s 292
    expect(approximants(terms, BigInt(40_000)).filter((a) => a.kind === 'semi' && a.index === 4)).toHaveLength(291);
  });
});

describe('Farey Sequences and Ford Circles', () => {
  it('Farey neighbours have touching Ford circles, and the Stern–Brocot runs are the partial quotients', () => {
    const f = farey(12);
    for (let i = 0; i + 1 < f.length; i++) expect(fordTangent(f[i], f[i + 1])).toBe(true);
    const pi = numberCF('pi', 80).slice(0, 6).map(Number);
    const path = sternBrocotPath(pi, 400);
    expect(runLengths(path.steps.map((s) => s.dir)).slice(0, 4)).toEqual([3, 7, 15, 1]);
  });
});

describe('The Golden Ratio Is Hardest', () => {
  it('down the right edge of the Markov tree the Lagrange values are already close to 3, not to √8', () => {
    let n: MarkovNode = markovTree(6);
    const values: number[] = [];
    while (n.children.length) {
      n = n.children[1];
      values.push(periodicLagrange(n.word));
      expect(periodicLagrange(n.word)).toBeCloseTo(markovLagrange(Number(n.triple[2])), 9);
    }
    expect(values[0]).toBeGreaterThan(2.999);
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThan(values[i - 1]);
  });

  it('periods with partial quotients up to 3 or 4 can reach Hall’s ray, but with 1s and 2s they cannot', () => {
    expect(periodicLagrange([3, 1])).toBeGreaterThan(FREIMAN);
    expect(periodicLagrange([4, 1])).toBeGreaterThan(FREIMAN);
    expect(periodicLagrange([4])).toBeLessThan(FREIMAN); // √20
    const rand = seededRandom(7);
    for (let i = 0; i < 300; i++) {
      const word = Array.from({ length: 1 + Math.floor(rand() * 12) }, () => 1 + Math.floor(rand() * 2));
      const v = periodicLagrange(word);
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeLessThan(FREIMAN);
    }
  });
});

describe('Liouville Numbers', () => {
  it('no convergent goes below Liouville’s explicit floor', () => {
    for (const id of ['sqrt2', 'phi', 'cbrt2', 'plastic', 'root4of2'] as NumberId[]) {
      const alpha = numberValue(id, 400);
      const poly = NUMBERS[id].poly!;
      const c = liouvilleConstant(poly, toNumber(alpha));
      const rows = liouvilleRows(alpha, poly, convergents(numberCF(id, 400)).slice(1, 61));
      expect(rows.length).toBe(60);
      for (const r of rows) {
        expect(r.integer).not.toBe(BigInt(0));
        expect(r.log10scaled).toBeGreaterThan(Math.log10(c));
      }
    }
  });

  it('the k-th truncation of Σ10^(−k!) first beats q^(−d) at k = d', () => {
    const rows = truncations('factorial', 10, 9);
    for (let d = 2; d <= 9; d++) expect(rows.find((r) => r.exponent > d)?.k).toBe(d);
  });

  it('every growth and base on the sliders gives finite exponents', () => {
    for (const g of Object.keys(GROWTHS) as Growth[]) {
      for (let b = 2; b <= 10; b++) {
        const rows = truncations(g, b, 8);
        expect(rows.length).toBe(8);
        for (const r of rows) expect(Number.isFinite(r.exponent)).toBe(true);
      }
    }
    expect(truncations('cubic-exp', 2, 8).every((r) => Math.abs(r.exponent - 3) < 1e-4)).toBe(true);
    expect(truncations('double', 2, 8).every((r) => r.exponent <= 2 + 1e-12)).toBe(true);
  });
});

describe('Thue, Siegel and Roth', () => {
  it('has the exponents of the race right', () => {
    expect(siegelExponent(3)).toBeCloseTo(2.5, 12);
    expect(siegelExponent(12)).toBeCloseTo(Math.min(...[1, 2, 3, 4, 5].map((s) => 12 / (s + 1) + s)), 12);
    expect(bestExponentBy(1908, 3).value).toBe(3);
    expect(bestExponentBy(1909, 3).value).toBe(2.5);
    expect(bestExponentBy(1947, 3).value).toBeCloseTo(Math.sqrt(6), 12);
    expect(bestExponentBy(1955, 7).value).toBe(2);
  });

  it('7/5 is within 0.0142 of √2, and ∛2 has a 534 with a solution near 10¹⁷ before it', () => {
    expect(Math.abs(Math.SQRT2 - 1.4).toFixed(4)).toBe('0.0142');
    const terms = numberCF('cbrt2', 260);
    expect(terms[35]).toBe(BigInt(534));
    const c = convergents(terms)[34];
    expect(c.q.toString().length).toBe(17);
    const exponent = -log10Error(numberValue('cbrt2', 260), c.p, c.q) / Math.log10(Number(c.q));
    expect(exponent).toBeGreaterThan(2.15);
  });

  it('the measured exponents far out sit just above 2, and the 10¹⁰ and 10¹⁰⁰ counts agree at μ = 2.2', () => {
    for (const id of ['sqrt2', 'cbrt2', 'root4of2'] as NumberId[]) {
      const ex = convergentExponents(numberValue(id, 260), numberCF(id, 260)).filter((e) => e.log10q > 20 && e.log10q < 100);
      const max = Math.max(...ex.map((e) => e.exponent));
      expect(max).toBeGreaterThan(2);
      expect(max).toBeLessThan(2.2);
    }
    const s = rothSolutions(numberValue('cbrt2', 260), numberCF('cbrt2', 260), 2.05, 100);
    expect(s.complete).toBe(true);
    expect(countAbove(s.solutions, 2.2, 10)).toBe(countAbove(s.solutions, 2.2, 100));
  });
});
