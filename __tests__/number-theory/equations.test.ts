import { describe, expect, it } from 'vitest';
import { MERSENNE_EXPONENTS, aliquotRun, aliquotSum, aliquotTable, lucasLehmer } from '@/lib/number-theory/aliquot';
import { gcd } from '@/lib/number-theory/divisibility';
import { CATTLE, HERD, HERD_TOTAL, cattleMultiple, cattlePower, chakravala, pell, power, rootFraction } from '@/lib/number-theory/pell';
import { isPrimeB, isSquareB } from '@/lib/number-theory/big';
import { isPrime, sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { AP27, ap27Term, primeRace, primeSteps } from '@/lib/number-theory/progressions';
import { arrangements, blockers, flipMill, fourSquares, fourSquaresB, pointsInside, pointsOnCircle, r2, r4, twoSquaresB, twoSquaresByGcd, windmillWalk, windmills, zagier } from '@/lib/number-theory/squares';
import { children, pathTo, primitiveTriples, secondPoint, tripleFrom, type Triple } from '@/lib/number-theory/triples';

const b = BigInt;

describe('sums of squares', () => {
  it('counts points on circles the slow way and Jacobi’s way', () => {
    for (let n = 1; n < 2000; n++) {
      const points = pointsOnCircle(n);
      expect(points.length, String(n)).toBe(r2(n));
      expect(blockers(n).length === 0).toBe(points.length > 0);
    }
    let running = 1;
    for (let n = 1; n <= 500; n++) expect(pointsInside(n)).toBe((running += r2(n)));
  });

  it('every number is four squares, in as many ways as Jacobi said', () => {
    for (let n = 1; n < 400; n++) {
      const ways = fourSquares(n);
      expect(ways.length).toBeGreaterThan(0);
      expect(ways.reduce((s, w) => s + arrangements(w), 0), String(n)).toBe(r4(n));
    }
    for (const n of [b('123456789012345678901234567890'), b(2) ** b(100) * b(7), b(10) ** b(39) + b(7), b(100_003), b(0)]) {
      const w = fourSquaresB(n)!;
      expect(w.reduce((s, v) => s + v * v, b(0)), String(n)).toBe(n);
    }
  });

  it('three methods agree on the two squares of a prime', () => {
    for (const p of sieveOfEratosthenes(3000).filter((q) => q % 4 === 1)) {
      const [x, y] = twoSquaresB(b(p));
      const [u, v] = twoSquaresByGcd(p);
      const end = windmillWalk(p).at(-1)!;
      expect(x * x + y * y).toBe(b(p));
      expect([Number(x), Number(y)]).toEqual([u, v]);
      expect(end[1]).toBe(end[2]);
      expect([end[0], 2 * end[1]].sort((s, t) => t - s)).toEqual([u, v]);
    }
  });

  it('Zagier’s step undoes itself and leaves one windmill alone', () => {
    for (const p of [5, 13, 17, 29, 101, 409]) {
      const all = windmills(p);
      for (const m of all) {
        const z = zagier(m);
        expect(z[0] ** 2 + 4 * z[1] * z[2]).toBe(p);
        expect(Math.min(...z)).toBeGreaterThan(0);
        expect(zagier(z)).toEqual(m);
      }
      expect(all.filter((m) => zagier(m).join() === m.join())).toEqual([[1, 1, (p - 1) / 4]]);
      expect(all.length % 2).toBe(1);
      expect(all.some((m) => flipMill(m).join() === m.join())).toBe(true);
    }
  });
});

describe('Pythagorean triples', () => {
  it('the tree holds each primitive triple exactly once', () => {
    const limit = 3000;
    const seen = new Map<string, number>();
    const walk = (t: Triple) => {
      if (t[2] > limit) return;
      seen.set(t.join(), (seen.get(t.join()) ?? 0) + 1);
      children(t).forEach(walk);
    };
    walk([3, 4, 5]);
    const flat = primitiveTriples(limit);
    const listed = Array.from({ length: flat.length / 3 }, (_, i) => flat.slice(3 * i, 3 * i + 3).join());
    expect([...seen.keys()].sort()).toEqual(listed.sort());
    expect([...seen.values()].every((k) => k === 1)).toBe(true);
    expect(listed.length).toBe(477);
    for (const key of listed) {
      const t = key.split(',').map(Number) as unknown as Triple;
      expect(pathTo(t)!.reduce<Triple>((v, i) => children(v)[i], [3, 4, 5]).join()).toBe(key);
    }
    expect(pathTo([6, 8, 10])).toBeNull();
    expect(pathTo([4, 3, 5])).toEqual([]);
  });

  it('slopes give triples and points on other conics', () => {
    for (let m = 2; m < 20; m++) for (let n = 1; n < m; n++) if (gcd(m, n) === 1) {
      const [x, y, z] = tripleFrom(m, n);
      expect(x * x + y * y).toBe(z * z);
      expect(gcd(x, y)).toBe(1);
    }
    for (const c of [{ k: 1, r: 1, start: [-1, 0] }, { k: 1, r: 2, start: [-1, -1] }, { k: 2, r: 3, start: [-1, -1] }, { k: 1, r: 5, start: [-2, -1] }] as const) {
      for (let p = -9; p <= 9; p++) for (let q = 1; q < 9; q++) {
        const [x, y, w] = secondPoint({ ...c, start: [...c.start] }, p, q);
        expect(x * x + c.k * y * y).toBe(c.r * w * w);
      }
    }
  });
});

describe('sums of divisors', () => {
  it('agree by sieving and by factoring', () => {
    const table = aliquotTable(3000);
    for (let n = 1; n <= 3000; n++) expect(aliquotSum(b(n))).toBe(b(table[n]));
  });

  it('sequences end in all four known ways', () => {
    expect(aliquotRun(b(12)).terms.map(Number)).toEqual([12, 16, 15, 9, 4, 3, 1]);
    expect(aliquotRun(b(28)).ending).toBe('perfect');
    expect(aliquotRun(b(220))).toMatchObject({ ending: 'amicable', back: 0 });
    expect(aliquotRun(b(12496))).toMatchObject({ ending: 'sociable', back: 0 });
    expect(aliquotRun(b(12496)).terms).toHaveLength(5);
    expect(aliquotRun(b(14316)).terms).toHaveLength(28);
    expect(aliquotRun(b(276), { maxDigits: 14 }).ending).toBe('too-big');
    const r138 = aliquotRun(b(138));
    expect(r138.ending).toBe('one');
    expect(Math.max(...r138.terms.map(Number))).toBe(179931895322);
    expect(r138.terms).toHaveLength(178);
  });

  it('Lucas and Lehmer find the Mersenne primes', () => {
    const found = [2, ...sieveOfEratosthenes(700).slice(1).filter((p) => lucasLehmer(p).at(-1) === b(0))];
    expect(found).toEqual(MERSENNE_EXPONENTS.filter((p) => p < 700));
    expect(MERSENNE_EXPONENTS).toHaveLength(52);
    // 41,024,320 digits in the largest.
    expect(Math.floor(MERSENNE_EXPONENTS[51] * Math.log10(2)) + 1).toBe(41_024_320);
  });
});

describe('primes in progressions', () => {
  it('3 mod 4 leads almost all the way to 100,000, but not at 26,861', () => {
    const race = primeRace(isPrime, 4, 100_000, 100);
    expect(race.lanes).toEqual([1, 3]);
    expect(race.counts.map((c) => c.at(-1))).toEqual([4783, 4808]);
    // Bays and Hudson: 1 mod 4 is ahead only at 26,861 and 26,862.
    expect(race.ahead[0]).toBe(2);
    expect(race.at.at(-1)).toBe(100_000);
  });

  it('finds the first runs of primes in even steps', () => {
    const first = (n: number, limit: number) => primeSteps(isPrime, n, limit)[0];
    expect(first(3, 100)).toEqual({ start: 3, step: 2, length: 3 });
    expect(first(5, 200)).toEqual({ start: 5, step: 6, length: 5 });
    expect(first(6, 300)).toEqual({ start: 7, step: 30, length: 6 });
    expect(first(7, 1000)).toEqual({ start: 7, step: 150, length: 7 });
    expect(first(10, 3000)).toEqual({ start: 199, step: 210, length: 10 });
    for (const s of primeSteps(isPrime, 4, 1000, 1000)) for (let k = 0; k < 4; k++) expect(isPrime(s.start + k * s.step)).toBe(true);
  });

  it('all 27 terms of the PrimeGrid progression are prime', () => {
    for (let k = 0; k < 27; k++) expect(ap27Term(k).prime, String(k)).toBe(true);
    expect(AP27.start + AP27.step * b(26)).toBe(b('224584605939537911') + b(26) * b('18135696597948930'));
    expect(ap27Term(27).prime).toBe(false);
  });
});

describe('Pell’s equation', () => {
  it('two methods find the same least solutions', () => {
    for (let d = 2; d < 200; d++) {
      const s = pell(b(d));
      const c = chakravala(b(d));
      if (Number.isInteger(Math.sqrt(d))) { expect(s).toBeNull(); expect(c).toBeNull(); continue; }
      expect(s![0] ** b(2) - b(d) * s![1] ** b(2)).toBe(b(1));
      const last = c!.at(-1)!;
      expect(last.k).toBe(b(1));
      for (const { a, b: y, k } of c!) expect(a * a - b(d) * y * y).toBe(k);
      expect([last.a, last.b], String(d)).toEqual(s);
    }
    expect(pell(b(61))).toEqual([b(1766319049), b(226153980)]);
    expect(rootFraction(b(7))).toEqual({ first: b(2), block: [1, 1, 1, 4].map(b) });
    expect(rootFraction(b(109), 3)).toBeNull();
  });

  it('counts the cattle of the sun', () => {
    const h = HERD;
    const f = (x: number) => Math.round(x * 420) / 420;
    expect(f(h.whiteBulls - (5 / 6) * h.blackBulls)).toBe(h.yellowBulls);
    expect(f(h.blackBulls - (9 / 20) * h.dappledBulls)).toBe(h.yellowBulls);
    expect(f(h.dappledBulls - (13 / 42) * h.whiteBulls)).toBe(h.yellowBulls);
    expect(f((7 / 12) * (h.blackBulls + h.blackCows))).toBe(h.whiteCows);
    expect(f((9 / 20) * (h.dappledBulls + h.dappledCows))).toBe(h.blackCows);
    expect(f((11 / 30) * (h.yellowBulls + h.yellowCows))).toBe(h.dappledCows);
    expect(f((13 / 42) * (h.whiteBulls + h.whiteCows))).toBe(h.yellowCows);
    expect(HERD_TOTAL).toBe(50389082);
    expect(b(8 * (h.dappledBulls + h.yellowBulls)) * b(CATTLE.squareFree)).toBe(CATTLE.d * CATTLE.scale ** b(2));

    expect(cattlePower()).toBe(2329);
    const k = cattleMultiple();
    expect(isSquareB(b(h.whiteBulls + h.blackBulls) * k)).toBe(true);
    expect(isSquareB(b(8) * b(h.dappledBulls + h.yellowBulls) * k + b(1))).toBe(true);
    const total = (b(HERD_TOTAL) * k).toString();
    expect(total).toHaveLength(206545);
    expect(total.slice(0, 12)).toBe('776027140648');
    expect(total.slice(-12)).toBe('719455081800');
    expect(power(b(2), [b(3), b(2)], 3)).toEqual([b(99), b(70)]);
    expect(isPrimeB(b(4657))).toBe(true);
  });
});

describe('windmill outlines', () => {
  /** The unit squares covered, doubled so that centres are whole, in the way the demo draws them. */
  const cells = ([x, y, z]: readonly [number, number, number], hand = 1) => {
    const out = new Set<string>();
    const put = (cx: number, cy: number) => out.add(`${hand * cx},${cy}`);
    for (let i = 0; i < x; i++) for (let j = 0; j < x; j++) put(-x + 2 * i + 1, -x + 2 * j + 1);
    for (let i = 0; i < y; i++) for (let j = 0; j < z; j++) {
      let [a, b] = [-x + 2 * i + 1, -x - 2 * j - 1];
      for (let k = 0; k < 4; k++) { put(a, b); [a, b] = [-b, a]; }
    }
    return out;
  };
  it('Zagier’s step keeps the outline, mirrored in the middle case', () => {
    for (const p of [13, 29, 73, 97, 409]) for (const m of windmills(p)) {
      const mirrored = m[0] >= m[1] - m[2] && m[0] < 2 * m[1];
      const [a, b] = [cells(m), cells(zagier(m), mirrored ? -1 : 1)];
      expect(a.size).toBe(p);
      expect([...a].every((c) => b.has(c)), m.join()).toBe(true);
    }
  });
});
