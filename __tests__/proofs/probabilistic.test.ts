import { describe, expect, it } from 'vitest';
import {
  binomialBig,
  complement,
  continueSampling,
  countCliques,
  erdosBound,
  expectedMonochromatic,
  lessThanOne,
  monochromaticCliques,
  randomColouring,
  ratioText,
  startSampling,
} from '@/lib/proofs/probabilistic';
import { seededRandom } from '@/lib/topology/plane-curves';

const complete = (n: number) => Array.from({ length: n }, (_, i) => ((1 << n) - 1) & ~(1 << i));

describe('Erdős’s random colourings', () => {
  it('computes binomials and the expectation exactly', () => {
    expect(binomialBig(6, 3)).toBe(BigInt(20));
    expect(binomialBig(100, 50).toString()).toBe('100891344545564193334812497256');
    expect(binomialBig(3, 5)).toBe(BigInt(0));
    // E(6, 3) = 20 · 2 / 8 = 5
    expect(expectedMonochromatic(6, 3)).toEqual({ num: BigInt(5), den: BigInt(1) });
    // E(5, 3) = 10 / 4 = 5/2
    expect(expectedMonochromatic(5, 3)).toEqual({ num: BigInt(5), den: BigInt(2) });
    expect(lessThanOne(expectedMonochromatic(4, 4))).toBe(true);
  });

  it('gives Erdős’s bound, at least 2^(k/2) for k ≥ 3', () => {
    expect(erdosBound(3)).toBe(3); // E(3, 3) = 1/4, E(4, 3) = 1
    expect(erdosBound(4)).toBe(6); // C(6, 4) = 15 < 32 ≤ C(7, 4) = 35
    for (let k = 3; k <= 30; k++) {
      const n = erdosBound(k);
      expect(lessThanOne(expectedMonochromatic(n, k))).toBe(true);
      expect(lessThanOne(expectedMonochromatic(n + 1, k))).toBe(false);
      expect(n).toBeGreaterThanOrEqual(Math.floor(2 ** (k / 2)));
    }
  });

  it('writes ratios to four figures', () => {
    expect(ratioText({ num: BigInt(5), den: BigInt(2) })).toBe('2.5');
    expect(ratioText({ num: BigInt(1), den: BigInt(3) })).toBe('0.3333');
    expect(ratioText({ num: BigInt(1), den: BigInt(10) ** BigInt(12) })).toBe('1.000 × 10^−12');
    expect(ratioText({ num: BigInt(10) ** BigInt(20), den: BigInt(3) })).toBe('3.333 × 10^19');
    expect(ratioText({ num: BigInt(0), den: BigInt(3) })).toBe('0');
  });

  it('counts cliques', () => {
    expect(countCliques(complete(6), 3).count).toBe(20);
    expect(countCliques(complete(10), 4).count).toBe(210);
    expect(countCliques(complete(30), 5).count).toBe(142506);
    expect(countCliques(new Array(8).fill(0), 3).count).toBe(0);
    expect(countCliques(complete(30), 8, 1000).complete).toBe(false);
  });

  it('counts monochromatic cliques of a random colouring consistently', () => {
    const red = randomColouring(12, seededRandom(4));
    const blue = complement(12, red);
    for (let i = 0; i < 12; i++) expect(red[i] & blue[i]).toBe(0);
    const brute = (k: number) => {
      let c = 0;
      for (let m = 0; m < 1 << 12; m++) {
        const vs = [...Array(12).keys()].filter((v) => (m >> v) & 1);
        if (vs.length !== k) continue;
        const mono = (adj: number[]) => vs.every((a) => vs.every((b) => a === b || (adj[a] >> b) & 1));
        if (mono(red) || mono(blue)) c++;
      }
      return c;
    };
    const m = monochromaticCliques(12, red, 4);
    expect(m.red + m.blue).toBe(brute(4));
  });

  it('samples reproducibly, with mean near the exact expectation', () => {
    let s = startSampling(10, 4, 400, 1);
    while (s.done < s.target) s = continueSampling(s, 50);
    let t = startSampling(10, 4, 400, 1);
    t = continueSampling(t, 400);
    expect(t.total).toBe(s.total);
    // E(10, 4) = 210 / 32 = 6.5625
    expect(s.total / s.done).toBeGreaterThan(5.5);
    expect(s.total / s.done).toBeLessThan(7.6);
  });

  it('finds colourings with no monochromatic K₄ on 5 vertices, where E < 1', () => {
    let s = startSampling(5, 4, 200, 3);
    s = continueSampling(s, 200);
    // E(5, 4) = 5/32, so at least 1 − 5/32 of colourings have none.
    expect(s.free / s.done).toBeGreaterThan(0.75);
    expect(s.firstFree).not.toBeNull();
  });

  it('clamps sizes', () => {
    const s = startSampling(999, 999, 1e9, -1);
    expect(s.n).toBe(30);
    expect(s.k).toBe(8);
    expect(s.target).toBe(5000);
    const t = continueSampling(startSampling(30, 3, 3, 1), 3);
    expect(t.done).toBe(3);
  });
});
