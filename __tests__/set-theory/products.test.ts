import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { functionCount } from '@/lib/set-theory/counting';
import {
  antisymmetric,
  isEquivalence,
  isFunctionGraph,
  isPartialOrder,
  isTotal,
  reflexive,
  symmetric,
  transitive,
  transitiveClosure,
} from '@/lib/set-theory/relations';
import {
  addedPairs,
  converse,
  elementNames,
  endoPreset,
  ENDO_PRESETS,
  formatReal,
  formatRoster,
  inDomain,
  pairCount,
  productPreset,
  productsEqual,
  REAL_RELATIONS,
  realVerdict,
  relationCount,
  rowDefects,
  warshallSteps,
  type EndoPresetId,
  type RealRelationId,
} from '@/lib/set-theory/products';

function randomRelation(rng: () => number, n: number, m: number, density: number): boolean[][] {
  return Array.from({ length: n }, () => Array.from({ length: m }, () => rng() < density));
}

describe('names and rosters', () => {
  it('names elements with letters or numbers', () => {
    expect(elementNames('letters', 3)).toEqual(['a', 'b', 'c']);
    expect(elementNames('numbers', 4)).toEqual(['1', '2', '3', '4']);
    expect(elementNames('letters', 0)).toEqual([]);
  });

  it('writes a roster row by row, and ∅ for the empty relation', () => {
    const r = [
      [true, false, false],
      [false, false, true],
    ];
    expect(formatRoster(r, ['a', 'b'], ['1', '2', '3'])).toBe('{(a, 1), (b, 3)}');
    expect(formatRoster([[false]], ['a'], ['1'])).toBe('∅');
    expect(formatRoster([], [], ['1'])).toBe('∅');
    expect(pairCount(r)).toBe(2);
  });

  it('counts 2^(nm) relations, and exactly one (the empty relation) when a set is empty', () => {
    expect(relationCount(3, 4)).toBe(BigInt(4096));
    expect(relationCount(0, 5)).toBe(BigInt(1));
    expect(relationCount(6, 0)).toBe(BigInt(1));
    expect(relationCount(6, 6).toString()).toBe('68719476736');
    expect(() => relationCount(-1, 2)).toThrow();
  });

  it('A × B = B × A exactly when A = B or one of them is empty', () => {
    expect(productsEqual(['a', 'b'], ['1', '2'])).toBe(false);
    expect(productsEqual(['1', '2'], ['1', '2'])).toBe(true);
    expect(productsEqual(['1', '2'], ['1', '2', '3'])).toBe(false);
    expect(productsEqual([], ['1', '2'])).toBe(true);
    expect(productsEqual(['a'], [])).toBe(true);
  });

  it('the converse transposes the grid and reverses every pair', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 50; t++) {
      const n = 1 + Math.floor(rng() * 6);
      const m = 1 + Math.floor(rng() * 6);
      const r = randomRelation(rng, n, m, 0.4);
      const c = converse(r, m);
      expect(c.length).toBe(m);
      for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) expect(c[b][a]).toBe(r[a][b]);
      expect(pairCount(c)).toBe(pairCount(r));
    }
  });
});

describe('preset relations', () => {
  it('match hand counts on {1, …, 6}', () => {
    // 1 + 2 + 2 + 3 + 2 + 4 divisors of 1 … 6.
    expect(pairCount(productPreset('divides', 6, 6))).toBe(14);
    expect(pairCount(productPreset('less', 6, 6))).toBe(15);
    expect(pairCount(productPreset('parity', 6, 6))).toBe(18);
    expect(formatRoster(productPreset('square', 6, 6), elementNames('numbers', 6), elementNames('numbers', 6))).toBe('{(1, 1), (4, 2)}');
    expect(productPreset('less', 3, 0)).toEqual([[], [], []]);
    expect(productPreset('less', 0, 3)).toEqual([]);
  });

  it('have the properties their names promise', () => {
    for (let n = 3; n <= 7; n++) {
      const r = (id: EndoPresetId) => endoPreset(id, n);
      expect(isEquivalence(r('equal')) && isPartialOrder(r('equal'))).toBe(true);
      expect(isPartialOrder(r('leq')) && isTotal(r('leq'))).toBe(true);
      expect(isPartialOrder(r('divides'))).toBe(true);
      expect(isTotal(r('divides'))).toBe(false); // 2 and 3
      expect(isEquivalence(r('parity'))).toBe(true);
      const lt = r('less');
      expect([reflexive(lt).holds, antisymmetric(lt).holds, transitive(lt).holds]).toEqual([false, true, true]);
      const ne = r('neq');
      expect([reflexive(ne).holds, symmetric(ne).holds, transitive(ne).holds]).toEqual([false, true, false]);
      expect(transitive(ne).witness).toEqual([0, 1, 0]); // 1 ≠ 2, 2 ≠ 1, but not 1 ≠ 1
      const near = r('near');
      expect([reflexive(near).holds, symmetric(near).holds, transitive(near).holds]).toEqual([true, true, false]);
      // The empty relation is symmetric, antisymmetric and transitive, but not reflexive.
      const e = r('empty');
      expect([reflexive(e).holds, symmetric(e).holds, antisymmetric(e).holds, transitive(e).holds]).toEqual([false, true, true, true]);
      expect(isEquivalence(r('full'))).toBe(true);
      expect(Object.keys(ENDO_PRESETS)).toContain('successor');
    }
  });
});

describe('Warshall one pivot at a time', () => {
  it('ends at the transitive closure on random relations, with every added pair justified', () => {
    const rng = seededRng(2026);
    for (let t = 0; t < 400; t++) {
      const n = Math.floor(rng() * 8);
      const r = randomRelation(rng, n, n, 0.1 + rng() * 0.3);
      const steps = warshallSteps(r);
      expect(steps.length).toBe(n);
      let prev: boolean[][] = r.map((row) => row.slice());
      for (const s of steps) {
        for (const [a, b] of s.added) {
          expect(prev[a][s.k] && prev[s.k][b]).toBe(true);
          expect(prev[a][b]).toBe(false);
        }
        expect(addedPairs(prev, s.matrix)).toEqual(s.added);
        // Nothing is ever removed.
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (prev[a][b]) expect(s.matrix[a][b]).toBe(true);
        prev = s.matrix;
      }
      expect(n === 0 ? r : steps[n - 1].matrix).toEqual(transitiveClosure(r));
      if (n > 0) expect(transitive(steps[n - 1].matrix).holds).toBe(true);
    }
  });

  it('turns b = a + 1 into <', () => {
    for (let n = 1; n <= 7; n++) {
      const steps = warshallSteps(endoPreset('successor', n));
      expect(steps[n - 1].matrix).toEqual(endoPreset('less', n));
    }
  });

  it('does not change the input', () => {
    const r = endoPreset('successor', 4);
    const copy = r.map((row) => row.slice());
    warshallSteps(r);
    expect(r).toEqual(copy);
  });
});

describe('when a relation is a function', () => {
  it('rowDefects agrees with isFunctionGraph on random relations', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 500; t++) {
      const n = 1 + Math.floor(rng() * 6);
      const m = 1 + Math.floor(rng() * 6);
      const r = randomRelation(rng, n, m, rng() * 0.6);
      const d = rowDefects(r);
      expect(d.none.length === 0 && d.several.length === 0).toBe(isFunctionGraph(r));
      for (const a of d.none) expect(r[a].some(Boolean)).toBe(false);
      for (const a of d.several) expect(r[a].filter(Boolean).length).toBeGreaterThan(1);
    }
  });

  it('exactly mⁿ of the 2^(nm) relations are functions (brute force)', () => {
    for (let n = 0; n <= 3; n++)
      for (let m = 0; m <= 3; m++) {
        let count = 0;
        const total = Number(relationCount(n, m));
        for (let mask = 0; mask < total; mask++) {
          const r = Array.from({ length: n }, (_, a) => Array.from({ length: m }, (_, b) => ((mask >> (a * m + b)) & 1) === 1));
          if (rowDefects(r).none.length === 0 && rowDefects(r).several.length === 0) count++;
        }
        expect(BigInt(count)).toBe(functionCount(n, m));
      }
  });
});

describe('relations between real numbers', () => {
  it('finds the points on each curve', () => {
    expect(REAL_RELATIONS.circle.ys(0)).toEqual([-2, 2]);
    expect(REAL_RELATIONS.circle.ys(2)).toEqual([0]);
    expect(REAL_RELATIONS.circle.ys(3)).toEqual([]);
    expect(REAL_RELATIONS.upper.ys(0)).toEqual([2]);
    for (const x of [-1.9, -0.3, 1.2]) {
      for (const y of REAL_RELATIONS.circle.ys(x)) expect(x * x + y * y).toBeCloseTo(4, 12);
    }
    expect(REAL_RELATIONS.sideways.ys(4)).toEqual([-2, 2]);
    expect(REAL_RELATIONS.sqrt.ys(-1)).toEqual([]);
  });

  it('gives the vertical line test verdicts with a witness', () => {
    expect(realVerdict('circle')).toEqual({ isFunction: false, witness: { x: 0, ys: [-2, 2] } });
    expect(realVerdict('upper')).toEqual({ isFunction: true, witness: null });
    expect(realVerdict('parabola')).toEqual({ isFunction: true, witness: null });
    expect(realVerdict('sideways')).toEqual({ isFunction: false, witness: { x: 1, ys: [-1, 1] } });
    expect(realVerdict('sqrt')).toEqual({ isFunction: false, witness: { x: -1, ys: [] } });
  });

  it('agrees with a fine scan of the window', () => {
    for (const id of Object.keys(REAL_RELATIONS) as RealRelationId[]) {
      const rel = REAL_RELATIONS[id];
      let bad = false;
      for (let k = -600; k <= 600; k++) {
        const x = k / 100;
        if (inDomain(rel.domain, x) && rel.ys(x).length !== 1) bad = true;
      }
      expect(bad).toBe(!realVerdict(id).isFunction);
    }
  });

  it('formats readouts without NaN or a hyphen minus', () => {
    expect(formatReal(-1.7320508)).toBe('−1.73');
    expect(formatReal(2)).toBe('2');
    expect(formatReal(-0.001)).toBe('0');
    expect(formatReal(NaN)).toBe('—');
    expect(formatReal(Infinity)).toBe('—');
  });
});
