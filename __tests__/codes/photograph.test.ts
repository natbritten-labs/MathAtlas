import { describe, expect, it } from 'vitest';
import { binomialTail, flipBits, qFunction } from '@/lib/codes/channel';
import { decodePixel, encodePixel, pixelErrorRate, receivePicture } from '@/lib/codes/hadamard';
import { MARS } from '@/lib/codes/mars';
import { apart, FLASHES, flash, read, receivePhotograph, type Way } from '@/lib/codes/photograph';
import { makeRng, sample } from '@/lib/codes/random';

const sent = (grey: number, way: Way) => Array.from({ length: FLASHES[way] }, (_, j) => flash(grey, way, j));
const differ = (a: ArrayLike<number>, b: ArrayLike<number>) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] === b[i] ? 0 : 1; return n; };
const PATTERNS = Array.from({ length: 64 }, (_, g) => sent(g, 'code'));
const share = (way: Way, p: number, seeds: number[]) => {
  let wrong = 0;
  for (const seed of seeds) {
    const r = receivePhotograph(seed);
    MARS.forEach((g, i) => { if (r.grey(i, way, p) !== g) wrong++; });
  }
  return wrong / (seeds.length * MARS.length);
};
/** Four standard errors for a share measured on this many dots */
const slack = (q: number, n: number) => 4 * Math.sqrt((q * (1 - q)) / n) + 1e-4;

describe('the photograph sent as flashes', () => {
  it('has 64 patterns that differ in at least 16 places', () => {
    for (let a = 0; a < 64; a++) {
      expect(PATTERNS[a]).toEqual(encodePixel(a));
      for (let b = 0; b < a; b++) expect([16, 32]).toContain(differ(PATTERNS[a], PATTERNS[b]));
    }
  });

  it('repairs any seven wrong flashes, and not every eight', () => {
    const rng = makeRng(4);
    for (let g = 0; g < 64; g++) {
      for (let k = 0; k <= 7; k++) {
        for (let t = 0; t < 40; t++) {
          const got = [...PATTERNS[g]];
          for (const j of sample(32, k, rng)) got[j] ^= 1;
          expect(read(got, 'code')).toBe(g);
        }
      }
    }
    // Halfway to a neighbour, eight wrong flashes leave two patterns equally near
    const got = [...PATTERNS[5]];
    const places = got.map((_, j) => j).filter((j) => PATTERNS[5][j] !== PATTERNS[9][j]).slice(0, 8);
    for (const j of places) got[j] ^= 1;
    expect(apart(got, 5, 'code')).toBe(8);
    expect(apart(got, 9, 'code')).toBe(8);
  });

  it('finds a nearest pattern, as a search through all 64 does', () => {
    const rng = makeRng(9);
    for (let t = 0; t < 20000; t++) {
      const got = Array.from({ length: 32 }, () => (rng() < 0.5 ? 1 : 0));
      const away = PATTERNS.map((w) => differ(w, got));
      const g = read(got, 'code');
      expect(away[g]).toBe(Math.min(...away));
      if (t < 2000) expect(g).toBe(decodePixel(got.map((b) => 1 - 2 * b)).value);
    }
  });

  it('spoils flashes exactly as the binary symmetric channel does', () => {
    // The same stream of chance, handed to the library's channel
    const r = receivePhotograph(31);
    const rng = makeRng(31);
    for (let i = 0; i < 400; i++) expect([...r.received(i, 'code', 0.17)]).toEqual(flipBits(encodePixel(MARS[i]), 0.17, rng));
  });

  it('only adds wrong flashes as the noise is turned up', () => {
    const r = receivePhotograph(2);
    for (let i = 0; i < 300; i++) {
      const [a, b] = [r.received(i, 'code', 0.1), r.received(i, 'code', 0.3)];
      a.forEach((bit, j) => { if (bit !== PATTERNS[MARS[i]][j]) expect(b[j]).toBe(bit); });
    }
    expect(share('code', 0, [2])).toBe(0);
  });

  it('spoils as many lamps as the formulas say', () => {
    const seeds = [1, 2, 3, 4, 5];
    const n = seeds.length * MARS.length;
    for (const p of [0.05, 0.12, 0.2, 0.3, 0.4]) {
      const plain = 1 - (1 - p) ** 6;
      const repeat = 1 - (1 - binomialTail(5, p, 2)) ** 6;
      expect(Math.abs(share('plain', p, seeds) - plain)).toBeLessThan(slack(plain, n));
      expect(Math.abs(share('repeat', p, seeds) - repeat)).toBeLessThan(slack(repeat, n));
      const code = share('code', p, seeds);
      expect(code).toBeLessThanOrEqual(binomialTail(32, p, 7) + slack(code, n));
      expect(code).toBeLessThan(repeat);
      // The library's receiver, with noise on voltages that makes the same share of flashes wrong
      let sigma = 1;
      for (let lo = 0.1, hi = 9, k = 0; k < 50; k++) { sigma = (lo + hi) / 2; if (qFunction(1 / sigma) < p) lo = sigma; else hi = sigma; }
      const theirs = receivePicture(MARS, sigma, 'hard', makeRng(77));
      const q = theirs.reduce((s, g, i) => s + (g === MARS[i] ? 0 : 1), 0) / MARS.length;
      expect(Math.abs(code - q)).toBeLessThan(slack(Math.max(code, q), MARS.length) * 1.2);
      // Keeping the voltages would do better still, by the library's exact formula
      expect(pixelErrorRate(10 * Math.log10(32 / (12 * sigma * sigma)))).toBeLessThan(code + slack(code, n));
    }
  });

  it('changes a lamp only when fresh flashes have arrived', () => {
    const r = receivePhotograph(6);
    const before = r.received(10, 'code', 0.4);
    r.send(10);
    expect(r.received(10, 'code', 0.4)).toEqual(before);
    r.arrive(10);
    const after = r.received(10, 'code', 0.4);
    expect(after).not.toEqual(before);
    after.forEach((b, j) => expect(b !== flash(MARS[10], 'code', j)).toBe(r.luck(10, j) < 0.4));
    expect(r.had(10, 3)).toBe(r.luck(10, 3));
  });
});
