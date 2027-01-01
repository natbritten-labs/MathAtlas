import { describe, expect, it } from 'vitest';
import { flightPath } from '@/components/SchanuelsConjecture/Room/flight';
import { equationText, gapText, placeText } from '@/components/SchanuelsConjecture/Room/words';
import { Reals } from '@/lib/schanuel/ball';
import { polynomials, rootsOf } from '@/lib/schanuel/sky';
import { AS_OF_TEXT, CLAIMS } from '@/lib/schanuel/status';
import { equationOf, equations, gather, irreducible, misses, SMALL, starsAround, travel, WIDE } from '@/lib/schanuel/two-skies';

const multiply = (a: number[], b: number[]) => {
  const out = Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((u, i) => b.forEach((v, j) => { out[i + j] += u * v; }));
  return out;
};
const wide = gather(WIDE);
const small = gather(SMALL);

describe('the first sky', () => {
  it('lists the same equations as the older sky', () => {
    for (const [degree, size] of [[1, 4], [2, 3], [3, 2], [4, 1]]) {
      const mine = [...equations(Array(degree + 1).fill(size))].map((c) => c.join()).sort();
      expect(mine).toEqual([...polynomials(degree, size)].map((c) => c.join()).sort());
    }
  });
  it('knows which equations fall apart, as found by multiplying out all smaller ones', () => {
    for (const [degree, size] of [[2, 4], [3, 2], [4, 2], [5, 1], [6, 1]]) {
      // Large enough for every factor: if one were missed, the test for the equations left over would fail
      const reach = degree < 4 ? 8 : 4;
      const made = new Set<string>();
      for (let d = 1; 2 * d <= degree; d++) {
        const [a, b] = [[...equations(Array(d + 1).fill(reach))], [...equations(Array(degree - d + 1).fill(d === 1 && degree > 4 ? 3 : reach))]];
        // Ends must multiply to small ends, so most pairs can be skipped
        for (const g of a) for (const h of b) {
          if (Math.abs(g[0] * h[0]) > size || g[d] * h[degree - d] > size) continue;
          const c = multiply(g, h);
          if (c.every((v) => Math.abs(v) <= size)) made.add(c.join());
        }
        if (degree > 5) break;
      }
      for (const c of equations(Array(degree + 1).fill(size))) {
        const alone = irreducible(c, degree, rootsOf(c)!);
        if (made.has(c.join())) expect(alone, c.join()).toBe(false);
        // Up to degree 5 the list of products is complete
        else if (degree <= 5) expect(alone, c.join()).toBe(true);
      }
    }
  }, 30_000);
  it('has every star solve its own equation, once', () => {
    for (const sky of [small, wide]) {
      const places = new Set<string>();
      let worst = 0;
      for (let i = 0; i < sky.count; i++) {
        const c = equationOf(sky, i);
        const [x, y] = [sky.from[2 * i], sky.from[2 * i + 1]];
        let [re, im, size] = [0, 0, 0];
        for (let k = c.length - 1; k >= 0; k--) {
          [re, im] = [re * x - im * y + c[k], re * y + im * x];
          size = size * Math.hypot(x, y) + Math.abs(c[k]);
        }
        worst = Math.max(worst, Math.hypot(re, im) / (size || 1));
        places.add(`${x.toFixed(9)},${y.toFixed(9)}`);
      }
      expect(worst).toBeLessThan(1e-13);
      expect(places.size).toBe(sky.count);
      expect(equationOf(sky, 0)).toEqual([0, 1]);
    }
  });
  it('counts the fractions as a count by hand does', () => {
    const sky = gather([[6, 6]]);
    const fractions = new Set<number>();
    for (let p = -6; p <= 6; p++) for (let q = 1; q <= 6; q++) fractions.add(p / q);
    expect(sky.count).toBe(fractions.size);
  });
});

describe('the winding', () => {
  it('starts at z, ends at e^z and never stands still or folds', () => {
    for (const [x, y] of [[0, 0], [1, 0], [-2.3, 1.7], [0.4, -9], [2, 11], [0, Math.PI]]) {
      expect(travel(x, y, 0)).toEqual([x, y]);
      const end = travel(x, y, 1);
      expect(Math.hypot(end[0] - Math.exp(x) * Math.cos(y), end[1] - Math.exp(x) * Math.sin(y))).toBeLessThan(1e-12);
      const [near, before] = [travel(x, y, 1e-7), travel(x, y, 1 - 1e-9)];
      expect(Math.hypot(near[0] - x, near[1] - y)).toBeLessThan(1e-4);
      expect(Math.hypot(before[0] - end[0], before[1] - end[1])).toBeLessThan(1e-5);
      for (let t = 0.05; t < 1; t += 0.05) {
        // By Cauchy and Riemann the sheet turns and grows by e^(tz), which is never 0
        const h = 1e-5;
        const [a, b] = [travel(x + h, y, t), travel(x - h, y, t)];
        const [u, v] = [(a[0] - b[0]) / (2 * h), (a[1] - b[1]) / (2 * h)];
        expect(u).toBeCloseTo(Math.exp(t * x) * Math.cos(t * y), 5);
        expect(v).toBeCloseTo(Math.exp(t * x) * Math.sin(t * y), 5);
      }
    }
  });
  it('carries iπ to −1, and has no star there', () => {
    const [x, y] = travel(0, Math.PI, 1);
    expect(Math.hypot(x + 1, y)).toBeLessThan(1e-15);
    for (const sky of [small, wide]) {
      let least = Infinity;
      for (let i = 0; i < sky.count; i++) least = Math.min(least, Math.hypot(sky.from[2 * i], sky.from[2 * i + 1] - Math.PI));
      expect(least).toBeGreaterThan(1e-5);
    }
  });
});

describe('meetings and misses', () => {
  it('finds the same pairs as looking at all of them', () => {
    const sky = gather([[8, 8], [5, 5, 5], [2, 2, 2, 2]]);
    const quick = misses(sky, 0.02);
    const slow: typeof quick = [];
    for (let i = 0; i < sky.count; i++) {
      let [near, gap] = [-1, 0.02];
      for (let k = 0; k < sky.count; k++) {
        const d = Math.hypot(sky.from[2 * k] - sky.to[2 * i], sky.from[2 * k + 1] - sky.to[2 * i + 1]);
        if (d < gap) [near, gap] = [k, d];
      }
      if (near >= 0) slow.push({ z: i, near, gap });
    }
    expect(quick.length).toBe(slow.length);
    quick.forEach((m, k) => { expect(m.z).toBe(slow[k].z); expect(m.gap).toBeCloseTo(slow[k].gap, 12); });
  });
  it('lets only 0 land, and keeps every other pair apart by far more than rounding', () => {
    for (const sky of [small, wide]) {
      const met = misses(sky, 0.01).filter((m) => m.gap <= 1e-10 * Math.hypot(sky.to[2 * m.z], sky.to[2 * m.z + 1]));
      expect(met).toHaveLength(1);
      expect([equationOf(sky, met[0].z), equationOf(sky, met[0].near)]).toEqual([[0, 1], [-1, 1]]);
      expect(met[0].gap).toBe(0);
    }
  });
});

describe('the dives', () => {
  it('finds stars on all sides of e and π far down, and none in the middle', () => {
    for (const number of [(R: Reals) => R.pi(), (R: Reals) => R.exp(R.int(1))]) {
      for (const depth of [2.2, 6, 12.6]) {
        const stars = starsAround(number, depth, 60);
        expect(stars.length).toBeGreaterThan(20);
        expect(stars.some((s) => s.y > 0.1)).toBe(true);
        expect(stars.some((s) => s.y === 0)).toBe(true);
        const R = Reals.forDigits(90);
        const wide = 10 ** -depth;
        for (const { poly, x, y } of stars) {
          expect(Math.hypot(x, y)).toBeGreaterThan(1e-6);
          // One step of Newton's method in exact arithmetic stays where it is
          const z = { re: R.add(number(R), R.double(x * wide)), im: R.double(y * wide) };
          let [f, d] = [R.complex(R.int(0)), R.complex(R.int(0))];
          for (let k = poly.length - 1; k >= 0; k--) {
            d = R.cadd(R.cmul(d, z), f);
            f = R.cadd(R.cmul(f, z), R.complex(R.int(poly[k])));
          }
          const step = R.cdiv(f, d);
          expect(Math.hypot(R.toNumber(step.re), R.toNumber(step.im)) / wide).toBeLessThan(0.05);
        }
      }
    }
  });
});

describe('the flight of the eye', () => {
  it('starts and ends where it should, also from and to very small views', () => {
    for (const [a, b] of [[[0, 0, 2], [0.8, 0.6, 1e-4]], [[0.8, 0.6, 1e-4], [0.6, 0.7, 4e-5]], [[1, 2, 0.5], [1, 2, 1e-12]]] as [number, number, number][][]) {
      const way = flightPath(a, b, 1.1);
      way(0).forEach((v, k) => expect(Math.abs(v - a[k])).toBeLessThan(1e-3 * a[2]));
      way(1).forEach((v, k) => expect(Math.abs(v - b[k])).toBeLessThan(1e-3 * b[2]));
    }
  });
});

describe('the words', () => {
  it('writes equations and places', () => {
    expect(equationText([-2, 0, 1])).toBe('x² = 2');
    expect(equationText([1, 0, 1])).toBe('x² + 1 = 0');
    expect(equationText([-1, 3, -1, 4])).toBe('4x³ − x² + 3x − 1 = 0');
    expect(equationText([0, 1])).toBe('x = 0');
    expect(placeText(0.8, -0.6)).toBe('0.8 − 0.6i');
    expect(placeText(0, 1)).toBe('i');
    expect(placeText(-1, 1e-12)).toBe('−1');
    expect(gapText(0.0000194)).toBe('0.000019');
    expect(gapText(0.25)).toBe('0.25');
  });
  it('still fits the state of the conjecture', () => {
    // The opening calls it a Lean proof of December 2026, re-checked and not refereed. Rewrite those words if this fails.
    expect(CLAIMS.find((c) => c.id === 'schanuel')).toMatchObject({ standing: 'lean', year: 2026 });
    expect(AS_OF_TEXT).toBe('December 25, 2026');
  });
});
