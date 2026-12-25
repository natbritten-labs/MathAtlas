import { describe, expect, it } from 'vitest';
import { karatsubaTree, leaves, toomCook, toomExponent, transform, untransform, SEVENTEEN, powMod, readDigits } from '@/lib/fast-multiplication/numbers';
import { W_SCHEME, W_TARGET, borderTensor, cwScheme, cwTarget, tendsTo, worstError, schonhageAt } from '@/lib/fast-multiplication/border';
import { schonhageBound, easyLaser, bestLaser, progressionFree, ternaryFree, largestFree, behrend, tauBound } from '@/lib/fast-multiplication/exponent';
import { pack, packingExponent } from '@/lib/fast-multiplication/packing';
import { simulate, coldMisses, LOOP_ORDERS, order } from '@/lib/fast-multiplication/cache';
import { trianglesByListing, trianglesByMatrix, randomGraph, freivalds, product } from '@/lib/fast-multiplication/graphs';
import { RECORDS } from '@/lib/fast-multiplication/records';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('whole numbers', () => {
  it('Karatsuba gets every product right and makes 3^k leaves', () => {
    const rand = makeRandom(4);
    for (let t = 0; t < 50; t++) {
      const x = BigInt(Math.floor(rand() * 1e8));
      const y = BigInt(Math.floor(rand() * 1e8));
      expect(karatsubaTree(x, y).product).toBe(x * y);
    }
    expect(leaves(karatsubaTree(BigInt(1234), BigInt(5678)))).toBe(9);
    expect(leaves(karatsubaTree(BigInt('12345678'), BigInt('87654321')))).toBe(27);
  });
  it('Toom–Cook interpolates exactly', () => {
    const [x, y] = [BigInt('987654321987'), BigInt('123456789123')];
    for (const parts of [2, 3, 4, 5]) expect(toomCook(x, y, parts).product).toBe(x * y);
    expect(toomExponent(3)).toBeCloseTo(1.465, 3);
  });
  it('the number transform modulo 257 inverts and multiplies', () => {
    expect(powMod(SEVENTEEN.root, 16, 257)).toBe(1);
    expect(powMod(SEVENTEEN.root, 8, 257)).not.toBe(1);
    const a = [3, 1, 4, 1, 5];
    const b = [2, 7, 1, 8];
    const fa = transform(a, SEVENTEEN);
    const fb = transform(b, SEVENTEEN);
    const c = untransform(fa.map((v, i) => (v * fb[i]) % 257), SEVENTEEN);
    const direct = new Array(16).fill(0);
    a.forEach((x, i) => b.forEach((y, j) => (direct[i + j] += x * y)));
    expect(c).toEqual(direct.map((v) => v % 257));
  });
  it('reads digits', () => {
    expect(readDigits('12 345', 8)).toEqual({ digits: '12345' });
    expect('error' in readDigits('12a', 8)).toBe(true);
  });
});

describe('approximate schemes', () => {
  it('two products tend to the rank-three W tensor', () => {
    const cells = borderTensor(W_SCHEME);
    expect(tendsTo(cells, W_TARGET)).toBe(true);
    expect(worstError(cells, W_TARGET, 0.001)).toBeLessThan(0.0011);
  });
  it('Schönhage: the dot product comes out exactly and the outer product within ε', () => {
    const r = schonhageAt([1, 2, 3], [2, -1, 4], [[1, 2], [3, -1]], [[2, 0], [1, 1]], 1e-3);
    expect(r.dot).toBeCloseTo(r.trueDot, 3);
    r.outer.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(v - r.trueOuter[i][j])).toBeLessThan(0.05)));
  });
});

describe('exponents', () => {
  it('reproduce the textbook numbers', () => {
    expect(schonhageBound(4, 4)).toBeCloseTo(2.548, 3);
    expect(easyLaser(8)).toBeCloseTo(2.404, 3);
    expect(bestLaser(6).omega).toBeCloseTo(2.3872, 4);
    expect(tauBound([8], 7)).toBeCloseTo(Math.log2(7), 6);
    expect(packingExponent(1e7)).toBeCloseTo(2.25, 4);
  });
  it('progression-free sets', () => {
    expect(progressionFree(ternaryFree(100))).toBe(true);
    expect(largestFree(20).length).toBe(9);
    const b = behrend(3, 4);
    expect(progressionFree(b)).toBe(true);
  });
});

describe('packing', () => {
  it('c products give c + 1 products and one more in the ε part', () => {
    const A = [1, 2, -1];
    const P = [[1, 1], [2, 0], [0, 3], [1, -1], [2, 2], [1, 0]];
    const Q = [1, 2, 3, 4];
    const p = pack(A, P, Q);
    expect(p.products).toHaveLength(5);
    expect(p.recovered).toHaveLength(6);
    const mul = (a: number[], b: number[]) => { const o = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => (o[i + j] += x * y))); return o; };
    p.recovered.forEach((r, j) => expect(r).toEqual(mul(A, P[j])));
    expect(p.aq).toEqual(mul(A, Q));
  });
});

describe('cache', () => {
  it('visits every triple once in every order and block size', () => {
    for (const o of LOOP_ORDERS) for (const s of [3, 8]) expect([...order(8, o, s)].length).toBe(512);
  });
  it('ikj misses less than jki, and blocking helps', () => {
    const n = 48;
    expect(simulate(n, 'ikj', n).misses).toBeLessThan(simulate(n, 'jki', n).misses);
    expect(simulate(n, 'ijk', 8).misses).toBeLessThan(simulate(n, 'ijk', n).misses);
    expect(simulate(n, 'ikj', 8).misses).toBeGreaterThanOrEqual(coldMisses(n));
  });
});

describe('graphs', () => {
  it('A³ counts triangles six times', () => {
    const adj = randomGraph(14, 0.4, makeRandom(2));
    expect(trianglesByMatrix(adj)).toBe(trianglesByListing(adj).length);
  });
  it('Freivalds never rejects a right answer', () => {
    const rand = makeRandom(9);
    const a = [[1, 2], [3, 4]];
    const b = [[0, 1], [1, 0]];
    for (let t = 0; t < 20; t++) expect(freivalds(a, b, product(a, b), rand).agree).toBe(true);
  });
});

describe('records', () => {
  it('fall over time', () => {
    for (let i = 1; i < RECORDS.length; i++) {
      expect(RECORDS[i].omega).toBeLessThan(RECORDS[i - 1].omega);
      expect(RECORDS[i].at).toBeGreaterThan(RECORDS[i - 1].at);
    }
  });
});

describe('random 2 × 2 × 2 tensors', () => {
  it('have rank 2 about π/4 of the time', async () => {
    const { hyperdeterminant } = await import('@/components/FastMultiplication/Tensor/RandomRank');
    const rand = makeRandom(5);
    const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    let two = 0;
    const n = 40000;
    for (let i = 0; i < n; i++) if (hyperdeterminant(Array.from({ length: 8 }, normal)) > 0) two++;
    expect(Math.abs(two / n - Math.PI / 4)).toBeLessThan(0.01);
    expect(hyperdeterminant([1, 0, 0, 0, 0, 0, 0, 1])).toBeGreaterThan(0);
    expect(hyperdeterminant([1, 0, 0, 1, 0, -1, 1, 0])).toBeLessThan(0);
  });

  it('builds the easy Coppersmith–Winograd tensor from q + 2 approximate products', () => {
    for (const q of [1, 2, 3, 5, 8]) {
      const s = cwScheme(q);
      expect(s.u).toHaveLength(q + 2);
      expect(tendsTo(borderTensor(s), cwTarget(q))).toBe(true);
    }
  });

  it('reduces whole-number schemes modulo 2 and keeps them correct', async () => {
    const { bitCorrect, fromScheme } = await import('@/lib/fast-multiplication/flips');
    const { STRASSEN, WINOGRAD, nest } = await import('@/lib/fast-multiplication/scheme');
    expect(bitCorrect(fromScheme(STRASSEN))).toBe(true);
    expect(bitCorrect(fromScheme(WINOGRAD))).toBe(true);
    expect(fromScheme(nest(STRASSEN, STRASSEN)).rows).toHaveLength(49);
    expect(bitCorrect(fromScheme(nest(STRASSEN, STRASSEN)))).toBe(true);
  });

  it('gives 9/4 and the dual exponent 1/2 from the claimed rectangular formula', async () => {
    const { claimedRectangular } = await import('@/lib/fast-multiplication/exponent');
    expect(claimedRectangular(1, 1, 1)).toBeCloseTo(2.25, 12);
    expect(claimedRectangular(1, 1, 0.5)).toBe(2);
    expect(claimedRectangular(1, 1, 0.51)).toBeGreaterThan(2);
    expect(claimedRectangular(1, 2, 1)).toBeCloseTo(claimedRectangular(2, 1, 1), 12);
  });
});
