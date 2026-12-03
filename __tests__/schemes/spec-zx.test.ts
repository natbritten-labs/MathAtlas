import { describe, it, expect } from 'vitest';
import { factorZ, isIrreducibleZ, parseIntPoly, discriminant } from '@/lib/schemes/int-poly';
import {
  fibreIntersection,
  fibreLayout,
  inClosure,
  inD,
  inV,
  layoutHeight,
  separatingAttempt,
  type SpecPoint,
} from '@/lib/schemes/spec-zx';
import { monicIrreducibles } from '@/lib/schemes/poly-mod-p';
import { fibreOver, gaussianSplitType, splitTypeFast, sumOfTwoSquares, MONOGENIC_RINGS } from '@/lib/schemes/splitting';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';

const PRIMES = sieveOfEratosthenes(100);

describe('integer polynomials', () => {
  it('parses what people type', () => {
    expect(parseIntPoly('x^3 - x - 1')).toEqual({ ok: true, poly: [-1, -1, 0, 1] });
    expect(parseIntPoly('x² + 1')).toEqual({ ok: true, poly: [1, 0, 1] });
    expect(parseIntPoly('2x^2 − 3x')).toEqual({ ok: true, poly: [0, -3, 2] });
    expect(parseIntPoly('x^5').ok).toBe(false);
    expect(parseIntPoly('7').ok).toBe(false);
    expect(parseIntPoly('x + y').ok).toBe(false);
  });

  it('factors over Z up to degree 4', () => {
    expect(factorZ([-1, 0, 1]).factors).toEqual([
      { f: [-1, 1], multiplicity: 1 },
      { f: [1, 1], multiplicity: 1 },
    ]);
    expect(factorZ([2, 0, 2]).content).toBe(2);
    // x⁴ + 4 = (x² + 2x + 2)(x² − 2x + 2), no rational roots
    const s = factorZ([4, 0, 0, 0, 1]).factors;
    expect(s).toHaveLength(2);
    expect(s.every((x) => x.f.length === 3)).toBe(true);
    expect(isIrreducibleZ([1, 0, 0, 0, 1])).toBe(true);
    expect(isIrreducibleZ([-1, -1, 0, 1])).toBe(true);
    expect(isIrreducibleZ([1, 0, 1])).toBe(true);
    expect(isIrreducibleZ([1, 2, 1])).toBe(false);
    expect(discriminant([-1, -1, 0, 1])).toBe(-23);
  });
});

describe('fibres of horizontal curves', () => {
  it('x² + 1 meets fibre p in 2 points when p ≡ 1 mod 4, 1 when p ≡ 3 mod 4, and ramifies at 2', () => {
    for (const p of PRIMES) {
      const I = fibreIntersection([1, 0, 1], p);
      if (p === 2) {
        expect(I.points).toHaveLength(1);
        expect(I.points[0].multiplicity).toBe(2);
        expect(I.ramified).toBe(true);
      } else if (p % 4 === 1) {
        expect(I.points).toHaveLength(2);
        expect(I.points.every((x) => x.g.length === 2)).toBe(true);
      } else {
        expect(I.points).toHaveLength(1);
        expect(I.points[0].g.length).toBe(3);
        expect(I.ramified).toBe(false);
      }
    }
  });

  it('ramifies exactly at primes dividing the discriminant (x³ − x − 1, disc −23)', () => {
    for (const p of PRIMES) expect(fibreIntersection([-1, -1, 0, 1], p).ramified).toBe(p === 23);
  });

  it('loses a root to infinity when p divides the leading coefficient', () => {
    const I = fibreIntersection([1, 0, 2], 2); // 2x² + 1 ≡ 1 mod 2
    expect(I.degreeDrop).toBe(2);
    expect(I.points).toHaveLength(0);
    expect(fibreIntersection([3, 1, 3], 3).degreeDrop).toBe(1);
  });

  it('puts degree-one points at their root, so x = a is a straight line', () => {
    for (const p of [3, 5, 7, 11]) expect(layoutHeight([p - 1, 1], p)).toBe(1); // x − 1
    // the two roots ±i of x² + 1 are placed symmetrically
    const [a, b] = fibreIntersection([1, 0, 1], 13).points.map((x) => layoutHeight(x.g, 13));
    expect(a + b).toBe(0);
  });

  it('lays out a whole fibre', () => {
    const pts = fibreLayout(5, 2);
    expect(pts).toHaveLength(5 + 10);
    expect(new Set(pts.map((x) => `${x.degree}:${x.height}:${x.sibling}`)).size).toBe(pts.length);
  });
});

describe('closure is containment of primes', () => {
  const gen: SpecPoint = { kind: 'generic' };
  const fib5: SpecPoint = { kind: 'fibre', p: 5 };
  const circle: SpecPoint = { kind: 'curve', f: [1, 0, 1] };
  const pt = (p: number, g: number[]): SpecPoint => ({ kind: 'closed', p, g });

  it('puts everything in the closure of the generic point', () => {
    for (const q of [gen, fib5, circle, pt(5, [2, 1])]) expect(inClosure(gen, q)).toBe(true);
  });

  it('closes a fibre up to its own closed points', () => {
    expect(inClosure(fib5, pt(5, [2, 1]))).toBe(true);
    expect(inClosure(fib5, pt(7, [2, 1]))).toBe(false);
    expect(inClosure(fib5, gen)).toBe(false);
  });

  it('closes a curve up to its closed points on every fibre', () => {
    for (const p of [2, 3, 5, 7, 11, 13]) {
      const onCurve = fibreIntersection([1, 0, 1], p).points.map((x) => x.g);
      for (const g of [...monicIrreducibles(p, 1), ...monicIrreducibles(p, 2)]) {
        const expected = onCurve.some((h) => h.length === g.length && h.every((c, i) => c === g[i]));
        expect(inClosure(circle, pt(p, g))).toBe(expected);
      }
    }
  });

  it('leaves closed points closed', () => {
    expect(inClosure(pt(5, [2, 1]), pt(5, [2, 1]))).toBe(true);
    expect(inClosure(pt(5, [2, 1]), pt(5, [3, 1]))).toBe(false);
    expect(inClosure(pt(5, [2, 1]), fib5)).toBe(false);
  });
});

describe('the Zariski topology is not Hausdorff', () => {
  it('every attempt to separate two closed points fails at the generic point', () => {
    const pts = [2, 3, 5].flatMap((p) => monicIrreducibles(p, 1).map((g) => ({ p, g })));
    for (const A of pts) {
      for (const B of pts) {
        if (A === B) continue;
        const { f, g } = separatingAttempt(A, B);
        const a: SpecPoint = { kind: 'closed', ...A };
        const b: SpecPoint = { kind: 'closed', ...B };
        expect(inD(f, a)).toBe(true);
        expect(inV(f, b)).toBe(true);
        expect(inD(g, b)).toBe(true);
        expect(inV(g, a)).toBe(true);
        expect(inD(f, { kind: 'generic' }) && inD(g, { kind: 'generic' })).toBe(true);
      }
    }
  });

  it('V(h) contains a curve exactly when the curve divides h', () => {
    const circle: SpecPoint = { kind: 'curve', f: [1, 0, 1] };
    expect(inV([1, 0, 2, 0, 1], circle)).toBe(true); // (x² + 1)²
    expect(inV([1, 1], circle)).toBe(false);
    expect(inV([5], { kind: 'fibre', p: 5 })).toBe(true);
  });
});

describe('primes in Z[i] and friends', () => {
  it('splits p ≡ 1 mod 4, keeps p ≡ 3 mod 4 inert, ramifies 2', () => {
    for (const p of PRIMES) {
      const F = fibreOver([1, 0, 1], p);
      expect(F.type).toBe(gaussianSplitType(p));
      expect(F.type === 'split').toBe(sumOfTwoSquares(p) !== null && p !== 2);
    }
    expect(sumOfTwoSquares(13)).toEqual([2, 3]);
    expect(fibreOver([1, 0, 1], 2).ring).toBe('F₂[x]/((x + 1)²)');
  });

  it('follows quadratic reciprocity for Z[√2] and Z[ω]', () => {
    for (const p of PRIMES) {
      const s2 = fibreOver([-2, 0, 1], p).type;
      const w = fibreOver([1, 1, 1], p).type;
      if (p === 2) expect(s2).toBe('ramified');
      else expect(s2).toBe(p % 8 === 1 || p % 8 === 7 ? 'split' : 'inert');
      if (p === 3) expect(w).toBe('ramified');
      else expect(w).toBe(p % 3 === 1 ? 'split' : 'inert');
    }
  });

  it('every preset has a fibre whose residue degrees and multiplicities add up to its degree', () => {
    for (const R of MONOGENIC_RINGS) {
      for (const p of PRIMES) {
        const F = fibreOver(R.f, p);
        expect(F.points.reduce((s, x) => s + x.residueDegree * x.multiplicity, 0)).toBe(R.f.length - 1);
      }
    }
  });
});

describe('splitTypeFast', () => {
  it('agrees with the full factorisation for every ring and prime below 600', () => {
    for (const ring of MONOGENIC_RINGS)
      for (const p of sieveOfEratosthenes(600)) expect(splitTypeFast(ring.f, p)).toBe(fibreOver(ring.f, p).type);
  });

  it('matches Chebotarev for Z[i] up to 10,000 without enumerating polynomials', () => {
    const primes = sieveOfEratosthenes(10000);
    const split = primes.filter((p) => splitTypeFast([1, 0, 1], p) === 'split').length;
    expect(split).toBe(primes.filter((p) => p % 4 === 1).length);
  });
});

describe('integer content', () => {
  it('is kept by factorZ, so V(2x) includes the fibre over 2', () => {
    const r = factorZ([0, 2]);
    expect(r.content).toBe(2);
    expect(r.factors.map((f) => f.f)).toEqual([[0, 1]]);
  });
});
