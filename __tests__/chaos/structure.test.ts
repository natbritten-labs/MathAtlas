import { describe, expect, it } from 'vitest';
import { closedOrbits, EVERY_WORD_A, henon, horseshoe, knead, kneadPartly, necklaces, parseWord, SHEETS, speak, spokenWords, stretchAlong, strips, unkneadTimes, wordExponent, wordOrbit } from '@/lib/chaos/stretch';
import { comeBack, crossings, inwardOf, measuredGap, melnikovGap, outwardCurve, saddleGrowth, trips, writeScript } from '@/lib/chaos/tangle';
import { approaches, betterSpread, blindSpread, breaking, closedOrbit, fateOf, kickCloud, newCloud, residue, valueOf, wildShare } from '@/lib/chaos/islands';
import { chaosTone, circleExponent, lockOf, patternLength, spells, tongue, winding } from '@/lib/chaos/routes';
import { averageRate, guessRate, henonFate } from '@/lib/chaos/open';
import { GREENE_K } from '@/lib/mechanics/chaos';
import { makeRng } from '@/lib/mechanics/numerics';

describe('stretching and folding', () => {
  it('measures the known stretch of each map', () => {
    for (const s of SHEETS) {
      const { long, short } = stretchAlong(s, s.start, 400);
      if (s.known) {
        expect(long / 400).toBeCloseTo(s.known[0], 2);
        expect(short / 400).toBeCloseTo(s.known[1], 2);
      } else {
        // Hénon: 0.42 and ln 0.3 for the sum.
        expect(long / 400).toBeGreaterThan(0.38);
        expect(long / 400).toBeLessThan(0.46);
        expect((long + short) / 400).toBeCloseTo(Math.log(0.3), 9);
      }
    }
  });
  it('agrees with the exact exponent of the logistic rule at 4', () => {
    expect(wordExponent('A', 4, 4, 20000)).toBeCloseTo(Math.LN2, 1);
    expect(wordExponent('AB', 2, 2)).toBe(-10);
    expect(typeof parseWord('aab')).toBe('string');
    expect(typeof parseWord('')).toBe('object');
    expect(typeof parseWord('ABC')).toBe('object');
  });
  it('undoes every kneading', () => {
    for (const kind of ['fold', 'cut'] as const) {
      let p: [number, number] = [0.312, 0.77];
      for (let i = 0; i < 6; i++) p = knead(...p, kind);
      const back = unkneadTimes(...p, 6, kind);
      expect(back[0]).toBeCloseTo(0.312, 9);
      expect(back[1]).toBeCloseTo(0.77, 9);
      for (const x of [0.2, 0.8]) kneadPartly(x, 0.4, 1, kind).forEach((v, i) => expect(v).toBeCloseTo(knead(x, 0.4, kind)[i], 9));
    }
  });
  it('builds the horseshoe orbit that any word asks for', () => {
    for (const w of ['L', 'R', 'LLR', 'LRRLRLL']) {
      const o = wordOrbit(w);
      o.forEach(([x, y], i) => {
        expect(x < 0.5 ? 'L' : 'R').toBe(w[i]);
        const next = horseshoe(x, y)!;
        const to = o[(i + 1) % o.length];
        expect(Math.hypot(next[0] - to[0], next[1] - to[1])).toBeLessThan(1e-9);
      });
    }
    expect([1, 2, 3, 4, 5, 6].map(closedOrbits)).toEqual([2, 1, 2, 3, 6, 9]);
    expect(strips(3)).toHaveLength(8);
  });
  it('counts the closed orbits of Hénon’s map as published', () => {
    // Biham and Wenzel (1989), Galias (2001): fixed points included, cycles of length 1 to 8 at a = 1.4, b = 0.3.
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => spokenWords(n, 1.4).length)).toEqual([2, 1, 0, 1, 0, 2, 4, 7]);
    expect([1, 2, 3, 4, 5, 6].map((n) => spokenWords(n, EVERY_WORD_A).length)).toEqual([1, 2, 3, 4, 5, 6].map((n) => necklaces(n).length));
    const s = speak('0111', 1.4)!;
    const [x, y] = henon(1.4, s.xs[0], 0.3 * s.xs[3]);
    expect(x).toBeCloseTo(s.xs[1], 8);
    expect(y).toBeCloseTo(0.3 * s.xs[0], 8);
  });
});

describe('the tangle', () => {
  it('draws a curve that really comes out of the saddle', () => {
    const c = outwardCurve(1.2, 2);
    // Every point must run back into the saddle when time is reversed.
    for (const [q0, p0] of c.points.slice(10, -1).filter((_, i) => i % 40 === 0)) {
      let [q, p] = [q0, p0];
      for (let i = 0; i < 9; i++) {
        q -= p;
        p -= 1.2 * Math.sin(q);
      }
      expect(Math.hypot(q, p)).toBeLessThan(0.05);
    }
    expect(saddleGrowth(1)).toBeCloseTo((3 + Math.sqrt(5)) / 2, 12);
    const x = crossings(c.points, inwardOf(c, 1.2).points);
    expect(x.length).toBeGreaterThan(6);
    expect(x.some(([q]) => Math.abs(q - Math.PI) < 1e-3)).toBe(true);
  });
  it('matches Melnikov’s formula while the push is small', () => {
    for (const [push, beat] of [[0.01, 1], [0.01, 3], [0.02, 2]]) {
      expect(measuredGap(push, beat, 0) / melnikovGap(push, beat)).toBeCloseTo(1, 2);
      expect(Math.abs(measuredGap(push, beat, Math.PI / 2))).toBeLessThan(1e-9);
    }
  });
  it('finds a start for a typed list of trips', () => {
    const wanted = [3, 1, 4, 1];
    const s = writeScript(wanted, 0.5);
    expect(s.met).toBe(4);
    expect(trips(s.v, 0.5, 0.7, 4)).toEqual(wanted);
    // With still suns the speck keeps its speed.
    expect(comeBack(0, 1.2, 0, 500)!.v).toBeCloseTo(1.2, 4);
  });
});

describe('order inside chaos', () => {
  it('finds where the most stubborn curve breaks, and the orbits beside it', () => {
    const golden = approaches([1], 150);
    expect(breaking(golden[golden.length - 1])).toBeCloseTo(GREENE_K, 3);
    expect(breaking(approaches([3], 40).pop()!)!).toBeLessThan(GREENE_K);
    const orbit = closedOrbit({ p: 5, q: 8 }, 0.9)!;
    const [x, y] = orbit[7];
    const next = y + (0.9 / (2 * Math.PI)) * Math.sin(2 * Math.PI * x);
    expect(Math.abs(Math.sin(Math.PI * (x + next - orbit[0][0])))).toBeLessThan(1e-4);
  });
  it('has a quarter for the golden residue at the last moment', () => {
    const top = approaches([1], 400).slice(-3);
    for (const r of top) {
      expect(residue(r, GREENE_K)!).toBeCloseTo(0.25, 2);
      expect(Math.abs(residue(r, 0.9)!)).toBeLessThan(0.01);
      expect(residue(r, 1)!).toBeGreaterThan(1);
    }
    expect(valueOf([1])).toBeCloseTo((Math.sqrt(5) - 1) / 2, 12);
    expect(valueOf([3, 1])).toBeCloseTo(1 / (3 + (Math.sqrt(5) - 1) / 2), 12);
  });
  it('tells curves from chaos and leaks only past the last curve', () => {
    expect(fateOf(0.5, 0.02, 0.5, 600).wild).toBe(false);
    expect(fateOf(0.01, 0.01, 3, 600).wild).toBe(true);
    expect(wildShare(0.5, 30)).toBeLessThan(0.1);
    expect(wildShare(5, 30)).toBeGreaterThan(0.9);
    const spread = (K: number) => {
      const c = newCloud(1500, 0, makeRng(1).uniform);
      for (let i = 0; i < 300; i++) kickCloud(c, K);
      return Math.max(...c.y.map(Math.abs));
    };
    expect(spread(0.9)).toBeLessThan(1);
    expect(spread(4)).toBeGreaterThan(3);
    expect(betterSpread(10) / blindSpread(10)).toBeLessThan(1);
  });
});

describe('ways into chaos', () => {
  it('doubles', () => {
    expect([2.9, 3.2, 3.5, 3.55, 3.84].map((r) => patternLength(r))).toEqual([1, 2, 4, 8, 3]);
    expect(patternLength(3.9)).toBeNull();
    const t = chaosTone(3.9, 0.2);
    expect(Math.max(...t)).toBeLessThanOrEqual(0.61);
    expect(chaosTone(2.8, 0.1).every(Number.isFinite)).toBe(true);
  });
  it('has calm spells that grow like one over the root of the gap', () => {
    const [a, b] = [spells(1e-3, 200000).mean, spells(1e-5, 200000).mean];
    expect(b / a).toBeGreaterThan(8);
    expect(b / a).toBeLessThan(11);
  });
  it('locks in tongues of the exact width', () => {
    const t = tongue(0, 1, 0.9)!;
    expect(t[1]).toBeCloseTo(0.9 / (2 * Math.PI), 6);
    expect(lockOf(0.5, 0.9)).toEqual({ p: 1, q: 2 });
    expect(winding(0.3, 0, 100)).toBeCloseTo(0.3, 9);
    expect(circleExponent(0.3, 0)).toBe(0);
  });
});

describe('open questions', () => {
  it('sees the guessed rate for hard kicks and calm windows near 1.4', () => {
    expect(averageRate(12, 60, 800).rate).toBeCloseTo(guessRate(12), 1);
    expect(henonFate(1.4).kind).toBe('wild');
    expect(henonFate(1.24)).toEqual({ kind: 'cycle', length: 7 });
    expect(henonFate(1.6).kind).toBe('gone');
  });
});
