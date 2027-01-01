import { describe, expect, it } from 'vitest';
import { crestAt, placeOf, powerOf, ROUGH, roughHeight, roughLens, SMOOTH, smoothHeight, smoothLens, smoothSlope, STEEPNESS, type Rough, type View } from '@/lib/real-analysis/dunes';
import { BITS, roughStrip, roughValue, spotNumber, spotOf, type Spot } from '@/lib/real-analysis/microscope';

/** The cosine worked out from nothing but whole numbers: its series, with π from Machin’s formula, to 1000 binary places */
const P = BigInt(1000);
const ONE = BigInt(1) << P;
const B = (n: number) => BigInt(n);
const arctanOfOneOver = (n: number) => {
  let [sum, term] = [B(0), ONE / B(n)];
  for (let k = 1; term !== B(0); k += 2) { sum += (k % 4 === 1 ? term : -term) / B(k); term /= B(n * n); }
  return sum;
};
const PI = B(4) * (B(4) * arctanOfOneOver(5) - arctanOfOneOver(239));
/** cos(πx), for x in units of 2^−BITS */
function cosPi(x: Spot): bigint {
  const period = B(2) << B(BITS);
  let r = ((x % period) + period) % period;
  if (r > period / B(2)) r -= period;
  const t = (PI * r) >> B(BITS);
  const square = (t * t) >> P;
  let [sum, term] = [ONE, ONE];
  for (let k = 1; term !== B(0) && k < 400; k++) { term = -((term * square) >> P) / B((2 * k - 1) * 2 * k); sum += term; if (term === B(-1)) break; }
  return sum;
}
/** An exact binary fraction as a double, whatever its size */
const double = (n: bigint) => { const s = n.toString(2).replace('-', '').length - 60; return s > 0 ? Number(n >> B(s)) * 2 ** (s - Number(P)) : Number(n) * 2 ** -Number(P); };
/** f(c + h) − f(c), summed term by term in whole numbers, with a = 1/2 and b = 3 */
function trueChange(c: Spot, h: Spot, terms: number): number {
  let [sum, x, y] = [B(0), c + h, c];
  for (let k = 0; k < terms; k++) { sum += (cosPi(x) - cosPi(y)) >> B(k); x *= B(3); y *= B(3); }
  return double(sum) * STEEPNESS;
}

const PLACE = placeOf('102020202210201021200002221001');
const ALPHA = powerOf(ROUGH);
const view = (centre: Spot, along: number, rough: Rough = ROUGH, pixels = 190): View => ({ centre, along, up: along ** powerOf(rough), pixels });

describe('the rough crest', () => {
  it('is drawn within a pixel of sums in high precision, at every depth of the flight and far below it', () => {
    for (const n of [0, 2, 5, 9, 13, 14, 40, 63]) {
      const v = view(PLACE, 3 ** n);
      const lens = roughLens(ROUGH, v);
      for (const u of [-3.1, -1.2, -0.37, 0.004, 0.21, 0.85, 2.4]) {
        const h = spotOf(u / v.along);
        const exact = trueChange(PLACE, h, n + 60) * v.up;
        expect(Math.abs(crestAt(lens, spotNumber(h) * v.along) - exact) * v.pixels, `3^${n}, ${u}`).toBeLessThan(1);
      }
    }
  });
  it('leaves out less than a pixel in all, for every height that the slider offers', () => {
    for (const b of [3, 5]) for (let a = 0.2; a <= 0.621; a += 0.03) for (const n of [0, 0.4, 3.7, 20]) {
      const rough = { ...ROUGH, a, b };
      const v = view(PLACE, 3 ** n, rough, 210);
      const drawn = new Map(roughLens(rough, v).waves.map((w) => [w.index, w.size]));
      const first = Math.min(...drawn.keys());
      let missing = 0;
      for (let k = first; k < 260; k++) missing += STEEPNESS * a ** k * v.up - (drawn.get(k) ?? 0);
      // A wave swings by twice its height, so the change between two places can miss twice as much
      expect(missing * v.pixels, `a = ${a.toFixed(2)}, 3^${n}`).toBeLessThan(1);
    }
  });
  it('obeys f(x) = cos(πx) + a·f(bx) exactly, which is why each depth is like the next', () => {
    for (const shape of ['cosine', 'tent'] as const) {
      const rough = { ...ROUGH, shape };
      // Magnifying 3 times along and 2 times up shows the same curve about 3c, and the one slow wave besides
      const near = roughLens(rough, { centre: PLACE, along: 3, up: 2, pixels: 1e5 });
      const far = roughLens(rough, { centre: PLACE * B(3), along: 1, up: 1, pixels: 1e5 });
      const slow = roughLens({ ...rough, waves: 1 }, { centre: PLACE, along: 3, up: 2, pixels: 1e5 });
      for (const u of [-1.9, -0.3, 0.07, 0.6, 1.4]) expect(crestAt(near, u)).toBeCloseTo(crestAt(slow, u) + crestAt(far, u), 4);
    }
  });
  it('agrees with the microscope of the lesson, for waves and zigzags', () => {
    for (const depth of [0.4, 1e-4, 1e-12]) {
      const strip = roughStrip({ a: 0.5, b: 3, wave: 'cosine' }, PLACE, depth, 9);
      const lens = roughLens(ROUGH, view(PLACE, 1 / depth));
      strip.t.forEach((t, i) => expect(Math.abs(crestAt(lens, t) - STEEPNESS * strip.y[i] * depth ** -ALPHA)).toBeLessThan(1 / 190));
    }
    const zig: Rough = { ...ROUGH, shape: 'tent' };
    for (const x of [-0.83, -0.2, 0.31, 0.77]) {
      // A zigzag here is the lesson’s tent turned over and stretched
      const tent = (at: number) => roughValue({ a: 0.5, b: 3, wave: 'tent' }, at / 2);
      expect(roughHeight(zig, x)).toBeCloseTo(STEEPNESS * (2 - 4 * tent(x)), 6);
      const c = spotOf(x);
      const d = 2 ** -7;
      expect(Math.abs(crestAt(roughLens(zig, { centre: c, along: 1, up: 1, pixels: 1e6 }), d) - (roughHeight(zig, x + d) - roughHeight(zig, x)))).toBeLessThan(1e-5);
    }
  });
  it('has chords at the place of the dive that never settle', () => {
    const slopes = Array.from({ length: 14 }, (_, i) => {
      const along = 3 ** (i + 1);
      const h = spotOf(0.85 / along);
      const exact = trueChange(PLACE, h, 90) / spotNumber(h);
      const v = view(PLACE, along);
      const u = spotNumber(h) * along;
      expect(Math.abs((crestAt(roughLens(ROUGH, v), u) / u) * (along / v.up) - exact) / Math.max(1, Math.abs(exact))).toBeLessThan(0.05);
      return exact;
    });
    const turns = slopes.filter((s, i) => i > 0 && s * slopes[i - 1] < 0).length;
    expect(turns).toBeGreaterThanOrEqual(6);
    expect(Math.max(...slopes.slice(-4))).toBeGreaterThan(25);
    expect(Math.min(...slopes.slice(-4))).toBeLessThan(-25);
    expect(Math.max(...slopes.slice(0, 4).map(Math.abs))).toBeLessThan(10);
  });
  it('stands on its feet, and with one wave is a plain hill', () => {
    for (let x = -1; x <= 1; x += 0.01) expect(roughHeight(ROUGH, x)).toBeGreaterThanOrEqual(roughHeight(ROUGH, 1) - 1e-9);
    expect(roughHeight(ROUGH, 0)).toBeCloseTo(2 * STEEPNESS, 9);
    expect(roughHeight({ ...ROUGH, waves: 1 }, 0.25)).toBeCloseTo(STEEPNESS * Math.SQRT1_2, 12);
  });
});

describe('the smooth crest', () => {
  const c = spotOf(-0.42);
  it('has the slope that the ruler shows', () => {
    const d = 1e-5;
    expect(smoothSlope(-0.42)).toBeCloseTo((smoothHeight(-0.42 + d) - smoothHeight(-0.42 - d)) / (2 * d), 8);
    const last = crestAt(smoothLens({ centre: c, along: 3 ** 30, up: 3 ** 30, pixels: 190 }), 0.85) / 0.85;
    expect(last).toBeCloseTo(smoothSlope(-0.42), 9);
  });
  it('leaves its tangent like the square of the distance, so that on the screen it is straight', () => {
    const slope = smoothSlope(-0.42);
    const curve = -STEEPNESS * Math.PI ** 2 * SMOOTH.reduce((sum, [size, speed, start]) => sum + size * speed * speed * Math.cos(Math.PI * (speed * -0.42 + start)), 0);
    for (const along of [100, 300, 1000]) {
      const lens = smoothLens({ centre: c, along, up: along, pixels: 190 });
      // The mean of both sides, in which the next term of the series cancels
      const gap = Math.abs(crestAt(lens, 2) + crestAt(lens, -2)) / 2;
      expect((gap * along) / Math.abs(2 * curve)).toBeCloseTo(1, 2);
      expect(Math.abs(crestAt(lens, 2) - 2 * slope) * along).toBeLessThan(2.5 * Math.abs(curve));
    }
    const lens = smoothLens({ centre: c, along: 1000, up: 1000, pixels: 190 });
    for (const u of [-3, -1, 1, 3]) expect(Math.abs(crestAt(lens, u) - slope * u) * 190).toBeLessThan(5);
  });
  it('agrees with plain arithmetic where that is good enough', () => {
    const lens = smoothLens({ centre: c, along: 2, up: 2, pixels: 190 });
    for (const u of [-1, 0.3, 1.7]) expect(crestAt(lens, u)).toBeCloseTo(2 * (smoothHeight(-0.42 + u / 2) - smoothHeight(-0.42)), 12);
  });
});
