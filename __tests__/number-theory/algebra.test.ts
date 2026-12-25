import { describe, expect, it } from 'vitest';
import { divG, factorG, gcdG, moatWalk, mulG, normG, type G } from '@/lib/number-theory/gaussian';
import { gcd } from '@/lib/number-theory/divisibility';
import { expansionOfReciprocal, isPrimitiveRoot, multiplierCycles, necklaces, orderOf, squaringLadder } from '@/lib/number-theory/orbits';
import { powModB } from '@/lib/number-theory/big';
import { isPrime, sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { between, cyclesOf, deals, eisenstein, legendre, multiplyShuffle, signOf } from '@/lib/number-theory/reciprocity';
import { combine, julianPosition, openShares, shareSecret, wheelsOf, yearFromWheels } from '@/lib/number-theory/remainders';
import { divideZ, factorisationsZ, hilbertFactorisations, isAtom, mulZ, normZ, ofNorm, worstGap, type Z } from '@/lib/number-theory/rings';

const b = BigInt;

describe('Gaussian integers', () => {
  it('divide with a small remainder and factor completely', () => {
    for (let x = -14; x <= 14; x++) for (let y = -14; y <= 14; y++) {
      const z: G = [x, y];
      const { q, r } = divG(z, [3, -2]);
      expect([mulG(q, [3, -2])[0] + r[0], mulG(q, [3, -2])[1] + r[1]]).toEqual([x, y]);
      expect(2 * normG(r)).toBeLessThanOrEqual(13);
      if (!x && !y) continue;
      const { unit, primes } = factorG(z);
      expect(normG(unit)).toBe(1);
      const back = primes.reduce<G>((v, p) => mulG(v, p), unit);
      expect([back[0] - x, back[1] - y], `${x},${y}`).toEqual([0, 0]);
      for (const p of primes) expect(isPrime(normG(p)) || (p[1] === 0 && isPrime(p[0]) && p[0] % 4 === 3)).toBe(true);
    }
    // 4 + 3i and 5 + 2i share no factor, so 3 + 7i is all that these two products share.
    expect(normG(gcdG(mulG([3, 7], [4, 3]), mulG([3, 7], [5, 2])))).toBe(58);
  });

  it('small steps are walled in, and the walk only makes legal steps', () => {
    // Gethner, Wagon and Wick: steps of √2 stop at 11 + 4i, and steps of 2 at 42 + 17i.
    const two = moatWalk(2, 60);
    expect(two.closed).toBe(true);
    expect(two.farthest ** 2).toBeCloseTo(137, 6);
    const four = moatWalk(4, 200);
    expect(four.closed).toBe(true);
    expect(four.farthest ** 2).toBeCloseTo(42 * 42 + 17 * 17, 6);
    expect(moatWalk(8, 60).closed).toBe(false);
    for (let i = 1; i < four.from.length; i++) {
      const [x, y, u, v] = [four.reached[2 * i], four.reached[2 * i + 1], four.reached[2 * four.from[i]], four.reached[2 * four.from[i] + 1]];
      const images = [[x, y], [x, -y], [y, x], [-y, x], [y, -x], [-x, y]];
      expect(images.some(([a, c]) => (a - u) ** 2 + (c - v) ** 2 <= 4)).toBe(true);
    }
  });
});

describe('factorising in Z[√−d]', () => {
  it('6 comes apart in two ways when d = 5, and in one way when d is 1 or 2', () => {
    expect(factorisationsZ(5, [6, 0])).toHaveLength(2);
    expect(factorisationsZ(5, [21, 0])).toHaveLength(3);
    for (const d of [1, 2]) for (let x = 0; x <= 12; x++) for (let y = -6; y <= 6; y++) if (normZ(d, [x, y]) > 1) expect(factorisationsZ(d, [x, y]).length, `${d}: ${x},${y}`).toBe(1);
  });

  it('every factorisation multiplies back and uses only unsplittable numbers', () => {
    for (const d of [3, 5, 6, 10]) for (const z of [[6, 0], [12, 4], [21, 0], [9, 3]] as Z[]) {
      for (const list of factorisationsZ(d, z)) {
        expect(list.every((v) => isAtom(d, v))).toBe(true);
        const p = list.reduce<Z>((v, w) => mulZ(d, v, w), [1, 0]);
        expect(p.map(Math.abs)).toEqual(z.map(Math.abs));
      }
    }
    expect(divideZ(5, [6, 0], [1, 1])).toEqual([1, -1]);
    expect(ofNorm(5, 2)).toEqual([]);
    expect([1, 2, 3].map(worstGap)).toEqual([0.5, 0.75, 1]);
  });

  it('Hilbert’s numbers fail first at 441', () => {
    for (let n = 5; n < 441; n += 4) expect(hilbertFactorisations(n), String(n)).toHaveLength(1);
    expect(hilbertFactorisations(441)).toEqual([[9, 49], [21, 21]]);
  });
});

describe('orbits', () => {
  it('cycles all have the length of the order, which divides φ(m)', () => {
    for (let m = 2; m < 60; m++) for (let g = 1; g < m; g++) {
      const cycles = multiplierCycles(g, m);
      if (gcd(g, m) !== 1) { expect(cycles).toBeNull(); continue; }
      const k = orderOf(g, m);
      expect(cycles!.every((c) => c.length === k)).toBe(true);
      if (isPrime(m)) expect(isPrimitiveRoot(g, m)).toBe(k === m - 1);
    }
  });

  it('repeating decimals repeat after the order of the base', () => {
    expect(expansionOfReciprocal(7, 10)).toMatchObject({ lead: [], cycle: [1, 4, 2, 8, 5, 7] });
    expect(expansionOfReciprocal(12, 10)).toMatchObject({ lead: [0, 8], cycle: [3] });
    expect(expansionOfReciprocal(8, 10)).toMatchObject({ lead: [1, 2, 5], cycle: [] });
    expect(expansionOfReciprocal(1, 10).cycle).toEqual([]);
    for (let n = 2; n < 200; n++) if (gcd(n, 10) === 1) expect(expansionOfReciprocal(n, 10).cycle).toHaveLength(orderOf(10, n));
  });

  it('the squaring ladder ends at the right power', () => {
    const steps = squaringLadder(b(7), b(560), b(561));
    expect(steps[steps.length - 1]).toMatchObject({ exponent: b(560), value: powModB(b(7), b(560), b(561)) });
  });

  it('necklaces of a prime length rotate in full circles, but for the plain ones', () => {
    for (const [n, c] of [[5, 2], [7, 2], [5, 3], [3, 4]]) {
      const sizes = necklaces(n, c).map((g) => g.length);
      expect(sizes.reduce((x, y) => x + y)).toBe(c ** n);
      expect(sizes.filter((s) => s === 1)).toHaveLength(c);
      expect(sizes.every((s) => s === 1 || s === n)).toBe(true);
    }
    expect(necklaces(6, 2).some((g) => g.length === 2)).toBe(true);
  });
});

describe('remainders', () => {
  it('rebuilds numbers, and names clues that clash', () => {
    for (let n = 0; n < 1000; n += 7) expect(combine([12, 18, 35].map((m) => ({ r: b(n % m), m: b(m) })))).toEqual({ value: b(n % 1260), modulus: b(1260) });
    expect(combine([{ r: b(1), m: b(5) }, { r: b(1), m: b(4) }, { r: b(2), m: b(6) }])).toEqual({ clash: [1, 2] });
  });

  it('knows the wheels of the Julian Period', () => {
    expect(wheelsOf(-4712)).toEqual([1, 1, 1]);
    // From any almanac: 2026 has solar cycle 19, golden number 13, indiction 4, Julian Period 6739.
    expect(wheelsOf(2026)).toEqual([19, 13, 4]);
    expect(julianPosition(2026)).toBe(6739);
    for (let y = -4712; y <= 3267; y += 13) expect(yearFromWheels(wheelsOf(y))).toBe(y);
    expect(yearFromWheels(wheelsOf(3267))).toBe(3267);
  });

  it('any three of five shares open a secret and two leave every secret possible', () => {
    let s = 7;
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const scheme = shareSecret(b(4242), b(10007), 5, 3, random);
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
      const two = openShares(scheme, [i, j]);
      expect(two.certain).toBe(false);
      expect(scheme.moduli.slice(0, 3).reduce((x, y) => x * y) / two.modulus).toBeGreaterThan(b(10007));
      for (let k = j + 1; k < 5; k++) expect(openShares(scheme, [i, j, k]).secret).toBe(b(4242));
    }
  });
});

describe('reciprocity, three ways', () => {
  const primes = sieveOfEratosthenes(60).slice(1);
  it('Eisenstein’s and Zolotarev’s signs both give the Legendre symbol', () => {
    for (const p of primes) for (const q of primes) {
      if (p === q) continue;
      const { below, above } = eisenstein(p, q);
      expect((-1) ** below).toBe(legendre(q, p));
      expect((-1) ** above).toBe(legendre(p, q));
      expect(signOf(multiplyShuffle(q, p))).toBe(legendre(q, p));
      expect(legendre(p, q) * legendre(q, p)).toBe(p % 4 === 3 && q % 4 === 3 ? -1 : 1);
    }
  });

  it('the three deals of cards give the two symbols and their product', () => {
    for (const [p, q] of [[3, 5], [3, 7], [5, 7], [7, 11], [5, 13]]) {
      const d = deals(p, q);
      expect(new Set(d.diagonal).size).toBe(p * q);
      expect(new Set(d.columns).size).toBe(p * q);
      expect(signOf(between(d.rows, d.diagonal))).toBe(legendre(q, p));
      expect(signOf(between(d.columns, d.diagonal))).toBe(legendre(p, q));
      expect(signOf(between(d.rows, d.columns))).toBe((-1) ** (((p - 1) / 2) * ((q - 1) / 2)));
    }
    expect(cyclesOf([1, 0, 2])).toEqual([[0, 1], [2]]);
  });
});
