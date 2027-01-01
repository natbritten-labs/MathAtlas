import { describe, expect, it } from 'vitest';
import { dragonIndex, dragonPoint, dragonPower, inTwindragon, write } from '@/lib/number-systems/bases';
import { copyColour, extent, leafAt, leafPlace, placeWorth, rowOf, RULES, type SheetBase, surveySheet } from '@/lib/number-systems/leaf';

const key = (x: number, y: number) => `${x},${y}`;
/** Complex multiplication written out on its own, to check against */
const times = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]) => [a * c - b * d, a * d + b * c] as const;
const plain = (v: number) => v + 0;

describe('leaves on the sheet', () => {
  it('agrees with the lesson about base i − 1', () => {
    for (let n = 0; n < 5000; n++) {
      expect(leafPlace('dragon', n)).toEqual(dragonPoint(n).map(plain));
      expect([...rowOf('dragon', n)].reverse().join('')).toBe(n.toString(2));
    }
    for (let k = 0; k < 20; k++) expect(placeWorth('dragon', k)).toEqual(dragonPower(k).map(plain));
    for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) expect(leafAt('dragon', x, y)).toBe(dragonIndex([x, y]));
  });

  it('agrees with the lesson about base 2 and base −2', () => {
    for (let n = 0; n < 200; n++) {
      expect(leafAt('two', n, 0).toString(2)).toBe(write('two', n).digits.join(''));
      for (const m of [n, -n]) expect(leafAt('minustwo', m, 0).toString(2)).toBe(write('minustwo', m).digits.join(''));
    }
    expect(leafAt('two', -1, 0)).toBe(-1);
    expect(leafAt('minustwo', 3, 1)).toBe(-1);
  });

  it('turns each place by three eighths of a circle and stretches it by √2', () => {
    for (let k = 0; k < 20; k++) {
      const [a, b] = [placeWorth('dragon', k), placeWorth('dragon', k + 1)];
      expect(Math.hypot(...b) / Math.hypot(...a)).toBeCloseTo(Math.SQRT2, 12);
      const turn = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
      expect(turn).toBeCloseTo((3 * Math.PI) / 4, 12);
    }
  });

  it('never lays two leaves on one place, and each further digit copies the shape so far', () => {
    const most: Record<SheetBase, number> = { two: 12, minustwo: 12, dragon: 16, five: 6 };
    for (const base of Object.keys(most) as SheetBase[]) {
      const { b, digits } = RULES[base];
      let power: readonly [number, number] = [1, 0];
      let shape = [[0, 0]];
      for (let k = 1; k <= most[base]; k++) {
        const larger = Array.from({ length: digits }, (_, d) => shape.map(([x, y]) => [x + d * power[0], y + d * power[1]])).flat();
        shape = larger;
        power = times(power, b);
        expect(shape.length).toBe(digits ** k);
        expect(new Set(shape.map(([x, y]) => key(x, y))).size).toBe(digits ** k);
      }
      shape.forEach(([x, y], n) => { if (n % 7 === 0) expect(leafPlace(base, n)).toEqual([plain(x), plain(y)]); });
      const [left, right, low, high] = extent(base, most[base]);
      const [xs, ys] = [shape.map((p) => p[0]), shape.map((p) => p[1])];
      const limit = (all: number[], pick: (a: number, b: number) => number) => all.reduce((a, b) => pick(a, b)) + 0;
      expect([left, right, low, high].map(plain)).toEqual([limit(xs, Math.min), limit(xs, Math.max), limit(ys, Math.min), limit(ys, Math.max)]);
    }
  });

  it('gives every whole-number place in a circle a number, and reading it leads back', () => {
    for (const base of ['dragon', 'five'] as const) {
      for (let x = -90; x <= 90; x++) for (let y = -90; y <= 90; y++) {
        if (x * x + y * y > 8100) continue;
        const n = leafAt(base, x, y);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(leafPlace(base, n)).toEqual([x, y]);
      }
    }
  });

  it('has no hole in the dragon', () => {
    for (const k of [13, 14, 15]) {
      const [x0, x1, y0, y1] = extent('dragon', k);
      const [w, h] = [x1 - x0 + 3, y1 - y0 + 3];
      const full = surveySheet('dragon', x0 - 1, y0 - 1, w, h).map((n) => (n < 2 ** k ? 1 : 0));
      const todo = [0];
      full[0] = 2;
      while (todo.length) {
        const at = todo.pop()!;
        for (const [to, same] of [[at - 1, at % w > 0], [at + 1, at % w < w - 1], [at - w, true], [at + w, true]] as const) {
          if (same && to >= 0 && to < w * h && full[to] === 0) { full[to] = 2; todo.push(to); }
        }
      }
      expect(full.filter((v) => v === 1).length).toBe(2 ** k);
      expect(full.includes(0)).toBe(false);
    }
  });

  it('fits further dragons round the first, each window place covered exactly once, and colours neighbours apart', () => {
    for (const [base, k] of [['dragon', 8], ['dragon', 9], ['five', 3]] as const) {
      const size = RULES[base].digits ** k;
      const step = placeWorth(base, k);
      const first = Array.from({ length: size }, (_, n) => leafPlace(base, n));
      const laid = new Map<string, number[]>();
      // Every whole-number multiple of bᵏ, and not only those that the digits reach
      for (let u = -9; u <= 9; u++) for (let v = -9; v <= 9; v++) {
        const [dx, dy] = times([u, v], step);
        for (const [x, y] of first) {
          const at = key(x + dx, y + dy);
          const colour = copyColour(base, leafAt(base, u, v));
          laid.set(at, [...(laid.get(at) ?? []), colour]);
        }
      }
      for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) {
        expect(laid.get(key(x, y))).toHaveLength(1);
        const here = Math.floor(leafAt(base, x, y) / size);
        expect(laid.get(key(x, y))![0]).toBe(copyColour(base, here));
        for (const [p, q] of [[x + 1, y], [x, y + 1]]) {
          const there = Math.floor(leafAt(base, p, q) / size);
          if (there !== here) expect(copyColour(base, here)).not.toBe(copyColour(base, there));
        }
      }
    }
  });

  it('writes 1101 at the place 3, the example of the opening', () => {
    expect(leafPlace('dragon', 0b1101)).toEqual([3, 0]);
    expect(inTwindragon([3, 0]).digits).toEqual([1, 1, 0, 1]);
  });
});
