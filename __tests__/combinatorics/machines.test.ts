import { describe, expect, it } from 'vitest';
import { binomial, catalan, factorial } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import * as S from '@/lib/combinatorics/series';
import { numericRoots, polyDivide, polyGcd, polyMul, polyText, roots } from '@/lib/combinatorics/poly';
import * as V from '@/lib/combinatorics/sieve';
import { partitionCount } from '@/lib/combinatorics/partitions';
import * as D from '@/lib/combinatorics/dominoes';
import * as B from '@/lib/combinatorics/boxes';
import * as W from '@/lib/combinatorics/walkers';

const count = (text: string, n = 12): bigint[] => {
  const s = S.readSpec(text);
  if (!s.ok) throw new Error(s.error);
  const c = S.countSpec(s.value, n);
  if (!c.ok) throw new Error(c.error);
  return c.value;
};
const nums = (text: string, n = 8) => count(text, n).map(Number);
const errorOf = (text: string): string => {
  const s = S.readSpec(text);
  if (!s.ok) return s.error;
  const c = S.countSpec(s.value, 12);
  return c.ok ? '' : c.error;
};

describe('the counting machine', () => {
  it('counts known families', () => {
    expect(nums('T = Z * Seq(T)')).toEqual([0, 1, 1, 2, 5, 14, 42, 132, 429]);
    expect(count('B = 1 + Z*B*B', 20)).toEqual(Array.from({ length: 21 }, (_, n) => catalan(n)));
    expect(nums('F = Seq(Z + Z^2)')).toEqual([1, 1, 2, 3, 5, 8, 13, 21, 34]);
    expect(count('P = Set(Seq(Z) * Z)', 30)).toEqual(Array.from({ length: 31 }, (_, n) => partitionCount(n)));
    expect(nums('D = Distinct(Z Seq(Z))')).toEqual([1, 1, 1, 2, 2, 3, 4, 5, 6]);
    // Binary necklaces and rooted trees without order (OEIS A000031 and A000081).
    expect(nums('N = Cyc(2Z)')).toEqual([0, 2, 3, 4, 6, 8, 14, 20, 36]);
    expect(nums('R = Z * Set(R)')).toEqual([0, 1, 1, 2, 4, 9, 20, 48, 115]);
    // Motzkin paths, and words without two equal neighbours through a system of rules.
    expect(nums('M = 1 + Z*M + Z^2*M*M')).toEqual([1, 1, 2, 4, 9, 21, 51, 127, 323]);
    expect(nums('W = 1 + A + B; A = Z*(1 + B); B = Z*(1 + A)')).toEqual([1, 2, 2, 2, 2, 2, 2, 2, 2]);
    expect(nums('X = X')).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
  it('explains what is wrong with a rule', () => {
    expect(errorOf('')).toMatch(/write a rule/);
    expect(errorOf('T = Z * Q')).toMatch(/Q has no rule/);
    expect(errorOf('T = Seq(1 + Z)')).toMatch(/size 0/);
    expect(errorOf('T = Z + T')).toMatch(/never settle/);
    expect(errorOf('T = (Z')).toMatch(/not closed/);
    expect(errorOf('T = Z +')).toMatch(/too soon/);
    expect(errorOf('T = Z ^ 99')).toMatch(/power/);
    expect(errorOf('Z = 1')).toMatch(/already has a meaning/);
    expect(errorOf('hello')).toMatch(/not a rule/);
    expect(errorOf('T = Z $ 2')).toMatch(/means nothing|does not fit/);
  });
  const found = (text: string, n = 48) => {
    const a = count(text, n);
    const eq = S.guessEquation(a);
    return { a, eq, closed: eq && S.closedForm(eq, a) };
  };
  it('finds closed forms and growth rates', () => {
    const fib = found('F = Seq(Z + Z^2)');
    expect(fib.closed!.form).toBe('1 / (1 − z − z^{2})');
    expect(S.growth(fib.closed!, fib.a)!.rate).toBeCloseTo((1 + Math.sqrt(5)) / 2, 9);
    const cat = found('B = 1 + Z*B*B');
    expect(cat.closed!.form).toBe('(1 − √(1 − 4z)) / 2z');
    expect(S.growth(cat.closed!, cat.a)!.rate).toBeCloseTo(4, 9);
    const motz = found('M = 1 + Z*M + Z^2*M*M');
    expect(motz.closed!.form).toBe('(1 − z − √(1 − 2z − 3z^{2})) / 2z^{2}');
    expect(S.growth(motz.closed!, motz.a)!.rate).toBeCloseTo(3, 9);
    const ternary = found('T = 1 + Z*T^3');
    expect(ternary.closed!.degree).toBe(3);
    expect(S.growth(ternary.closed!, ternary.a)!.rate).toBeCloseTo(27 / 4, 6);
    expect(S.equationText(ternary.eq!)).toContain('= 0');
    const schroeder = found('S = 1 + Z*S + Z*S*S');
    expect(S.growth(schroeder.closed!, schroeder.a)!.rate).toBeCloseTo(3 + 2 * Math.sqrt(2), 6);
    // Gaps in the sizes: only even sizes occur.
    const gaps = found('E = 1 + Z^2*E*E');
    expect(S.growth(gaps.closed!, gaps.a)!.rate).toBeCloseTo(2, 6);
  });
  it('every found equation really holds, and partitions have none', () => {
    for (const text of ['F = Seq(Z + Z^2)', 'M = 1 + Z*M + Z^2*M*M', 'T = 1 + Z*T^3']) {
      const { a, eq } = found(text);
      const z = 0.05;
      const F = a.reduceRight((s, v) => s * z + Number(v), 0);
      const at = (p: bigint[]) => p.reduceRight((s, v) => s * z + Number(v), 0);
      expect(eq!.reduce((s, p, k) => s + at(p) * F ** k, 0)).toBeCloseTo(0, 9);
    }
    expect(S.guessEquation(count('P = Set(Z*Seq(Z))', 48))).toBeNull();
    expect(S.guessRecurrence(count('P = Set(Z*Seq(Z))', 48))).toBeNull();
  });
  it('finds recurrences with changing coefficients', () => {
    const r = S.guessRecurrence(count('B = 1 + Z*B*B', 40))!;
    // (n + 2) C(n + 1) = (4n + 2) C(n)
    expect(r).toEqual([[-BigInt(2), -BigInt(4)], [BigInt(2), BigInt(1)]]);
    const central = Array.from({ length: 40 }, (_, n) => binomial(2 * n, n));
    expect(S.guessRecurrence(central)).toEqual([[-BigInt(2), -BigInt(4)], [BigInt(1), BigInt(1)]]);
    expect(S.guessRecurrence(Array.from({ length: 30 }, (_, n) => factorial(n)))).toEqual([[-BigInt(1), -BigInt(1)], [BigInt(1)]]);
    expect(S.observedRate(central)!).toBeCloseTo(4, 1);
    expect(S.observedRate([BigInt(1), BigInt(2)])).toBeNull();
  });
});

describe('polynomials', () => {
  it('multiplies, divides and finds common factors', () => {
    const a = [BigInt(1), BigInt(2), BigInt(1)];
    const b = [BigInt(1), BigInt(1)];
    expect(polyDivide(polyMul(a, b), a)).toEqual(b);
    expect(polyDivide([BigInt(1), BigInt(0), BigInt(1)], b)).toBeNull();
    expect(polyGcd(a, b)).toEqual(b);
    expect(polyText([BigInt(1), -BigInt(3), BigInt(0), BigInt(1)])).toBe('1 − 3z + z^{3}');
    expect(polyText([])).toBe('0');
  });
  it('finds all roots, once each', () => {
    const r = roots(polyMul([BigInt(1), -BigInt(1)], polyMul([BigInt(1), -BigInt(1)], [BigInt(1), BigInt(0), BigInt(1)]))).sort((a, b) => a[1] - b[1]);
    expect(r).toHaveLength(3);
    expect(r[0][1]).toBeCloseTo(-1, 9);
    expect(r[1][0]).toBeCloseTo(1, 9);
    expect(numericRoots([0, 0, 1])).toEqual([[0, 0], [0, 0]]);
    expect(numericRoots([5])).toEqual([]);
  });
});

describe('inclusion and exclusion', () => {
  it('always gives the union', () => {
    const rng = makeRng(1);
    for (let t = 0; t < 50; t++) {
      const circles = Array.from({ length: 1 + (t % 5) }, () => ({ x: rng(), y: rng(), r: 0.1 + rng() / 2 }));
      const dots = Array.from({ length: 120 }, (): [number, number] => [rng(), rng()]);
      const { terms, inAny } = V.overlapTerms(circles, dots);
      expect(terms.reduce((s, x) => s + x.sign * x.count, 0)).toBe(inAny);
    }
  });
  it('counts permutations that miss a board in two ways', () => {
    const rng = makeRng(2);
    for (let t = 0; t < 60; t++) {
      const n = 1 + (t % 7);
      const rows = Array.from({ length: n }, () => Math.floor(rng() * (1 << n)) & Math.floor(rng() * (1 << n)));
      const sums = V.avoidingSums(V.rookNumbers(rows, n));
      expect(sums[n]).toBe(V.countAvoiding(rows, n));
      const p = V.randomAvoiding(rows, n, rng);
      expect(p === null).toBe(sums[n] === BigInt(0));
      if (p) expect(new Set(p).size === n && p.every((c, r) => !(rows[r] & (1 << c)))).toBe(true);
    }
    const diagonal = Array.from({ length: 8 }, (_, i) => 1 << i);
    expect(V.countAvoiding(diagonal, 8)).toBe(BigInt(14833));
    for (let n = 3; n <= 8; n++) expect(V.menage(n)).toBe(V.countAvoiding(Array.from({ length: n }, (_, i) => (1 << i) | (1 << ((i + 1) % n))), n));
  });
  it('sieves', () => {
    for (const n of [1, 30, 360, 2310]) {
      const primes = V.primeFactors(n);
      const { left } = V.sieveSteps(n, primes);
      const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
      const direct = Array.from({ length: n }, (_, i) => i + 1).filter((m) => gcd(m, n) === 1).length;
      expect(left[left.length - 1]).toBe(direct);
      expect(V.sieveTerms(n, primes).reduce((s, v, k) => s + (k % 2 ? -v : v), 0)).toBe(direct);
    }
  });
});

describe('dominoes', () => {
  it('counts rectangles and Aztec diamonds', () => {
    expect(D.dominoTilings(D.rectangle(8, 8)).count).toBe(BigInt(12988816));
    expect(D.dominoTilings(D.rectangle(2, 10)).count).toBe(BigInt(89));
    expect(D.dominoTilings(D.rectangle(3, 3)).count).toBe(BigInt(0));
    for (let n = 1; n <= 5; n++) expect(D.dominoTilings(D.aztecRegion(n)).count).toBe(D.aztecCount(n));
    const cut = D.rectangle(8, 8);
    cut.cells[0] = cut.cells[63] = 0;
    expect(D.dominoTilings(cut).count).toBe(BigInt(0));
  });
  it('agrees with Kasteleyn on random regions without holes', () => {
    const rng = makeRng(31);
    let tested = 0;
    for (let t = 0; t < 300; t++) {
      const r = D.rectangle(6, 5);
      for (let k = 0; k < 30; k++) if (rng() < 0.12) r.cells[k] = 0;
      if (D.hasHole(r)) continue;
      tested++;
      expect(D.kasteleynCount(r)).toBe(D.dominoTilings(r).count);
    }
    expect(tested).toBeGreaterThan(40);
    const ring = D.rectangle(3, 3);
    ring.cells[4] = 0;
    expect(D.hasHole(ring)).toBe(true);
    expect(D.dominoTilings(ring).count).toBe(BigInt(2));
  });
  it('samples tilings evenly', () => {
    const rng = makeRng(8);
    const t = D.dominoTilings(D.rectangle(4, 3));
    expect(t.count).toBe(BigInt(11));
    const seen = new Map<string, number>();
    for (let i = 0; i < 5500; i++) {
      const s = JSON.stringify(t.sample(rng)!.sort((a, b) => a[0] - b[0]));
      seen.set(s, (seen.get(s) ?? 0) + 1);
    }
    expect(seen.size).toBe(11);
    for (const v of seen.values()) expect(Math.abs(v - 500)).toBeLessThan(110);
    expect(D.dominoTilings(D.rectangle(3, 3)).sample(rng)).toBeNull();
  });
  it('shuffles the Aztec diamond evenly', () => {
    const rng = makeRng(17);
    const seen = new Map<string, number>();
    for (let i = 0; i < 12800; i++) {
      let a = D.emptyAztec();
      for (let k = 0; k < 3; k++) a = D.shuffleStep(a, rng);
      const key = a.tiles.map(D.direction).join('');
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    expect(seen.size).toBe(64);
    const chi = [...seen.values()].reduce((s, v) => s + (v - 200) ** 2 / 200, 0);
    expect(chi).toBeLessThan(110);
  });
  it('covers the diamond exactly and freezes the corners', () => {
    const rng = makeRng(4);
    for (const across of [0.5, 0.8]) {
      let a = D.emptyAztec();
      for (let k = 0; k < 120; k++) a = D.shuffleStep(a, rng, across);
      const cover = new Uint8Array(240 * 240);
      a.tiles.forEach((c, k) => {
        const d = D.direction(c);
        if (d) {
          cover[k]++;
          cover[d <= D.SOUTH ? k + 1 : k + 240]++;
        }
      });
      cover.forEach((v, k) => {
        if (v !== (D.inDiamond(120, k % 240, Math.floor(k / 240)) ? 1 : 0)) throw new Error(`cell ${k} is covered ${v} times`);
      });
      const f = D.frozenShare(a, across);
      expect(f.frozen / f.outside).toBeGreaterThan(0.93);
    }
  });
});

describe('stacked boxes', () => {
  const list = (r: B.Room): string[] => {
    const out: string[] = [];
    const h = new Array<number>(r.a * r.b).fill(0);
    const go = (k: number) => {
      if (k === h.length) {
        out.push(h.join());
        return;
      }
      const top = Math.min(k >= r.b ? h[k - r.b] : r.c, k % r.b ? h[k - 1] : r.c);
      for (let v = 0; v <= top; v++) {
        h[k] = v;
        go(k + 1);
      }
    };
    go(0);
    return out;
  };
  it('agrees with MacMahon', () => {
    for (const r of [{ a: 1, b: 1, c: 5 }, { a: 2, b: 2, c: 2 }, { a: 2, b: 3, c: 2 }, { a: 3, b: 3, c: 3 }, { a: 1, b: 3, c: 2 }]) expect(B.macMahon(r)).toBe(BigInt(list(r).length));
    expect(B.macMahon({ a: 3, b: 3, c: 3 })).toBe(BigInt(980));
  });
  it('samples evenly', () => {
    const r = { a: 2, b: 2, c: 2 };
    const seen = new Map<string, number>();
    for (let i = 0; i < 10000; i++) {
      const k = B.randomStack(r, i * 7 + 1).join();
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    expect(seen.size).toBe(20);
    const chi = [...seen.values()].reduce((s, v) => s + (v - 500) ** 2 / 500, 0);
    expect(chi).toBeLessThan(44);
  });
  it('shows the same number of each kind of face whatever the stack', () => {
    const r = { a: 4, b: 3, c: 5 };
    for (let s = 1; s < 20; s++) {
      const h = B.randomStack(r, s);
      const f = B.lozenges(r, h);
      expect([f.filter((x) => x.kind === 'top').length, f.filter((x) => x.kind === 'left').length, f.filter((x) => x.kind === 'right').length]).toEqual([12, 15, 20]);
      const w = B.stackToWalkers(r, h);
      expect(W.firstMeeting(w)).toBeNull();
      expect(w.every((p) => p.length === 10 && p[9] - p[0] === 4 - 5)).toBe(true);
    }
    // And the walkers are counted by the determinant.
    expect(W.apartFamilies([4, 2, 0], [3, 1, -1], 9)).toBe(B.macMahon(r));
  });
  it('raises and lowers only to legal stacks', () => {
    const r = { a: 3, b: 3, c: 3 };
    let h: B.Heights = new Uint8Array(9);
    h = B.raise(r, h, 1, 1);
    expect([...h]).toEqual([1, 1, 0, 1, 1, 0, 0, 0, 0]);
    expect(B.canRaise(r, h, 0, 0)).toBe(true);
    expect(B.canRaise(r, h, 1, 1)).toBe(false);
    expect(B.canLower(r, h, 1, 1)).toBe(true);
    expect([...B.lower(r, h, 0, 0)]).toEqual(new Array(9).fill(0));
  });
});

describe('walkers', () => {
  it('counts families that never meet in two ways', () => {
    for (const [s, e, t] of [[[4, 2, 0], [4, 2, 0], 6], [[6, 2, 0], [3, 1, -1], 7], [[4, 2], [2, 0], 4], [[8, 4, 2, 0], [6, 4, 2, 0], 6]] as [number[], number[], number][]) expect(W.apartFamilies(s, e, t)).toBe(W.apartFamiliesDirect(s, e, t));
  });
  it('samples them evenly', () => {
    const rng = makeRng(2);
    const total = Number(W.apartFamilies([2, 0], [2, 0], 4));
    const seen = new Map<string, number>();
    for (let i = 0; i < total * 400; i++) {
      const p = W.randomApart([2, 0], [2, 0], 4, rng)!;
      expect(W.firstMeeting(p)).toBeNull();
      seen.set(JSON.stringify(p), (seen.get(JSON.stringify(p)) ?? 0) + 1);
    }
    expect(seen.size).toBe(total);
    for (const v of seen.values()) expect(Math.abs(v - 400)).toBeLessThan(100);
    expect(W.randomApart([0, 2], [0, 2], 2, rng)).toBeNull();
    expect(W.randomWalks([0], [9], 2, rng)).toBeNull();
  });
  it('pairs off meeting families by swapping tails', () => {
    // List every family for every pairing; the swap must match odd with even.
    const starts = [2, 0];
    const ends = [2, 0];
    const paths = (s: number, e: number) => Array.from({ length: 16 }, (_, m) => [0, 1, 2, 3].reduce((p, i) => [...p, p[p.length - 1] + (m & (1 << i) ? 1 : -1)], [s])).filter((p) => p[4] === e);
    const straight = paths(starts[0], ends[0]).flatMap((a) => paths(starts[1], ends[1]).map((b) => [a, b]));
    const crossed = paths(starts[0], ends[1]).flatMap((a) => paths(starts[1], ends[0]).map((b) => [a, b]));
    const met = straight.filter((f) => W.firstMeeting(f));
    expect(new Set(met.map((f) => JSON.stringify(W.swapTails(f)))).size).toBe(crossed.length);
    for (const f of met) expect(W.swapTails(W.swapTails(f))).toEqual(f);
    const terms = W.determinantTerms(W.walkMatrix(starts, ends, 4));
    expect(terms.reduce((s, t) => s + BigInt(t.sign) * t.ways, BigInt(0))).toBe(BigInt(straight.length - met.length));
  });
  it('gives every minor of a network as a sum over routes that keep apart', () => {
    const rng = makeRng(6);
    const pick = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
    for (let t = 0; t < 20; t++) {
      const net = W.threeLineNetwork(Array.from({ length: 9 }, () => Math.floor(rng() * 5)));
      const m = W.networkMatrix(net);
      for (const r of pick) for (const c of pick) {
        if (r.length !== c.length) continue;
        const minor = W.smallDeterminant(r.map((i) => c.map((j) => m[i][j])));
        expect(W.apartRoutes(net, r, c).reduce((s, f) => s + f.weight, 0)).toBeCloseTo(minor, 6);
      }
    }
    expect(W.apartChance([2, 0], [2, 0], 4)).toBeCloseTo(20 / 36, 12);
  });
});
