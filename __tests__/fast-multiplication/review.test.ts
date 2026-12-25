import { describe, expect, it } from 'vitest';
import { blaser, claimedFloor, constantFor, crossing, firstSize, landsberg, refereedFloor, squareLowerBound } from '@/lib/fast-multiplication/floors';
import { listWalks, power, randomGraph, toggleLink } from '@/lib/fast-multiplication/graphs';
import { drawShape, readPad, trainNetwork } from '@/lib/fast-multiplication/network';
import { publishedSchemes } from '@/lib/fast-multiplication/published';
import { RECORDS, SIDE_RECORDS, SMALL_CASES } from '@/lib/fast-multiplication/records';
import { STRASSEN, WINOGRAD, isCorrect, schoolbookScheme } from '@/lib/fast-multiplication/scheme';
import { combinations, schemeFrom } from '@/lib/fast-multiplication/span';
import { passesCheck, runJob, tooClose } from '@/components/FastMultiplication/shared/timing';
import { randomMatrix, runScheme } from '@/lib/fast-multiplication/run';
import { makeRandom } from '@/lib/quantum-mechanics/random';

const factors = (s: typeof STRASSEN) => s.u.map((a, k) => ({ a, b: s.v[k] }));

describe('lower bounds', () => {
  it('Landsberg’s bound passes Bläser’s from n = 133 and stays below 3n²', () => {
    expect(firstSize((n) => landsberg(n) > blaser(n))).toBe(133);
    for (const n of [200, 1e4, 1e6, 1e9]) expect(landsberg(n)).toBeLessThan(3 * n * n);
  });
  it('the claimed floor overtakes them where the lesson says', () => {
    expect(firstSize((n) => claimedFloor(n) > blaser(n))).toBe(621);
    expect(firstSize((n) => claimedFloor(n) > refereedFloor(n))).toBe(771);
  });
  it('no bundled scheme or listed record goes below a lower bound', () => {
    for (const c of SMALL_CASES) {
      expect(squareLowerBound(Number(c.dims[0]))).toBe(c.lower);
      expect(c.lower).toBeLessThanOrEqual(c.best);
    }
    for (const { scheme: s, products } of publishedSchemes()) if (s.m === s.n && s.n === s.p) expect(products).toBeGreaterThanOrEqual(squareLowerBound(s.m));
  });
  it('a constant and its crossing undo each other', () => {
    for (const p of [2.25, 2.371339]) expect(crossing(constantFor(12, p), p)).toBeCloseTo(12, 9);
    // 2n³ = 2·n^(9/4) at n = 1.
    expect(crossing(Math.log10(2), 2.25)).toBeCloseTo(0, 9);
  });
});

describe('building a scheme', () => {
  it('finds how to add up the products of every known scheme, exactly', () => {
    for (const s of [STRASSEN, WINOGRAD, schoolbookScheme(2, 2, 2)]) expect(isCorrect(schemeFrom(factors(s))!)).toBe(true);
  });
  it('loses at least one entry when any of Strassen’s products is left out', () => {
    for (let k = 0; k < 7; k++) expect(combinations(factors(STRASSEN).filter((_, i) => i !== k)).some((p) => !p)).toBe(true);
  });
  it('copes with none, empty, repeated and fractional products', () => {
    expect(combinations([])).toEqual([null, null, null, null]);
    expect(combinations([{ a: [0, 0, 0, 0], b: [0, 0, 0, 0] }])).toEqual([null, null, null, null]);
    expect(isCorrect(schemeFrom([...factors(STRASSEN), ...factors(STRASSEN).slice(0, 2)])!)).toBe(true);
    // c11 = a11·b11 + a12·b21 as half of a sum and a difference.
    const parts = combinations([{ a: [1, 0, 0, 0], b: [1, 0, 1, 0] }, { a: [1, 0, 0, 0], b: [1, 0, -1, 0] }, { a: [0, 1, 0, 0], b: [0, 0, 1, 0] }]);
    expect(parts[0]).toEqual([[1, 2], [1, 2], [1, 1]]);
  });
});

describe('timings', () => {
  it('every method’s answers pass their checks', () => {
    for (const method of ['school', 'karatsuba', 'fft', 'bigint'] as const) expect(runJob({ kind: 'numbers', method, digits: 200, seed: 3, budget: 1 }).agrees, method).toBe(true);
    for (const method of ['ordinary', 'strassen', 'winograd'] as const) {
      const t = runJob({ kind: 'matrices', method, n: 32, stop: 2, seed: 3, budget: 1 });
      expect(t.agrees, method).toBe(true);
      expect(t.ms).toBeGreaterThan(0);
      expect(Number.isFinite(t.ms)).toBe(true);
    }
  });
  it('the check catches a single wrong entry', () => {
    const rand = makeRandom(8);
    const [a, b] = [randomMatrix(16, rand, 1), randomMatrix(16, rand, 1)];
    const { c } = runScheme(null, 16, a, b);
    expect(passesCheck(16, a, b, c, rand)).toBe(true);
    c[37] += 1;
    expect(passesCheck(16, a, b, c, rand)).toBe(false);
  });
  it('near ties are not called', () => {
    expect(tooClose(100, 104)).toBe(true);
    expect(tooClose(100, 90)).toBe(false);
  });
});

describe('networks', () => {
  it('lists as many walks as the matrix power counts', () => {
    const g = randomGraph(7, 0.5, makeRandom(2));
    for (const k of [1, 2, 3, 4]) expect(listWalks(g, 0, 3, k, 1e6)).toHaveLength(power(g, k)[0][3]);
  });
  it('a link toggled twice is back where it was', () => {
    const g = randomGraph(7, 0.5, makeRandom(2));
    const h = toggleLink(g, 1, 4);
    expect(h[1][4]).toBe(1 - g[1][4]);
    expect(h[4][1]).toBe(h[1][4]);
    expect(toggleLink(h, 4, 1)).toEqual(g);
  });
  it('the small network names most new drawings correctly', () => {
    const net = trainNetwork(makeRandom(11));
    const rand = makeRandom(99);
    let right = 0;
    for (let t = 0; t < 400; t++) {
      const { shares } = readPad(net, drawShape(t % 4, rand));
      expect(shares.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 9);
      if (shares.indexOf(Math.max(...shares)) === t % 4) right++;
    }
    expect(right).toBeGreaterThan(360);
  });
});

describe('the record list', () => {
  it('has distinct places on the timeline and a reason for every result beside the line', () => {
    const all = [...RECORDS, ...SIDE_RECORDS];
    expect(new Set(all.map((r) => r.at)).size).toBe(all.length);
    for (const r of SIDE_RECORDS) expect(r.aside).toBeTruthy();
  });
});
