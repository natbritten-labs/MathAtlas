import { describe, expect, it } from 'vitest';
import { bare, below, held, inverse, isPrime, shortWay, sources, stuck, undo } from '@/lib/rings-and-fields/threads';

const SIZES = [2, 3, 4, 6, 9, 12, 13, 30, 49, 60, 61, 210, 211, 358, 359];
const all = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('threads between two rings', () => {
  it('leaves n − n/gcd(k, n) pegs bare, and the rest hold gcd(k, n) each', () => {
    for (const n of SIZES) for (const k of all(n)) {
      // The common divisor by search, not by Euclid
      let g = n;
      while (n % g || k % g) g--;
      const count = held({ n, k, c: 5 % n });
      expect(count.filter((h) => h === 0)).toHaveLength(n - n / g);
      expect(bare({ n, k, c: 0 })).toBe(n - n / g);
      expect(new Set(count.filter(Boolean))).toEqual(new Set([g]));
    }
  });
  it('never leaves a peg bare by adding, and adding back undoes it', () => {
    for (const n of SIZES) for (const c of all(n)) {
      expect(held({ n, k: 1, c }).every((h) => h === 1)).toBe(true);
      expect(undo({ n, k: 1, c })).toEqual({ n, k: 1 % n, c: (n - c) % n });
    }
  });
  it('sends every thread to one peg when multiplying by nought', () => {
    expect(held({ n: 211, k: 0, c: 0 })[0]).toBe(211);
    expect(undo({ n: 211, k: 0, c: 0 })).toBeNull();
  });
  it('finds the inverse that a search finds, and none where there is none', () => {
    for (const n of SIZES) for (const k of all(n)) {
      const found = all(n).find((b) => (b * k) % n === 1);
      expect(inverse(k, n)).toBe(found ?? null);
    }
    expect(inverse(2, 211)).toBe(106);
    expect(inverse(4, 359)).toBe(90);
  });
  it('matches one to one for every multiplier but nought exactly when n is prime', () => {
    for (const n of SIZES) {
      const works = all(n).slice(1).every((k) => new Set(all(n).map((x) => (k * x) % n)).size === n);
      expect(works).toBe(isPrime(n));
      expect(stuck(n) === null).toBe(isPrime(n));
    }
    expect(stuck(210)).toBe(2);
  });
  it('shows division when turned over', () => {
    for (const rule of [{ n: 359, k: 4, c: 0 }, { n: 211, k: 5, c: 0 }, { n: 211, k: 2, c: 17 }, { n: 12, k: 7, c: 4 }, { n: 210, k: 11, c: 3 }]) {
      const back = undo(rule)!;
      const down = new Set(all(rule.n).map((x) => `${below(rule, x)}-${x}`));
      expect(new Set(all(rule.n).map((y) => `${y}-${below(back, y)}`))).toEqual(down);
      // Turned about the line through peg 0, a multiplication also lands on the threads of its inverse in place
      if (rule.c === 0) expect(new Set(all(rule.n).map((x) => `${(rule.n - below(rule, x)) % rule.n}-${(rule.n - x) % rule.n}`))).toEqual(down);
    }
  });
  it('lists the threads on a peg', () => {
    expect(sources({ n: 210, k: 2, c: 0 }, 14)).toEqual([7, 112]);
    expect(sources({ n: 210, k: 2, c: 0 }, 15)).toEqual([]);
  });
  it('keeps the distributive law', () => {
    let s = 7;
    const next = (n: number) => { s = (s * 48271) % 2147483647; return s % n; };
    for (let i = 0; i < 2000; i++) {
      const n = SIZES[next(SIZES.length)], [a, x, y] = [next(n), next(n), next(n)], times = (u: number, v: number) => below({ n, k: u, c: 0 }, v);
      expect(times(a, (x + y) % n)).toBe((times(a, x) + times(a, y)) % n);
    }
  });
  it('draws the epicycloid with k − 1 points, seen from above', () => {
    const n = 2110;
    for (const k of [2, 3, 4, 5, 6]) {
      // The curve traced by a circle of radius r that rolls round one of radius (k − 1)r
      const r = 1 / (k + 1);
      const curve = all(20000).map((i) => { const a = (2 * Math.PI * i) / 20000 - Math.PI / (k - 1); return [k * r * Math.cos(a) + r * Math.cos(k * a), k * r * Math.sin(a) + r * Math.sin(k * a)]; });
      const line = (x: number) => { const a = (2 * Math.PI * x) / n, b = (2 * Math.PI * below({ n, k, c: 0 }, x)) / n; return [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]; };
      let worst = 0;
      for (let x = 1; x < n - 1; x += 7) {
        const [ax, ay, bx, by] = line(x), [cx, cy, dx, dy] = line(x + 1);
        const det = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
        if (Math.hypot(bx - ax, by - ay) < 0.2) continue;
        const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / det;
        const px = ax + t * (bx - ax), py = ay + t * (by - ay);
        worst = Math.max(worst, Math.min(...curve.map(([u, v]) => Math.hypot(u - px, v - py))));
      }
      expect(worst).toBeLessThan(0.005);
      // Its points are where it comes closest to the middle
      const far = curve.map(([u, v]) => Math.hypot(u, v));
      expect(far.filter((d, i) => d < far[(i + 19999) % 20000] && d <= far[(i + 1) % 20000])).toHaveLength(k - 1);
    }
  });
  it('goes the short way round', () => {
    expect(shortWay(0.1, 2 * Math.PI - 0.1)).toBeCloseTo(-0.2);
    expect(shortWay(6, 6.5)).toBeCloseTo(0.5);
  });
});
