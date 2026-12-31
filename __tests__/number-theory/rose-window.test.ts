import { describe, expect, it } from 'vitest';
import { mulG, normG, type G } from '@/lib/number-theory/gaussian';
import { groupsOf, isUnit, opening, panes, primeBelow, REACH, splitG, toStone, TRACERY } from '@/lib/number-theory/rose-window';

const all = panes();
const at = new Map(all.map((p) => [`${p.a},${p.b}`, p]));

/** Prime by definition: nothing but units and turns of itself divides it. No theorem is used. */
function primeByTrial(a: number, b: number): boolean {
  const n = a * a + b * b;
  if (n < 2) return false;
  const top = Math.floor(Math.sqrt(n));
  for (let c = 0; c <= top; c++) for (let d = 0; d <= top; d++) {
    const m = c * c + d * d;
    if (m < 2 || m >= n || n % m) continue;
    if ((a * c + b * d) % m === 0 && (b * c - a * d) % m === 0) return false;
  }
  return true;
}
const ordinary = (n: number) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };

describe('the panes of the window', () => {
  it('one for every whole point of the disc', () => {
    let points = 0;
    for (let a = -40; a <= 40; a++) for (let b = -40; b <= 40; b++) if (a * a + b * b <= REACH * REACH) points++;
    expect(all.length).toBe(points);
    expect(all.length).toBe(3209); // OEIS A000328, N(32)
    expect(at.size).toBe(points);
  });

  it('lights exactly the numbers that no smaller number divides', () => {
    for (const p of all) expect(p.kind !== 'dark', `${p.a},${p.b}`).toBe(primeByTrial(p.a, p.b));
  });

  it('has as many primes as the ordinary primes predict', () => {
    // 4 above 2, 8 above each prime that leaves 1 on division by 4, 4 above each that leaves 3
    let expected = 4;
    for (let p = 3; p <= REACH * REACH; p++) if (ordinary(p)) {
      if (p % 4 === 1) expected += 8;
      else if (p <= REACH) expected += 4;
    }
    expect(all.filter((p) => p.kind !== 'dark').length).toBe(expected);
    // Within 10 of the centre there are 100 (OEIS A091100)
    expect(all.filter((p) => p.kind !== 'dark' && p.a ** 2 + p.b ** 2 <= 100).length).toBe(100);
  });

  it('colours a prime by the whole prime below it', () => {
    for (const p of all) {
      if (p.kind === 'dark') continue;
      const below = primeBelow([p.a, p.b]);
      expect(ordinary(below)).toBe(true);
      expect(p.kind).toBe(below === 2 ? 'ramified' : below % 4 === 3 ? 'inert' : below % 8 === 1 ? 'split1' : 'split5');
    }
  });

  it('is symmetric eight ways', () => {
    for (const { a, b, x, y, kind } of all) {
      const turned = at.get(`${-b || 0},${a}`)!;
      const flipped = at.get(`${b},${a}`)!;
      expect(turned.kind).toBe(kind);
      expect(flipped.kind).toBe(kind);
      expect(Math.hypot(turned.x + y, turned.y - x)).toBeLessThan(1e-9);
      expect(Math.hypot(flipped.x - y, flipped.y - x)).toBeLessThan(1e-9);
    }
  });

  it('gives every number room in its own place, clear of the stone', () => {
    for (const p of all) {
      expect(Math.hypot(p.x - p.a, p.y - p.b), `${p.a},${p.b}`).toBeLessThan(1);
      expect(toStone(p.x, p.y), `stone ${p.a},${p.b}`).toBeGreaterThan(TRACERY.bar + 0.05);
      let near = 9;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const q = at.get(`${p.a + i},${p.b + j}`);
        if (q && q !== p) near = Math.min(near, Math.hypot(p.x - q.x, p.y - q.y));
      }
      expect(near, `${p.a},${p.b}`).toBeGreaterThan(0.44);
    }
  });
});

describe('the tracery', () => {
  it('has different openings on the two sides of every bar', () => {
    let crossed = 0;
    for (let i = 0; i < 40000; i++) {
      const [r, t] = [32 * Math.sqrt((i + 0.5) / 40000), i * 2.399963];
      const [x, y] = [r * Math.cos(t), r * Math.sin(t)];
      if (toStone(x, y) < 0.02) continue;
      const [u, v] = [x + 0.03 * Math.cos(i), y + 0.03 * Math.sin(i)];
      // A short step that changes the kind of opening must have crossed stone
      if (opening(x, y) !== opening(u, v)) { crossed++; expect(toStone(x, y)).toBeLessThan(0.031); }
    }
    expect(crossed).toBeGreaterThan(20);
  });

  it('puts another opening behind every bar', () => {
    let tried = 0;
    for (let i = 0; i < 60000; i++) {
      const [r, t] = [31.9 * Math.sqrt((i + 0.5) / 60000), i * 2.399963];
      const [x, y] = [r * Math.cos(t), r * Math.sin(t)];
      const d = toStone(x, y);
      if (d > 0.1) continue;
      const e = 1e-4;
      const [gx, gy] = [(toStone(x + e, y) - toStone(x - e, y)) / (2 * e), (toStone(x, y + e) - toStone(x, y - e)) / (2 * e)];
      const [u, v] = [x - gx * (d + 0.1), y - gy * (d + 0.1)];
      // Leave out the places where two bars touch
      if (Math.abs(Math.hypot(gx, gy) - 1) > 0.01 || Math.abs(toStone(u, v) - 0.1) > 0.01) continue;
      tried++;
      expect(opening(u, v), `${x},${y}`).not.toBe(opening(x, y));
    }
    expect(tried).toBeGreaterThan(1000);
  });
});

describe('taking a number apart', () => {
  it('gives primes whose product is exactly the number', () => {
    for (const { a, b } of all) {
      const z: G = [a, b];
      if (!normG(z) || isUnit(z)) continue;
      const parts = splitG(z);
      expect(parts.reduce<G>((v, p) => mulG(v, p), [1, 0]).map((v) => v + 0), `${a},${b}`).toEqual([a + 0, b + 0]);
      for (const p of parts) expect(primeByTrial(...p), `${a},${b}`).toBe(true);
      expect(parts.length === 1).toBe(at.get(`${a},${b}`)!.kind !== 'dark');
    }
  });

  it('writes 5 and 2 as the lessons do', () => {
    expect(splitG([5, 0])).toEqual([[2, 1], [2, -1]]);
    expect(splitG([2, 0])).toEqual([[1, 1], [1, -1]]);
    expect(splitG([10, 0])).toEqual([[1, 1], [1, -1], [2, 1], [2, -1]]);
    expect(splitG([3, 0])).toEqual([[3, 0]]);
  });
});

describe('the shafts of light', () => {
  it('come from separate places crowded with primes of their colour', () => {
    const taken: G[] = [];
    for (const [kind, count] of [['split5', 5], ['split1', 6], ['inert', 3]] as const) {
      const lit = all.filter((p) => p.kind === kind);
      const near = (x: number, y: number) => lit.filter((p) => Math.hypot(p.x - x, p.y - y) < 1.8).length;
      const usual = lit.reduce((sum, p) => sum + near(p.x, p.y), 0) / lit.length;
      const found = groupsOf(all, kind, count, 6.5, taken);
      expect(found.length).toBe(count);
      for (const [x, y] of found) {
        expect(near(x, y)).toBeGreaterThanOrEqual(Math.floor(usual));
        for (const t of taken) expect(Math.hypot(t[0] - x, t[1] - y)).toBeGreaterThanOrEqual(6.5);
        taken.push([x, y]);
      }
    }
  });
});
