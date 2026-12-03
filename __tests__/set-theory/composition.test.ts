import { describe, expect, it } from 'vitest';
import { seededRng, randomInt, type Rng } from '@/lib/crypto/random';
import { allFunctions, classify, compose, cycles, identityFunction, inverse } from '@/lib/set-theory/functions';
import { complement, fullMask, intersection, union } from '@/lib/set-theory/finite';
import {
  CONVERSES,
  THEOREMS,
  composePartial,
  cycleNotation,
  findCounterexample,
  imageMask,
  intersectionCheck,
  isIdentity,
  leftInverseCount,
  order,
  pairProperties,
  power,
  preimageMask,
  retarget,
  rightInverseCount,
  sign,
} from '@/lib/set-theory/composition';

function randomFunction(rng: Rng, n: number, m: number): number[] {
  return Array.from({ length: n }, () => randomInt(rng, m));
}

function randomPermutation(rng: Rng, n: number): number[] {
  const p = identityFunction(n);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

describe('composition', () => {
  it('composePartial agrees with compose on total functions and leaves gaps where an arrow is missing', () => {
    const rng = seededRng(11);
    for (let k = 0; k < 500; k++) {
      const n = randomInt(rng, 6);
      const m = 1 + randomInt(rng, 5);
      const p = 1 + randomInt(rng, 5);
      const f = randomFunction(rng, n, m);
      const g = randomFunction(rng, m, p);
      expect(composePartial(g, f)).toEqual(compose(g, f));
    }
    expect(composePartial([0, null, 1], [1, 2, null, 0])).toEqual([null, 1, null, 0]);
    expect(composePartial([], [])).toEqual([]);
  });

  it('is associative: h ∘ (g ∘ f) = (h ∘ g) ∘ f', () => {
    const rng = seededRng(12);
    for (let k = 0; k < 500; k++) {
      const [a, b, c, d] = [1 + randomInt(rng, 5), 1 + randomInt(rng, 5), 1 + randomInt(rng, 5), 1 + randomInt(rng, 5)];
      const f = randomFunction(rng, a, b);
      const g = randomFunction(rng, b, c);
      const h = randomFunction(rng, c, d);
      expect(compose(h, compose(g, f)!)).toEqual(compose(compose(h, g)!, f));
    }
  });

  it('is not commutative: the demo’s default pair on one set differs both ways round', () => {
    const f = [1, 0, 2];
    const g = [0, 2, 1];
    expect(compose(g, f)).not.toEqual(compose(f, g));
  });

  it('every theorem holds on every pair of functions between sets of size up to 3, and on random larger ones', () => {
    let checked = 0;
    for (let n = 0; n <= 3; n++)
      for (let m = 0; m <= 3; m++)
        for (let p = 0; p <= 3; p++)
          for (const f of allFunctions(n, m))
            for (const g of allFunctions(m, p)) {
              const props = pairProperties(f, g, m, p);
              for (const t of THEOREMS) if (t.hypothesis(props)) expect(t.conclusion(props), t.id).toBe(true);
              checked++;
            }
    expect(checked).toBeGreaterThan(1000);
    const rng = seededRng(13);
    for (let k = 0; k < 2000; k++) {
      const n = randomInt(rng, 7);
      const m = 1 + randomInt(rng, 6);
      const p = 1 + randomInt(rng, 6);
      const props = pairProperties(randomFunction(rng, n, m), randomFunction(rng, m, p), m, p);
      for (const t of THEOREMS) if (t.hypothesis(props)) expect(t.conclusion(props), t.id).toBe(true);
    }
  });

  it('every theorem’s hypothesis is met somewhere, so none is vacuous on the demo’s sizes', () => {
    for (const t of THEOREMS) {
      let met = false;
      for (const f of allFunctions(3, 3)) for (const g of allFunctions(3, 3)) if (t.hypothesis(pairProperties(f, g, 3, 3))) met = true;
      expect(met, t.id).toBe(true);
    }
  });

  it('finds a counterexample to every converse, and it really is one', () => {
    for (const c of CONVERSES) {
      const ex = findCounterexample(c.id);
      expect(ex, c.id).not.toBeNull();
      const { n, m, p, f, g } = ex!;
      expect(f).toHaveLength(n);
      expect(g).toHaveLength(m);
      const gf = compose(g, f)!;
      const props = pairProperties(f, g, m, p);
      expect(c.situation(props)).toBe(true);
      // … and shows only this converse failing, so the three examples differ (a bijective composite of
      // non-bijections cannot avoid showing the other two).
      if (c.id !== 'bij-neither') for (const o of CONVERSES) if (o.id !== c.id) expect(o.situation(props), `${c.id} also shows ${o.id}`).toBe(false);
      if (c.id === 'g-not-inj') {
        expect(classify(gf, p).injective).toBe(true);
        expect(classify(g, p).injective).toBe(false);
      }
      if (c.id === 'f-not-surj') {
        expect(classify(gf, p).surjective).toBe(true);
        expect(classify(f, m).surjective).toBe(false);
      }
      if (c.id === 'bij-neither') {
        expect(classify(gf, p).bijective).toBe(true);
        expect(classify(f, m).bijective || classify(g, p).bijective).toBe(false);
      }
    }
  });

  it('the counterexamples are as small as possible from size 2 up', () => {
    // g ∘ f a bijection with f not onto and g not one-to-one: |A| = |C| = 2 < |B| = 3.
    const bij = findCounterexample('bij-neither')!;
    expect([bij.n, bij.m, bij.p]).toEqual([2, 3, 2]);
    // g merging two elements outside f(A) while g ∘ f stays injective but not onto needs |B| ≥ 3 and |C| ≥ 3.
    const inj = findCounterexample('g-not-inj')!;
    expect(inj.n + inj.m + inj.p).toBe(8);
    // With one-element sets nothing can go wrong.
    expect(findCounterexample('bij-neither', 1, 1)).toBeNull();
  });

  it('isIdentity', () => {
    expect(isIdentity([])).toBe(true);
    expect(isIdentity([0, 1, 2])).toBe(true);
    expect(isIdentity([0, 2, 1])).toBe(false);
    expect(isIdentity([0, null])).toBe(false);
  });
});

describe('inverses', () => {
  it('the number of left inverses matches a brute-force count, and is non-zero exactly for injections (A non-empty)', () => {
    for (let n = 0; n <= 4; n++)
      for (let m = 0; m <= 4; m++)
        for (const f of allFunctions(n, m)) {
          let brute = 0;
          for (const g of allFunctions(m, n)) if (isIdentity(compose(g, f)!)) brute++;
          expect(leftInverseCount(f, m), `${f} into ${m}`).toBe(brute);
          const inj = classify(f, m).injective;
          expect(brute > 0).toBe(inj && (n > 0 || m === 0));
        }
  });

  it('the number of right inverses is the product of fibre sizes, matches brute force, and is non-zero exactly for surjections', () => {
    for (let n = 0; n <= 4; n++)
      for (let m = 0; m <= 4; m++)
        for (const f of allFunctions(n, m)) {
          let brute = 0;
          for (const h of allFunctions(m, n)) if (isIdentity(compose(f, h)!)) brute++;
          expect(rightInverseCount(f, m), `${f} onto ${m}`).toBe(brute);
          expect(brute > 0).toBe(classify(f, m).surjective);
        }
    // Fibres of sizes 3, 2, 1: 6 right inverses.
    expect(rightInverseCount([0, 0, 0, 1, 1, 2], 3)).toBe(6);
  });

  it('a bijection has exactly one left and one right inverse, and they are both f⁻¹', () => {
    const rng = seededRng(21);
    for (let k = 0; k < 200; k++) {
      const n = 1 + randomInt(rng, 7);
      const p = randomPermutation(rng, n);
      expect(leftInverseCount(p, n)).toBe(1);
      expect(rightInverseCount(p, n)).toBe(1);
      const inv = inverse(p, n)!;
      expect(isIdentity(compose(inv, p)!)).toBe(true);
      expect(isIdentity(compose(p, inv)!)).toBe(true);
    }
  });
});

describe('images and inverse images', () => {
  it('f(S ∪ T) = f(S) ∪ f(T) always; f(S ∩ T) ⊆ f(S) ∩ f(T), with a genuine witness when strict', () => {
    const rng = seededRng(31);
    for (let k = 0; k < 3000; k++) {
      const n = randomInt(rng, 7);
      const m = 1 + randomInt(rng, 6);
      const f = randomFunction(rng, n, m);
      const s = randomInt(rng, fullMask(n) + 1);
      const t = randomInt(rng, fullMask(n) + 1);
      const c = intersectionCheck(f, s, t);
      expect(c.imageOfUnion).toBe(c.unionOfImages);
      expect(c.imageOfIntersection & ~c.intersectionOfImages).toBe(0);
      expect(c.equal).toBe(c.imageOfIntersection === c.intersectionOfImages);
      if (c.witness) {
        const { target, s: si, t: ti } = c.witness;
        expect(f[si]).toBe(target);
        expect(f[ti]).toBe(target);
        expect(si).not.toBe(ti);
        expect((s >>> si) & 1).toBe(1);
        expect((t >>> ti) & 1).toBe(1);
        expect((c.imageOfIntersection >>> target) & 1).toBe(0);
      } else expect(c.equal).toBe(true);
    }
  });

  it('f(S ∩ T) = f(S) ∩ f(T) for every S and T exactly when f is injective', () => {
    for (let n = 0; n <= 4; n++)
      for (let m = 1; m <= 4; m++)
        for (const f of allFunctions(n, m)) {
          let always = true;
          for (let s = 0; s <= fullMask(n); s++) for (let t = 0; t <= fullMask(n); t++) if (!intersectionCheck(f, s, t).equal) always = false;
          expect(always).toBe(classify(f, m).injective);
        }
  });

  it('preimages respect union, intersection and complement, and image and preimage relate as expected', () => {
    const rng = seededRng(32);
    for (let k = 0; k < 3000; k++) {
      const n = randomInt(rng, 7);
      const m = 1 + randomInt(rng, 6);
      const f = randomFunction(rng, n, m);
      const v = randomInt(rng, fullMask(m) + 1);
      const w = randomInt(rng, fullMask(m) + 1);
      const s = randomInt(rng, fullMask(n) + 1);
      expect(preimageMask(f, union(v, w))).toBe(union(preimageMask(f, v), preimageMask(f, w)));
      expect(preimageMask(f, intersection(v, w))).toBe(intersection(preimageMask(f, v), preimageMask(f, w)));
      expect(preimageMask(f, complement(v, m))).toBe(complement(preimageMask(f, v), n));
      // f(f⁻¹(V)) ⊆ V and S ⊆ f⁻¹(f(S)).
      expect(imageMask(f, preimageMask(f, v)) & ~v).toBe(0);
      expect(s & ~preimageMask(f, imageMask(f, s))).toBe(0);
      // f(f⁻¹(V)) = V ∩ f(A).
      expect(imageMask(f, preimageMask(f, v))).toBe(v & imageMask(f, fullMask(n)));
    }
  });

  it('handles the empty set and the empty function', () => {
    expect(imageMask([], 0)).toBe(0);
    expect(preimageMask([], 7)).toBe(0);
    expect(imageMask([2, 0, 2], 0)).toBe(0);
    expect(imageMask([2, 0, 2], 0b101)).toBe(0b100);
    expect(preimageMask([2, 0, 2], 0b100)).toBe(0b101);
    expect(intersectionCheck([0, 0], 0b01, 0b10).witness).toEqual({ target: 0, s: 0, t: 1 });
  });
});

describe('permutations', () => {
  it('the order found by repeated composition equals the lcm of the cycle lengths', () => {
    const rng = seededRng(41);
    for (let k = 0; k < 400; k++) {
      const n = 1 + randomInt(rng, 9);
      const p = randomPermutation(rng, n);
      let q = p.slice();
      let steps = 1;
      while (!isIdentity(q)) {
        q = compose(p, q)!;
        steps++;
      }
      expect(order(p)).toBe(steps);
      expect(isIdentity(power(p, order(p)))).toBe(true);
    }
  });

  it('known orders: the largest order of a permutation of 9 elements is 20 (a 4-cycle and a 5-cycle)', () => {
    expect(order([1, 2, 3, 0, 5, 6, 7, 8, 4])).toBe(20);
    expect(order(identityFunction(5))).toBe(1);
    expect(order([])).toBe(1);
    expect(order([1, 0, 3, 4, 2])).toBe(6);
  });

  it('power adds exponents and power(p, 0) is the identity', () => {
    const rng = seededRng(42);
    for (let k = 0; k < 200; k++) {
      const p = randomPermutation(rng, 1 + randomInt(rng, 8));
      const a = randomInt(rng, 7);
      const b = randomInt(rng, 7);
      expect(power(p, a + b)).toEqual(compose(power(p, a), power(p, b)));
    }
    expect(power([2, 0, 1], 0)).toEqual([0, 1, 2]);
  });

  it('sign is multiplicative, −1 on a transposition, and agrees with counting inversions', () => {
    const rng = seededRng(43);
    for (let k = 0; k < 400; k++) {
      const n = 1 + randomInt(rng, 8);
      const p = randomPermutation(rng, n);
      const q = randomPermutation(rng, n);
      expect(sign(compose(q, p)!)).toBe(sign(p) * sign(q));
      let inversions = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (p[i] > p[j]) inversions++;
      expect(sign(p)).toBe(inversions % 2 === 0 ? 1 : -1);
    }
    expect(sign([1, 0, 2])).toBe(-1);
  });

  it('cycle notation', () => {
    expect(cycleNotation([2, 3, 4, 1, 0])).toBe('(1 3 5)(2 4)');
    expect(cycleNotation([0, 1, 2])).toBe('id');
    expect(cycleNotation([])).toBe('id');
    expect(cycleNotation([0, 0])).toBe('—');
    expect(cycleNotation([1, 0], ['a', 'b'])).toBe('(a b)');
  });

  it('retarget keeps a permutation a permutation and sends i where asked', () => {
    const rng = seededRng(44);
    for (let k = 0; k < 1000; k++) {
      const n = 1 + randomInt(rng, 9);
      const p = randomPermutation(rng, n);
      const i = randomInt(rng, n);
      const t = randomInt(rng, n);
      const q = retarget(p, i, t);
      expect(q[i]).toBe(t);
      expect(cycles(q)).not.toBeNull();
      // Only two entries change, at most.
      expect(q.filter((x, j) => x !== p[j]).length).toBeLessThanOrEqual(2);
    }
  });

  it('the inverse reverses every arrow: p⁻¹ ∘ p = id and its cycles are the reversed cycles', () => {
    const p = [2, 3, 4, 1, 0];
    const inv = inverse(p, 5)!;
    expect(cycleNotation(inv)).toBe('(1 5 3)(2 4)');
    expect(isIdentity(compose(inv, p)!)).toBe(true);
  });
});

describe('retarget with a stale selection', () => {
  it('leaves the permutation alone when the input is out of range', async () => {
    const { retarget } = await import('@/lib/set-theory/composition');
    expect(retarget([1, 2, 0], 5, 1)).toEqual([1, 2, 0]);
    expect(retarget([1, 2, 0], -1, 1)).toEqual([1, 2, 0]);
    expect(retarget([1, 2, 0], 0, 9)).toEqual([1, 2, 0]);
    expect(retarget([1, 2, 0], 0, 0)).toEqual([0, 2, 1]);
  });
});

describe('pair properties with an unfinished g', () => {
  it('does not call g ∘ f a function while g has an undrawn arrow', async () => {
    const { pairProperties, THEOREMS } = await import('@/lib/set-theory/composition');
    // f misses input 2 of g, and g has no arrow from 2 yet.
    const p = pairProperties([0, 1], [0, 1, null], 3, 2);
    expect(p.gf.total).toBe(false);
    expect(p.gf.surjective).toBe(false);
    for (const t of THEOREMS) if (t.hypothesis(p)) expect(t.conclusion(p)).toBe(true);
  });
});
