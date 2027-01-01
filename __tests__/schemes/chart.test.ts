import { describe, expect, it } from 'vitest';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { modPow } from '@/lib/number-theory/modular';
import { discriminant } from '@/lib/schemes/int-poly';
import { equalP, gaussCount, monicIrreducibles } from '@/lib/schemes/poly-mod-p';
import { fibreIntersection, fibreLayout } from '@/lib/schemes/spec-zx';
import { splitTypeFast, sumOfTwoSquares } from '@/lib/schemes/splitting';
import { routeOf } from '@/components/Schemes/Room/course';
import { COLUMN, CROWDED, spotOf } from '@/components/Schemes/Room/layout';
import { columnWords, sharedPrimes, smallWords, sum, tally } from '@/components/Schemes/Room/words';
import { COLUMNS, crossing, landings, largerIslands, numberOf, PRIMES } from '@/lib/schemes/chart';

const plus = (b: number) => [b, 0, 1];
const CUBIC = [-2, 0, 0, 1];
const m = (a: number, n: number) => ((a % n) + n) % n;

describe('the columns', () => {
  it('are the first 300 primes', () => {
    expect(PRIMES).toHaveLength(COLUMNS);
    expect(PRIMES.slice(0, 6)).toEqual([2, 3, 5, 7, 11, 13]);
    for (const p of PRIMES) for (let d = 2; d * d <= p; d++) expect(p % d).not.toBe(0);
  });

  it('have as many larger islands as a count by hand finds', () => {
    for (const p of [2, 3, 5, 7, 11, 13]) {
      // Every x² + ax + b, less those with a root
      let whole = 0;
      for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) if (![...Array(p).keys()].some((x) => (x * x + a * x + b) % p === 0)) whole++;
      expect(whole).toBe((p * (p - 1)) / 2);
      expect(largerIslands(p)).toHaveLength(whole);
      expect(gaussCount(p, 2)).toBe(whole);
    }
    for (const p of [2, 3, 5, 7]) {
      let whole = 0;
      for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) for (let c = 0; c < p; c++) if (![...Array(p).keys()].some((x) => (x ** 3 + a * x * x + b * x + c) % p === 0)) whole++;
      expect(whole).toBe((p ** 3 - p) / 3);
      expect(monicIrreducibles(p, 3)).toHaveLength(whole);
    }
  });

  it('give every larger island a place of its own, at the height used in the lesson', () => {
    for (const p of [2, 3, 5, 7, 11]) {
      const all = largerIslands(p);
      expect(new Set(all.map((l) => `${l.height}:${l.place}`)).size).toBe(all.length);
      for (const l of all) { expect(l.place).toBeLessThan(l.places); expect(l.height).toBeGreaterThan(-p / 2); expect(l.height).toBeLessThanOrEqual(p / 2); }
      const lesson = fibreLayout(p, 2).filter((l) => l.degree === 2);
      for (const l of all) expect(lesson.find((o) => equalP(o.g, l.g))?.height).toBe(l.height);
    }
  });
});

describe('where an equation lands', () => {
  it('agrees with the factoring behind the lesson', () => {
    for (const f of [plus(1), plus(-2), plus(3), plus(-5), plus(0), plus(-9), CUBIC, [1, 1, 1]]) {
      for (const p of PRIMES.slice(0, 40)) {
        const key = (g: number[], times: number) => `${g}^${times}`;
        expect(landings(f, p).map((l) => key(l.g, l.times)).sort()).toEqual(fibreIntersection(f, p).points.map((q) => key(q.g, q.multiplicity)).sort());
      }
    }
  });

  it('always adds up to the degree of the equation', () => {
    for (let b = -12; b <= 12; b++) for (const p of PRIMES) expect(landings(plus(b), p).reduce((s, l) => s + l.degree * l.times, 0)).toBe(2);
    for (const p of PRIMES) expect(landings(CUBIC, p).reduce((s, l) => s + l.degree * l.times, 0)).toBe(3);
  });

  it('touches numbers that solve it, and misses none', () => {
    for (const f of [plus(1), plus(-2), CUBIC]) for (const p of PRIMES.slice(0, 120)) {
      const brute = [...Array(p).keys()].filter((x) => m(f.length === 3 ? x * x + f[0] : ((x * x) % p) * x + f[0], p) === 0);
      const ours = landings(f, p).filter((l) => l.degree === 1).map((l) => numberOf(l, p)).sort((a, b) => a - b);
      expect(ours).toEqual(brute);
    }
  });

  it('agrees with Euler’s criterion at every column', () => {
    for (let b = -12; b <= 12; b++) for (const p of PRIMES.slice(1)) {
      const euler = modPow(m(-b, p), (p - 1) / 2, p);
      expect(crossing(landings(plus(b), p))).toBe(euler === 0 ? 'pinches' : euler === 1 ? 'parts' : 'closes');
    }
  });

  it('pinches exactly at the primes that divide the discriminant', () => {
    for (const f of [plus(1), plus(-2), plus(3), plus(-5), CUBIC]) for (const p of PRIMES) {
      expect(crossing(landings(f, p)) === 'pinches').toBe(discriminant(f) % p === 0);
    }
  });
});

describe('the patterns', () => {
  const upTo = sieveOfEratosthenes(5000);
  it('x² + 1 parts exactly at primes one more than a multiple of four, which are the sums of two squares', () => {
    for (const p of upTo) {
      const kind = crossing(landings(plus(1), p));
      expect(kind).toBe(p === 2 ? 'pinches' : p % 4 === 1 ? 'parts' : 'closes');
      if (p > 2) expect(kind === 'parts').toBe(sumOfTwoSquares(p) !== null);
    }
  });

  it('the other equations follow the remainders that the words give', () => {
    for (const p of PRIMES) {
      const at = (b: number) => crossing(landings(plus(b), p));
      if (p > 2) expect(at(-2) === 'parts').toBe([1, 7].includes(p % 8));
      if (p > 3) expect(at(3) === 'parts').toBe(p % 3 === 1);
      if (p > 2 && p !== 5) expect(at(-5) === 'parts').toBe([1, 9].includes(p % 10));
    }
  });

  it('x³ − 2 always touches one number at primes one less than a multiple of three, and otherwise three or none', () => {
    const seen = { parts: 0, closes: 0 };
    for (const p of PRIMES.slice(2)) {
      const kind = crossing(landings(CUBIC, p));
      expect({ split: 'parts', inert: 'closes', partial: 'some', ramified: 'pinches' }[splitTypeFast(CUBIC, p)]).toBe(kind);
      if (p % 3 === 2) { expect(kind).toBe('some'); continue; }
      // Gauss: three numbers exactly when p is a square plus 27 times a square
      let gauss = false;
      for (let y = 1; 27 * y * y < p; y++) if (Number.isInteger(Math.sqrt(p - 27 * y * y))) gauss = true;
      expect(kind).toBe(gauss ? 'parts' : 'closes');
      seen[kind as 'parts' | 'closes']++;
    }
    // Between a third and a half again of the other, as one in six is to one in three
    expect(seen.parts / (seen.parts + seen.closes)).toBeGreaterThan(0.25);
    expect(seen.parts / (seen.parts + seen.closes)).toBeLessThan(0.42);
  });

  it('two equations x² + b and x² + c land together only at primes dividing c − b', () => {
    const pairs: [number, number, number][] = [[1, -2, 3], [1, 3, 2], [-2, 3, 5]];
    for (const [b, c, where] of pairs) for (const p of PRIMES) {
      const there = new Set(landings(plus(b), p).map((l) => l.g.join()));
      expect(landings(plus(c), p).some((l) => there.has(l.g.join()))).toBe(p === where);
    }
    const found = (f: number[]) => PRIMES.map((p) => landings(f, p));
    expect(sharedPrimes([found(plus(1)), found(plus(-2)), found(plus(3))], PRIMES)).toEqual([2, 3, 5]);
    // With x³ − 2: x² = −3 and x³ = 2 give x = −2/3, so 4/9 = −3 and 31 = 0
    expect(sharedPrimes([found(CUBIC), found(plus(3))], PRIMES)).toEqual([31]);
  });
});

describe('the words on the chart', () => {
  const EQUATIONS = [plus(1), plus(-2), plus(3), plus(-5), plus(0), plus(12), plus(-9), CUBIC];
  /** Work out "a × a ± b = c" again from the printed line */
  const check = (said: string, f: number[]) => {
    const printed = said.match(/([\d ,×]+?)(?: ([+−]) (\d+))? = (−?[\d,]+)/)!;
    const plain = (s: string) => Number(s.replaceAll(',', '').replace('−', '-'));
    const product = printed[1].split('×').map(plain);
    expect(product).toHaveLength(f.length - 1);
    const value = product.reduce((a, b) => a * b, 1) + (printed[3] ? plain(printed[3]) * (printed[2] === '−' ? -1 : 1) : 0);
    expect(value).toBe(plain(printed[4]));
    return { x: product[0], value };
  };

  it('print sums that are right, for every island of the small clocks', () => {
    for (const f of EQUATIONS) for (const p of PRIMES.slice(0, 15)) for (let x = 0; x < p; x++) {
      const said = sum(f, x, p), { x: shown, value } = check(said, f), left = m(value, p);
      expect(shown).toBe(x);
      const times = said.match(/That is (−?[\d,]+) × (\d+)/);
      if (times) expect(Number(times[1].replaceAll(',', '').replace('−', '-')) * p).toBe(value);
      if (left === 0) expect(said).not.toContain('not 0');
      else expect(said.includes('not 0') || said.includes(`which is ${left} on this clock`)).toBe(true);
      expect(smallWords(f, x, p).includes('passes it by')).toBe(left !== 0);
    }
  });

  it('name the numbers that a brute search finds, in every column', () => {
    for (const f of EQUATIONS) for (const p of PRIMES) {
      const said = columnWords(f, p), roots: number[] = [];
      for (let x = 0; x < p; x++) if (m(f.length === 3 ? x * x + f[0] : ((x * x) % p) * x + f[0], p) === 0) roots.push(x);
      if (!roots.length) expect(said).toContain('no number makes');
      else {
        check(said.slice(said.indexOf('. ') + 2), f);
        for (const x of roots) expect(said).toMatch(new RegExp(`(answers are|and|,|hours,) ${x}\\b`));
      }
    }
  });

  it('count the partings', () => {
    const found = PRIMES.map((p) => landings(plus(1), p));
    expect(tally(found, 'parts')).toBe(PRIMES.filter((p) => p % 4 === 1).length);
    for (const b of [6, -7, 10, 12]) {
      // The general rule: only the remainder on division by 4b matters
      const seen = new Map<number, string>();
      for (const p of PRIMES) {
        if ((2 * b) % p === 0) continue;
        const kind = crossing(landings(plus(b), p)), r = p % (4 * Math.abs(b));
        expect(seen.get(r) ?? kind).toBe(kind);
        seen.set(r, kind);
      }
    }
  });
});

describe('the way the gold is drawn', () => {
  it('goes through every island that it touches, and through no other raised island', () => {
    for (const f of [plus(1), plus(-2), plus(3), plus(-5), plus(2), CUBIC]) {
      const route = routeOf(f);
      route.ways.forEach((way) => { for (let i = 1; i < way.length / 2; i++) expect(way[2 * i]).toBeGreaterThanOrEqual(way[2 * i - 2] - 1e-4); });
      const near = (u: number, v: number) => Math.min(...route.ways.map((way) => {
        let best = Infinity;
        for (let i = 0; i < way.length / 2; i++) best = Math.min(best, Math.hypot(way[2 * i] - u, way[2 * i + 1] - v));
        return best;
      }));
      for (const c of COLUMN.slice(0, 12)) {
        const touched = route.spots[c.index];
        for (const s of touched) expect(near(s.u, s.v)).toBeLessThan(s.r);
        const all = [...Array(c.p).keys()].map((k) => ({ u: c.u, v: (k - Math.floor((c.p - 1) / 2)) * c.step, r: c.small }));
        if (c.p <= CROWDED) all.push(...largerIslands(c.p).map((l) => spotOf(c, l)));
        for (const s of all) if (!touched.some((t) => Math.hypot(t.u - s.u, t.v - s.v) < 1e-6)) expect(near(s.u, s.v), `${f} at ${c.p}`).toBeGreaterThan(s.r * 0.9);
      }
    }
  });
});
