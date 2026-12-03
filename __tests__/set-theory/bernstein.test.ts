import { describe, expect, it } from 'vitest';
import { randomInt, seededRng, shuffle } from '@/lib/crypto/random';
import { fCompare, fEquals, fFormat, frac, type Fraction } from '@/lib/linear-algebra/fraction';
import { pair } from '@/lib/set-theory/countable';
import {
  bernsteinH,
  bernsteinHInverse,
  decimalDigits,
  deinterleave,
  endpointOrbit,
  finiteChains,
  inClosedUnit,
  inOpenUnit,
  INTEGER_EXAMPLES,
  interleave,
  mergeCopies,
  MISSED_Z,
  nextNode,
  parseFraction,
  plusOne,
  traceBack,
  UNIT_INTERVALS,
  weave,
} from '@/lib/set-theory/bernstein';

const byId = (id: string) => INTEGER_EXAMPLES.find((e) => e.id === id)!;

describe('integer examples', () => {
  it('f and g are injections between the right sets, and the inverses undo them', () => {
    for (const ex of INTEGER_EXAMPLES) {
      const A = ex.listA(400);
      const B = ex.listB(400);
      const fa = new Set<number>();
      for (const a of A) {
        const b = ex.maps.f(a);
        expect(ex.inB(b)).toBe(true);
        expect(ex.maps.fInv(b)).toBe(a);
        fa.add(b);
      }
      expect(fa.size).toBe(A.length);
      for (const b of B) {
        const a = ex.maps.g(b);
        expect(ex.inA(a)).toBe(true);
        expect(ex.maps.gInv(a)).toBe(b);
        const back = ex.maps.fInv(b);
        if (back !== null) expect(ex.maps.f(back)).toBe(b);
      }
    }
  });

  it('h is injective on a window of A and every b in a window of B is hit', () => {
    for (const ex of INTEGER_EXAMPLES) {
      const A = ex.listA(2000);
      const seen = new Map<number, number>();
      for (const a of A) {
        const { value } = bernsteinH(ex.maps, a);
        expect(ex.inB(value)).toBe(true);
        expect(seen.has(value)).toBe(false);
        seen.set(value, a);
      }
      for (const b of ex.listB(2000)) {
        const { value: a } = bernsteinHInverse(ex.maps, b);
        expect(a).not.toBeNull();
        expect(ex.inA(a!)).toBe(true);
        expect(bernsteinH(ex.maps, a!).value).toBe(b);
      }
    }
  });

  it('classifies the chains of ℕ ⇄ ℕ with f(n) = 2n, g(n) = 2n + 1', () => {
    const { maps } = byId('nat-nat');
    // 0 in A: g misses even numbers, so its chain starts there and h(0) = f(0) = 0.
    expect(traceBack(maps, { side: 'A', value: 0 }).kind).toBe('startsInA');
    // 3 in A came from 1 in B, which f misses: starts in B, so h(3) = g⁻¹(3) = 1.
    const t = traceBack(maps, { side: 'A', value: 3 });
    expect(t.kind).toBe('startsInB');
    expect(t.path).toEqual([
      { side: 'A', value: 3 },
      { side: 'B', value: 1 },
    ]);
    expect(bernsteinH(maps, 3).value).toBe(1);
    // 1 in A ← 0 in B ← 0 in A, which g misses.
    expect(traceBack(maps, { side: 'A', value: 1 }).kind).toBe('startsInA');
    expect(bernsteinH(maps, 1).value).toBe(2);
  });

  it('finds the cycles and the starts of ℕ ⇄ evens and ℕ ⇄ ℤ', () => {
    const ev = byId('nat-evens').maps;
    expect(traceBack(ev, { side: 'A', value: 0 }).kind).toBe('cycle');
    expect(traceBack(ev, { side: 'A', value: 5 }).kind).toBe('startsInA');
    expect(traceBack(ev, { side: 'B', value: 6 }).kind).toBe('startsInB');
    const nz = byId('nat-int').maps;
    expect(traceBack(nz, { side: 'A', value: 0 }).kind).toBe('cycle');
    expect(traceBack(nz, { side: 'A', value: 1 }).kind).toBe('cycle');
    // 2 = g(−1) and f misses −1.
    expect(traceBack(nz, { side: 'A', value: 2 }).kind).toBe('startsInB');
    expect(bernsteinH(nz, 2).value).toBe(-1);
    // g is onto ℕ, so no chain starts in A.
    for (let a = 0; a < 500; a++) expect(traceBack(nz, { side: 'A', value: a }).kind).not.toBe('startsInA');
  });

  it('ℤ ⇄ ℤ with f(z) = z + 1, g(z) = z runs back forever, and the walk stops at the cap', () => {
    const zz = byId('int-int').maps;
    const t = traceBack(zz, { side: 'A', value: 4 }, 50);
    expect(t.kind).toBe('twoWay');
    expect(t.path).toHaveLength(51);
    expect(bernsteinH(zz, 4).value).toBe(5);
  });

  it('nextNode follows f then g', () => {
    const { maps } = byId('nat-nat');
    expect(nextNode(maps, { side: 'A', value: 3 })).toEqual({ side: 'B', value: 6 });
    expect(nextNode(maps, { side: 'B', value: 6 })).toEqual({ side: 'A', value: 13 });
  });
});

describe('finite chains', () => {
  const randomPartialInjection = (rng: () => number, n: number, m: number, keep: number) => {
    const targets = shuffle(rng, Array.from({ length: m }, (_, i) => i));
    return Array.from({ length: n }, (_, i) => (i < m && rng() < keep ? targets[i] : null));
  };

  it('total injections both ways give cycles only and h = f, a bijection', () => {
    const rng = seededRng(11);
    for (let trial = 0; trial < 300; trial++) {
      const n = 1 + randomInt(rng, 7);
      const f = shuffle(rng, Array.from({ length: n }, (_, i) => i));
      const g = shuffle(rng, Array.from({ length: n }, (_, i) => i));
      const r = finiteChains(f, g, n, n)!;
      expect(r.chains.every((c) => c.kind === 'cycle')).toBe(true);
      expect(r.h).toEqual(f);
      expect(new Set(r.h).size).toBe(n);
      expect(r.unmatchedA).toEqual([]);
      expect(r.unmatchedB).toEqual([]);
    }
  });

  it('partial injections: every element on one chain, h injective and built from f and g⁻¹', () => {
    const rng = seededRng(5);
    for (let trial = 0; trial < 500; trial++) {
      const n = randomInt(rng, 7);
      const m = randomInt(rng, 7);
      const f = randomPartialInjection(rng, n, m, 0.7);
      const g = randomPartialInjection(rng, m, n, 0.7);
      const r = finiteChains(f, g, n, m)!;
      expect(r).not.toBeNull();
      const count = r.chains.reduce((s, c) => s + c.nodes.length, 0);
      expect(count).toBe(n + m);
      expect(r.chainOfA.every((c) => c >= 0)).toBe(true);
      expect(r.chainOfB.every((c) => c >= 0)).toBe(true);
      const used = r.h.filter((v): v is number => v !== null);
      expect(new Set(used).size).toBe(used.length);
      r.h.forEach((b, a) => {
        if (b !== null) expect(f[a] === b || g[b] === a).toBe(true);
      });
      expect(used.length + r.unmatchedA.length).toBe(n);
      expect(used.length + r.unmatchedB.length).toBe(m);
    }
  });

  it('pairs a chain from B with g⁻¹ and returns null for a non-injection', () => {
    // A = {0, 1}, B = {0, 1}: f(0) = 1, g(0) = 0. Chain from B: 0 → (g) 0 in A → (f) 1 in B.
    const r = finiteChains([1, null], [0, null], 2, 2)!;
    expect(r.chains[0]).toEqual({
      kind: 'startsInB',
      nodes: [
        { side: 'B', value: 0 },
        { side: 'A', value: 0 },
        { side: 'B', value: 1 },
      ],
    });
    expect(r.h).toEqual([0, null]);
    expect(r.unmatchedB).toEqual([1]);
    expect(r.unmatchedA).toEqual([1]);
    expect(finiteChains([0, 0], [null, null], 2, 2)).toBeNull();
    expect(finiteChains([], [], 0, 0)).toEqual({ chains: [], chainOfA: [], chainOfB: [], h: [], unmatchedA: [], unmatchedB: [] });
  });
});

describe('[0, 1] and (0, 1)', () => {
  it('the endpoint orbits are 1/2 ∓ 1/2^(k+1)', () => {
    const lo = endpointOrbit(0, 30);
    const hi = endpointOrbit(1, 30);
    for (let k = 0; k < 30; k++) {
      const step = frac(1, 2 ** (k + 1));
      expect(fEquals(lo[k], frac(2 ** k - 1, 2 ** (k + 1)))).toBe(true);
      expect(fCompare(hi[k], lo[k])).toBe(1);
      expect(fFormat(hi[k])).toBe(fFormat(frac(2 ** k + 1, 2 ** (k + 1))));
      expect(fEquals(frac(lo[k].n * step.d + step.n * lo[k].d, lo[k].d * step.d), frac(1, 2))).toBe(true);
    }
    expect(endpointOrbit(0, 4).map(fFormat)).toEqual(['0', '1/4', '3/8', '7/16']);
    expect(endpointOrbit(1, 4).map(fFormat)).toEqual(['1', '3/4', '5/8', '9/16']);
  });

  it('h moves each orbit point to the next and fixes everything else', () => {
    for (const start of [0, 1] as const) {
      const orbit = endpointOrbit(start, 40);
      for (let k = 0; k + 1 < orbit.length; k++) {
        const r = bernsteinH(UNIT_INTERVALS, orbit[k]);
        expect(r.trace.kind).toBe('startsInA');
        expect(fEquals(r.value, orbit[k + 1])).toBe(true);
      }
    }
    expect(traceBack(UNIT_INTERVALS, { side: 'A', value: frac(1, 2) }).kind).toBe('cycle');
    expect(fEquals(bernsteinH(UNIT_INTERVALS, frac(1, 2)).value, frac(1, 2))).toBe(true);
    for (const x of [frac(1, 3), frac(1, 8), frac(5, 7), frac(253, 512), frac(1, 1000)]) {
      const r = bernsteinH(UNIT_INTERVALS, x);
      expect(r.trace.kind).toBe('startsInB');
      expect(fEquals(r.value, x)).toBe(true);
    }
  });

  it('h is injective on random rationals and maps [0, 1] into (0, 1); h⁻¹ undoes it', () => {
    const rng = seededRng(3);
    const seen = new Set<string>();
    const xs: Fraction[] = [...endpointOrbit(0, 20), ...endpointOrbit(1, 20)];
    for (let i = 0; i < 3000; i++) {
      const d = 1 + randomInt(rng, 5000);
      xs.push(frac(randomInt(rng, d + 1), d));
    }
    for (const x of xs) {
      const y = bernsteinH(UNIT_INTERVALS, x).value;
      expect(inClosedUnit(x)).toBe(true);
      expect(inOpenUnit(y)).toBe(true);
      const back = bernsteinHInverse(UNIT_INTERVALS, y).value!;
      expect(fEquals(back, x)).toBe(true);
      const k = UNIT_INTERVALS.key(x);
      if (!seen.has(k)) {
        const ky = `y${UNIT_INTERVALS.key(y)}`;
        expect(seen.has(ky)).toBe(false);
        seen.add(k);
        seen.add(ky);
      }
    }
  });

  it('parses typed fractions and rejects nonsense', () => {
    expect(fFormat(parseFraction('3/8')!)).toBe('3/8');
    expect(fFormat(parseFraction(' 2 / 6 ')!)).toBe('1/3');
    expect(fFormat(parseFraction('0.375')!)).toBe('3/8');
    expect(fFormat(parseFraction('.5')!)).toBe('1/2');
    expect(fFormat(parseFraction('1')!)).toBe('1');
    expect(fFormat(parseFraction('−1/2')!)).toBe('−1/2');
    for (const bad of ['', 'abc', '1/0', '1/2/3', '0.', '1e5', '1234567890123/2']) expect(parseFraction(bad)).toBeNull();
  });
});

describe('the square and the line', () => {
  it('decimal digits by long division', () => {
    expect(decimalDigits(frac(1, 8), 5)).toBe('12500');
    expect(decimalDigits(frac(1, 3), 6)).toBe('333333');
    expect(decimalDigits(frac(0, 1), 3)).toBe('000');
    expect(() => decimalDigits(frac(1, 1), 3)).toThrow();
  });

  it('interleaving is injective on random digit strings and deinterleave undoes it', () => {
    const rng = seededRng(9);
    const seen = new Map<string, string>();
    for (let i = 0; i < 5000; i++) {
      const len = 1 + randomInt(rng, 6);
      const x = Array.from({ length: len }, () => String(randomInt(rng, 10))).join('');
      const y = Array.from({ length: len }, () => String(randomInt(rng, 10))).join('');
      const z = interleave(x, y);
      expect(z).toHaveLength(2 * len);
      expect(deinterleave(z)).toEqual([x, y]);
      const key = `${x},${y}`;
      if (seen.has(z)) expect(seen.get(z)).toBe(key);
      seen.set(z, key);
    }
    expect(interleave('12', '3')).toBe('1320');
  });

  it('z = 111/1100 = 0.100909… would need y = 0.0999…', () => {
    const z = decimalDigits(MISSED_Z, 12);
    expect(z).toBe('100909090909');
    expect(deinterleave(z)).toEqual(['100000', '099999']);
  });
});

describe('cardinal arithmetic maps', () => {
  it('ℕ ∪ {★} and ℕ ⊔ ℕ go one-to-one onto ℕ', () => {
    const one = [plusOne('star'), ...Array.from({ length: 99 }, (_, n) => plusOne(n))];
    expect([...one].sort((a, b) => a - b)).toEqual(Array.from({ length: 100 }, (_, i) => i));
    const two = [0, 1].flatMap((c) => Array.from({ length: 50 }, (_, n) => mergeCopies(c as 0 | 1, n)));
    expect([...two].sort((a, b) => a - b)).toEqual(Array.from({ length: 100 }, (_, i) => i));
  });

  it('weave puts row i, column j at position π(i, j) and fills every place', () => {
    const rng = seededRng(2);
    const rows = Array.from({ length: 12 }, () => Array.from({ length: 12 }, () => (rng() < 0.5 ? '0' : '1')).join(''));
    const w = weave(rows, pair(0, 11) + 1);
    expect(w).not.toContain('?');
    for (let i = 0; i < 12; i++) for (let j = 0; i + j < 12; j++) expect(w[pair(i, j)]).toBe(rows[i][j]);
    expect(weave(['1'], 3)).toBe('1??');
  });
});
