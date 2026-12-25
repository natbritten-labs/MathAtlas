import { describe, expect, it } from 'vitest';
import { parse } from '@/lib/calculus/expr';
import { PLANE_SERIES, RIEMANN_SERIES, climb, mixFor, pattern, patternSum, steer, steerPlane } from '@/lib/real-analysis/rearrange';
import { closing, envelopes, hunt, iterate, tailBounds, trend } from '@/lib/real-analysis/sequences';
import { bestTower, blocksFor, checkTower, conclude, condensed, powerSum, termsToReach, testSeries } from '@/lib/real-analysis/series-tests';

const harmonic = RIEMANN_SERIES[0].term;

describe('rearranging', () => {
  it('steers the same terms to any target, using each once', () => {
    for (const T of [-1, 0, Math.LN2, 1.3]) {
      const r = steer(harmonic, () => T, 60000);
      expect(Math.abs(r.sums[59999] - T)).toBeLessThan(1e-3);
      expect(new Set(r.order).size).toBe(60000);
      expect(r.positives / r.negatives / mixFor(T)).toBeCloseTo(1, 1);
    }
  });
  it('gives ln 2 + ½ ln(p/q) for p positive terms to q negative ones', () => {
    for (const [p, m] of [[1, 1], [2, 1], [1, 2], [4, 1], [1, 4], [3, 5]]) expect(pattern(harmonic, p, m, 80000 * (p + m)).sums.at(-1)).toBeCloseTo(patternSum(p, m), 4);
    expect(patternSum(1, 4)).toBeCloseTo(0, 14);
  });
  it('climbs past any height, but cannot move an absolutely convergent series', () => {
    const c = climb(harmonic, 200000);
    expect(c.sums.at(-1)).toBeGreaterThan(5);
    expect(c.negatives).toBeGreaterThan(3);
    const s = steer(RIEMANN_SERIES[3].term, () => 3, 50000);
    expect(s.sums.at(-1)).toBeCloseTo((Math.PI * Math.PI) / 8, 4);
  });
  it('steers plane vectors to a point, where the series allows it', () => {
    const spin = PLANE_SERIES[0];
    for (const target of [{ x: 0, y: 0 }, { x: 1.5, y: -1 }, { x: -1, y: 2 }]) {
      const w = steerPlane((n) => spin.term(n, 2.4), target, 8000);
      expect(Math.hypot(w.path.at(-2)! - target.x, w.path.at(-1)! - target.y)).toBeLessThan(0.02);
      expect(new Set(w.order).size).toBe(8000);
      // nothing is left behind
      const used = new Set(w.order);
      for (let n = 1; n <= 700; n++) expect(used.has(n), String(n)).toBe(true);
    }
    const line = steerPlane((n) => PLANE_SERIES[1].term(n, 0), { x: 0.2, y: 0 }, 8000);
    expect(line.path.at(-1)).toBeCloseTo((Math.PI * Math.PI) / 6, 1);
  });
});

describe('tails and subsequences', () => {
  it('finds the envelopes of a sequence', () => {
    const e = envelopes((n) => (n % 2 ? 1 : -1) * (1 + 1 / n), 1000);
    expect(e.sup[0]).toBe(2);
    expect(e.sup[1]).toBeCloseTo(4 / 3, 12);
    expect(e.inf[0]).toBe(-1.5);
    for (let k = 1; k < 1000; k++) expect(e.sup[k] <= e.sup[k - 1] && e.inf[k] >= e.inf[k - 1]).toBe(true);
    const b = tailBounds(parse('(-1)^n (1+1/n)', ['n']), 100)!;
    expect(b.hi).toBeGreaterThanOrEqual(1.01);
    expect(b.hi).toBeLessThan(1.02);
  });
  it('hunts down a limit of a subsequence', () => {
    const values = Float64Array.from({ length: 20000 }, (_, k) => Math.sin(k + 1));
    const h = hunt(values, -1, 1, 12);
    expect(h.length).toBeGreaterThan(8);
    for (let k = 1; k < h.length; k++) {
      expect(h[k].hi - h[k].lo).toBeCloseTo((h[k - 1].hi - h[k - 1].lo) / 2, 12);
      expect(h[k].pick!).toBeGreaterThan(h[k - 1].pick!);
      const v = values[h[k].pick! - 1];
      expect(v >= h[k].lo && v <= h[k].hi).toBe(true);
    }
  });
  it('comes back ever closer to any point', () => {
    const c = closing(Math.sin, 0.5, 100000);
    expect(c.at(-1)!.gap).toBeLessThan(1e-4);
    for (let k = 1; k < c.length; k++) expect(c[k].gap).toBeLessThan(c[k - 1].gap);
  });
  it('iterates and reads the trend', () => {
    const r = iterate((x) => Math.sqrt(2 + x), 0, 60);
    expect(r.at(-1)).toBeCloseTo(2, 14);
    expect(trend(r)).toBe('up');
    expect(trend(iterate((x) => Math.sqrt(2 + x), 7, 60))).toBe('down');
    expect(trend(iterate(Math.cos, 0, 30))).toBe('mixed');
    expect(iterate((x) => x * x, 3, 100).length).toBeLessThan(10);
  });
});

describe('convergence tests', () => {
  const v = (s: string) => conclude(testSeries(parse(s, ['n'])));
  it.each([
    ['1/n^2', 'absolutely'], ['1/n', 'diverges'], ['1/sqrt(n)', 'diverges'], ['0.5^n', 'absolutely'], ['n^3/2^n', 'absolutely'], ['1.1^n/n^5', 'diverges'],
    ['(-1)^n/n', 'converges'], ['(-1)^(n+1)/sqrt(n)', 'converges'], ['(-1)^n/n^2', 'absolutely'], ['(-1)^n', 'diverges'], ['n/(n+1)', 'diverges'], ['sin(n)/n^2', 'absolutely'],
    ['1/(n^2+n)', 'absolutely'], ['(-1)^n n/(n+1)', 'diverges'], ['ln(n)/n^2', 'absolutely'], ['(-0.5)^n n', 'absolutely'], ['(1+1/n)^n', 'diverges'], ['sin(1/n)', 'diverges'], ['sin(1/n)/n', 'absolutely'],
    ['1/(n ln(n))', 'diverges'], ['1/(n ln(n)^2)', 'absolutely'], ['1/ln(n)', 'diverges'], ['(-1)^n/ln(n)', 'converges'], ['ln(n)/n^1.2', 'absolutely'], ['(1-1/n)^n/n', 'diverges'], ['e^(-n)', 'absolutely'], ['1-cos(1/n)', 'absolutely'], ['3', 'diverges'],
  ])('settles %s: %s', (s, want) => expect(v(s)).toBe(want));
  it.each(['sqrt(n+1)-sqrt(n)', 'sin(n)/n', '1/(n ln(n) ln(ln(n)))', '0/0'])('admits that it cannot settle %s', (s) => expect(v(s)).toBe('silent'));
  it('gathers terms in runs whose sums sit between two geometric series', () => {
    for (const p of [0.5, 1, 1.5, 2]) for (const r of condensed(p, 14)) {
      expect(r.sum).toBeLessThanOrEqual(r.cap * (1 + 1e-12));
      expect(r.sum).toBeGreaterThanOrEqual((r.cap / 2 ** p) * (1 - 1e-12));
    }
    let s = 0;
    for (let i = 5000; i > 0; i--) s += i ** -1.3;
    expect(powerSum(1.3, 5000)).toBeCloseTo(s, 11);
    expect(powerSum(2, 1e12)).toBeCloseTo((Math.PI * Math.PI) / 6, 11);
    expect(powerSum(1, 1e100)).toBeCloseTo(100 * Math.LN10 + 0.5772156649, 9);
  });
  it('counts the terms that reach a total', () => {
    // 1 + 1/2 + … first passes 2, 3, 5 and 10 at these n
    for (const [goal, n] of [[1, 1], [2, 4], [3, 11], [5, 83], [10, 12367]]) expect(termsToReach(1, goal)).toBe(n);
    for (const p of [0.5, 0.9, 1.2, 2]) for (const goal of [0.7, 1.3, 1.6]) {
      const n = termsToReach(p, goal)!;
      expect(powerSum(p, n)).toBeGreaterThanOrEqual(goal);
      if (n > 1) expect(powerSum(p, n - 1)).toBeLessThan(goal);
    }
    expect(Math.log10(termsToReach(1, 100)!)).toBeCloseTo((100 - 0.5772156649) / Math.LN10, 8);
    expect(termsToReach(2, 1.65)).toBeNull();
  });
});

describe('the leaning tower', () => {
  it('stands at the best lean and falls with a touch more', () => {
    const t = bestTower(10);
    expect(checkTower(t).stands).toBe(true);
    expect(t[0]).toBeCloseTo(powerSum(1, 10) / 2, 12);
    for (let k = 0; k < 10; k++) {
      const u = t.map((x, i) => (i <= k ? x + 0.001 : x));
      expect(checkTower(u).tipsAt).toBe(k);
    }
    expect(checkTower([-0.7, 0.4]).tipsAt).toBe(0);
  });
  it('counts blocks for a lean', () => {
    expect(blocksFor(1)).toBe(4);
    expect(blocksFor(2)).toBe(31);
    expect(blocksFor(3)).toBe(227);
    let [n, h] = [0, 0];
    while (h < 14) h += 1 / ++n;
    expect(blocksFor(7) / n).toBeCloseTo(1, 4);
  });
});
