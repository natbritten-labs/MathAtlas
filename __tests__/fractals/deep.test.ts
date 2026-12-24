import { describe, expect, it } from 'vitest';
import { fixedPoint, formatFixed, fromFixed, parseFixed, toFixed, type FixedPoint } from '@/lib/fractals/fixed';
import { escapeDirect, escapeDouble, followPixel, inBigBulbs, referenceOrbit, type Family } from '@/lib/fractals/escape';
import { findCentre, findMisiurewicz, sizeOf } from '@/lib/fractals/places';
import { makeRandom } from '@/lib/quantum-mechanics/random';

const M: Family = { kind: 'mandelbrot' };
const out = new Float64Array(2);

/** Compare perturbation with direct 400-bit iteration on scattered pixels of a view. */
function compare(family: Family, centre: FixedPoint, half: number, steps: number, count: number) {
  const orbit = referenceOrbit(family, centre, steps);
  const rand = makeRandom(7);
  let agree = 0;
  let escaped = 0;
  let worst = 0;
  for (let k = 0; k < count; k++) {
    const [x, y] = [(2 * rand() - 1) * half, (2 * rand() - 1) * half];
    followPixel(orbit, family.kind === 'julia', x, y, steps, half / 200, out);
    const exact = escapeDirect(family, { re: centre.re + toFixed(x), im: centre.im + toFixed(y) }, steps);
    if (exact >= 0) escaped++;
    if ((exact < 0) === (out[0] < 0) && Math.abs(exact - out[0]) < 0.02) agree++;
    else worst = Math.max(worst, Math.abs(exact - out[0]));
  }
  return { agree: agree / count, escaped: escaped / count, worst };
}

describe('fixed-point numbers', () => {
  it('carries doubles over exactly, from the very small to the large', () => {
    for (const x of [0.1, -0.7436438870371587, 1e-30, -3.7e-90, 1234.5, 2 ** -300, 0]) expect(fromFixed(toFixed(x))).toBe(x);
    expect(toFixed(NaN)).toBe(BigInt(0));
  });
  it('reads and writes decimals', () => {
    const s = '−0.' + '1234567890'.repeat(9);
    expect(formatFixed(parseFixed(s)!, 90)).toBe(s);
    expect(formatFixed(parseFixed('1.5e-3')!, 5)).toBe('0.00150');
    for (const bad of ['', '.', 'abc', '1.2.3', '99999999', '1e999', '--1', 'NaN']) expect(parseFixed(bad), bad).toBeNull();
    expect(formatFixed(toFixed(-1e-9), 3)).toBe('0.000');
  });
});

describe('places solved to 400 bits', () => {
  it('finds the centre of the period-3 component on the real axis, a root of c³ + 2c² + c + 1', () => {
    const c = findCentre(fixedPoint(-1.75, 0), 3)!;
    const x = fromFixed(c.re);
    expect(x ** 3 + 2 * x ** 2 + x + 1).toBeCloseTo(0, 12);
    expect(formatFixed(c.re, 30)).toMatch(/^−1\.75487766624669276004950889635/);
  });
  it('finds c = i and c = −2 as Misiurewicz points', () => {
    const i = findMisiurewicz(fixedPoint(0.05, 0.97), 2, 2)!;
    expect(sizeOf({ re: i.re, im: i.im - toFixed(1) })).toBeLessThan(1e-100);
    const two = findMisiurewicz(fixedPoint(-1.95, 0), 2, 1)!;
    expect(sizeOf({ re: two.re + toFixed(2), im: two.im })).toBeLessThan(1e-100);
  });
});

describe('perturbation against direct high-precision iteration', () => {
  it('agrees on the whole set and at ordinary depth', () => {
    // A pixel almost on the boundary can take thousands of steps, and rounding then shifts its count a little.
    expect(compare(M, fixedPoint(-0.5, 0), 1.5, 300, 400).agree).toBe(1);
    expect(compare(M, fixedPoint(-0.7436438870371587, 0.1318259043091895), 0.0035, 1500, 200).agree).toBeGreaterThan(0.97);
  });
  it.each([1e-15, 1e-30, 1e-60, 1e-100])('agrees near a Misiurewicz point at half-width %s', (half) => {
    const c = findMisiurewicz(fixedPoint(-0.77568377, 0.13646737), 24, 2) ?? findMisiurewicz(fixedPoint(-0.1, 0.9562), 4, 1)!;
    const r = compare(M, c, half, 7000, 40);
    expect(r.escaped).toBeGreaterThan(0.9);
    expect(r.agree).toBe(1);
  });
  it('agrees for Julia sets, connected and not, with the critical point in view', () => {
    for (const c of [fixedPoint(-0.123, 0.745), fixedPoint(-0.8, 0.156), fixedPoint(0.3, 0.6)]) {
      expect(compare({ kind: 'julia', c }, fixedPoint(0, 0), 1.6, 400, 250).agree).toBeGreaterThan(0.99);
      expect(compare({ kind: 'julia', c }, fixedPoint(0, 0), 1e-3, 800, 60).agree).toBeGreaterThan(0.98);
    }
  });
  it('agrees deep inside a Julia set, near its repelling fixed point', () => {
    // z = z² + c with c = i has fixed points (1 ± √(1 − 4i))/2.
    const beta = fixedPoint(1.3002425902201205, -0.6248105338438266);
    expect(compare({ kind: 'julia', c: fixedPoint(0, 1) }, beta, 1e-12, 500, 60).agree).toBe(1);
  });
  it('shows doubles failing where perturbation does not', () => {
    const c = findMisiurewicz(fixedPoint(-0.1, 0.9562), 4, 1)!;
    const [x, y] = [fromFixed(c.re), fromFixed(c.im)];
    const seen = new Set<number>();
    for (let k = 0; k < 40; k++) seen.add(escapeDouble(0, 0, x + k * 1e-19, y, 2000));
    expect(seen.size).toBeLessThan(3);
  });
});

describe('the distance estimate', () => {
  it('brackets the distance from outside points to the tip at −2', () => {
    const orbit = referenceOrbit(M, fixedPoint(-2, 0), 500);
    for (const d of [0.1, 0.01, 0.001]) {
      followPixel(orbit, false, -d, 0, 500, 1, out);
      expect(out[1]).toBeGreaterThan(d / 2);
      expect(out[1]).toBeLessThan(4 * d * 2);
    }
  });
});

it('knows the cardioid and the period-2 disc', () => {
  expect(inBigBulbs(0, 0)).toBe(true);
  expect(inBigBulbs(-1, 0.2)).toBe(true);
  expect(inBigBulbs(0.26, 0)).toBe(false);
  expect(inBigBulbs(-0.75, 0.05)).toBe(false);
});
