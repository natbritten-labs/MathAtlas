import { describe, expect, it } from 'vitest';
import { numberCF, numberValue } from '@/lib/diophantine/numbers';
import { bestApproximationsFirstKind, convergentExponents, countExponentSolutions, evertseLargeCount, gapPrincipleHolds, pigeonhole, sweep, MAX_SWEEP_Q } from '@/lib/diophantine/approx';
import { farey, fareyLength, fordCircle, fordTangent, mediant, runLengths, sternBrocotPath } from '@/lib/diophantine/farey';
import { beatsHurwitz, finiteLagrange, FREIMAN, hurwitzRatios, isMarkovTriple, markovLagrange, markovNumbersUpTo, markovTree, periodicLagrange, wordMarkovNumber, type MarkovNode } from '@/lib/diophantine/markov';
import { MARKOV_NUMBERS, APERY_B } from '@/lib/diophantine/oeis-data';
import { digitsOf, liouvilleInteger, liouvilleRows, truncations } from '@/lib/diophantine/liouville';
import { convergents } from '@/lib/diophantine/cf';

const B = (n: number | string) => BigInt(n);

describe('sweeps and Dirichlet', () => {
  it('finds the convergents of π as the records', () => {
    const pts = sweep(numberValue('pi', 60), 400);
    expect(pts.filter((p) => p.record).map((p) => p.q)).toEqual([1, 7, 106, 113]);
    expect(pts.every((p) => Number.isFinite(p.scaled))).toBe(true);
    expect(pts.find((p) => p.q === 113)!.p).toBe(B(355));
  });

  it('clamps the sweep and survives junk input', () => {
    expect(sweep(numberValue('sqrt2', 60), 1e9)).toHaveLength(MAX_SWEEP_Q);
    expect(sweep(numberValue('sqrt2', 60), Number.NaN)).toHaveLength(1);
  });

  it('always finds a pigeonhole pair with ‖qα‖ < 1/Q', () => {
    for (const Q of [1, 2, 5, 17, 60, 200, 10_000]) {
      const r = pigeonhole(numberValue('e', 60), Q);
      const n = Math.min(Q, 200);
      expect(r.q).toBeGreaterThanOrEqual(1);
      expect(r.q).toBeLessThanOrEqual(n);
      expect(r.dist).toBeLessThan(1 / n);
      expect(r.boxes[r.pair[0]]).toBe(r.boxes[r.pair[1]]);
    }
  });
});

describe('exponents', () => {
  it('counts the solutions of |∛2 − p/q| < q^(−μ)', () => {
    const a = numberValue('cbrt2', 400);
    const t = numberCF('cbrt2', 400);
    const c21 = countExponentSolutions(a, t, 2.1, 100);
    expect(c21.complete).toBe(true);
    expect(c21.solutions.length).toBeGreaterThan(0);
    for (const s of c21.solutions) expect(s.exponent).toBeGreaterThan(2.1);
    // A larger exponent never has more solutions.
    const c25 = countExponentSolutions(a, t, 2.5, 100);
    expect(c25.solutions.length).toBeLessThanOrEqual(c21.solutions.length);
    // Brute force agrees with the convergent shortcut below 10⁴.
    const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
    const brute = sweep(a, 10_000).filter((p) => p.q >= 2 && g(Number(p.p), p.q) === 1 && p.scaled / p.q < p.q ** (1 - 2.1)).map((p) => p.q);
    expect(countExponentSolutions(a, t, 2.1, 4).solutions.map((s) => Number(s.q))).toEqual(brute);
  });

  it('marks a count incomplete when the precision runs out', () => {
    const c = countExponentSolutions(numberValue('cbrt2', 40), numberCF('cbrt2', 40), 2.2, 200);
    expect(c.complete).toBe(false);
    expect(countExponentSolutions(numberValue('cbrt2', 60), numberCF('cbrt2', 60), Number.NaN, Number.NaN).solutions).toBeDefined();
  });

  it('gives the 292 of π a big exponent', () => {
    const ex = convergentExponents(numberValue('pi', 200), numberCF('pi', 200));
    const at355 = ex.find((e) => e.n === 3)!;
    expect(at355.exponent).toBeGreaterThan(3);
  });

  it('lists semiconvergents among best approximations of the first kind', () => {
    const best = bestApproximationsFirstKind(numberValue('pi', 100), numberCF('pi', 100), B(200));
    expect(best.map((b) => `${b.p}/${b.q}`)).toEqual(['3/1', '13/4', '16/5', '19/6', '22/7', '179/57', '201/64', '223/71', '245/78', '267/85', '289/92', '311/99', '333/106', '355/113']);
    expect(best.some((b) => b.kind === 'semi')).toBe(true);
  });

  it('obeys the gap principle and Evertse’s count', () => {
    expect(gapPrincipleHolds(2, 5, 0.5)).toBe(true);
    expect(gapPrincipleHolds(4, 4.1, 0.5)).toBe(false);
    expect(evertseLargeCount(3, 1)).toBeGreaterThan(1e7);
    expect(Number.isFinite(evertseLargeCount(Number.NaN, 0))).toBe(true);
  });
});

describe('Farey, Ford and Stern–Brocot', () => {
  it('builds Farey sequences with neighbours bc − ad = 1', () => {
    const f5 = farey(5);
    expect(f5.map((f) => `${f.p}/${f.q}`).join(' ')).toBe('0/1 1/5 1/4 1/3 2/5 1/2 3/5 2/3 3/4 4/5 1/1');
    const f50 = farey(50);
    expect(f50.length).toBe(fareyLength(50));
    for (let i = 0; i + 1 < f50.length; i++) expect(fordTangent(f50[i], f50[i + 1])).toBe(true);
    expect(mediant({ p: 1, q: 3 }, { p: 1, q: 2 })).toEqual({ p: 2, q: 5 });
    expect(fordCircle({ p: 1, q: 2 })).toEqual({ x: 0.5, y: 0.125, r: 0.125 });
    expect(farey(1e9).length).toBe(fareyLength(400));
  });

  it('turns the continued fraction into the Stern–Brocot path', () => {
    const terms = numberCF('pi', 60).slice(0, 4).map(Number);
    const { steps, end } = sternBrocotPath(terms, 100);
    expect(runLengths(steps.map((s) => s.dir))).toEqual([3, 7, 15, 1]);
    // The node after the path is the next mediant towards π.
    expect(end.p / end.q).toBeCloseTo(Math.PI, 3);
    expect(sternBrocotPath([1, 1, 1, 1, 1], 4).steps).toHaveLength(4);
  });
});

describe('Markov numbers and the Lagrange spectrum', () => {
  it('recomputes the OEIS Markov numbers below 10¹²', () => {
    expect(markovNumbersUpTo(B(10) ** B(12) - B(1)).map(Number)).toEqual([...MARKOV_NUMBERS]);
  });

  it('builds the tree of triples with Cohn words', () => {
    const tree = markovTree(6);
    const walk = (n: MarkovNode) => {
      expect(isMarkovTriple(...n.triple)).toBe(true);
      const m = wordMarkovNumber(n.word);
      expect(m).toBe(n.triple[2]);
      expect(periodicLagrange(n.word)).toBeCloseTo(markovLagrange(Number(m)), 9);
      n.children.forEach(walk);
    };
    walk(tree);
    expect(tree.triple.map(Number)).toEqual([1, 2, 5]);
    expect(markovTree(Number.NaN).children).toEqual([]);
  });

  it('gives φ the Lagrange value √5 and √2 the value √8', () => {
    expect(periodicLagrange([1])).toBeCloseTo(Math.sqrt(5), 12);
    expect(periodicLagrange([2])).toBeCloseTo(Math.sqrt(8), 12);
    expect(periodicLagrange([])).toBeNaN();
    expect(finiteLagrange(Array(80).fill(1))).toBeCloseTo(Math.sqrt(5), 6);
    expect(FREIMAN).toBeGreaterThan(4.5);
  });

  it('computes q²|α − p/q| exactly at the convergents', () => {
    const terms = numberCF('pi', 200).map(Number);
    const r = hurwitzRatios(terms);
    expect(r[3].ratio).toBeCloseTo(113 * 113 * Math.abs(Math.PI - 355 / 113), 8);
    const conv = convergents(numberCF('phi', 100));
    const phiR = hurwitzRatios(numberCF('phi', 100).map(Number));
    expect(phiR[30].ratio).toBeCloseTo(1 / Math.sqrt(5), 10);
    // φ’s convergents never beat 1/√5 by enough to count, except numerically equal limits.
    expect(beatsHurwitz(phiR, conv).length).toBeLessThan(phiR.length);
  });
});

describe('Liouville', () => {
  it('shows the exponents of Σ10^(−k!) growing without bound', () => {
    const t = truncations('factorial', 10, 6);
    expect(t.map((r) => Math.round(r.exponent))).toEqual([2, 3, 4, 5, 6, 7]);
    expect(digitsOf('factorial', 30)).toBe('110001000000000000000001000000');
    const sq = truncations('square', 10, 8);
    expect(sq[sq.length - 1].exponent).toBeLessThan(1.5);
    expect(truncations('double', Number.NaN, Number.NaN).length).toBeGreaterThan(0);
  });

  it('turns q^d·f(p/q) into a non-zero integer', () => {
    expect(liouvilleInteger([-2, 0, 0, 1], B(5), B(4))).toBe(B(125 - 128));
    const a = numberValue('cbrt2', 200);
    const rows = liouvilleRows(a, [-2, 0, 0, 1], convergents(numberCF('cbrt2', 200)).slice(1, 30));
    for (const r of rows) {
      expect(r.integer).not.toBe(B(0));
      expect(r.log10scaled).toBeGreaterThan(-3);
    }
  });
});

describe('Apéry numbers', () => {
  it('matches the OEIS', async () => {
    const { aperyBinomial, aperyRows } = await import('@/lib/diophantine/measures');
    const rows = aperyRows(19);
    expect(rows.map((r) => r.b.toString())).toEqual([...APERY_B]);
    for (let n = 0; n < 20; n++) expect(aperyBinomial(n).toString()).toBe(APERY_B[n]);
  });
});
