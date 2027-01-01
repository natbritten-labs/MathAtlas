import { describe, expect, it } from 'vitest';
import {
  digitsAt, digitsOf, fraction, inwards, isInteger, midway, minus, plus, PRIMES, readNumber, SHAPE, smallest, stepsOf, times, valuation, wheelAt, written,
  type Digits, type Fraction, type Prime,
} from '@/lib/p-adic-numbers/wheels';

const first = (digits: Digits, n: number) => Array.from({ length: n }, (_, k) => digits(k));
const power = (p: number, k: number) => BigInt(p) ** BigInt(k);
const mod = (a: bigint, m: bigint) => ((a % m) + m) % m;
/** x modulo pᵏ by Euler’s theorem: 1/b is b to the power φ(pᵏ) − 1 */
function residue(x: Fraction, p: Prime, k: number): bigint {
  const m = power(p, k);
  let [result, base, e] = [BigInt(1), mod(x.under, m), (m / BigInt(p)) * BigInt(p - 1) - BigInt(1)];
  for (; e > BigInt(0); e >>= BigInt(1)) { if (e & BigInt(1)) result = (result * base) % m; base = (base * base) % m; }
  return mod(x.top * result, m);
}
const place = (x: Fraction, p: Prime) => inwards(digitsOf(x, p), 0, p);
const gap = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ONE = fraction(1);

describe('Digits', () => {
  it('agree with arithmetic modulo pᵏ for whole numbers, negative numbers and fractions', () => {
    for (const p of PRIMES) for (const under of [1, 2, 3, 4, 5, 6, 7, 11, 24]) for (let top = -60; top <= 60; top += 7) {
      const x = fraction(top, under);
      if (!isInteger(x, p)) continue;
      expect(smallest(first(digitsOf(x, p), 14), p)).toBe(residue(x, p, 14));
    }
  });

  it('are the ordinary digits of a whole number, and the ones the lessons give', () => {
    for (const p of PRIMES) for (let n = 0; n < 2000; n += 3) expect(first(digitsOf(fraction(n), p), 12).reverse().join('').replace(/^0+/, '')).toBe(n ? n.toString(p) : '');
    for (const p of PRIMES) expect(first(digitsOf(fraction(-1), p), 30)).toEqual(Array(30).fill(p - 1));
    expect(first(digitsOf(fraction(1, 2), 5), 6)).toEqual([3, 2, 2, 2, 2, 2]);
    expect(first(digitsOf(fraction(-1, 4), 5), 6)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it('are read from what a visitor types', () => {
    expect(readNumber(' -7 ')).toEqual(fraction(-7));
    expect(readNumber('−6/8')).toEqual(fraction(-3, 4));
    for (const bad of ['', '1/0', 'x', '1.5', '--2', '3/']) expect(readNumber(bad)).toBeNull();
    expect(written(fraction(-3, 4))).toBe('−3/4');
    expect(isInteger(fraction(1, 5), 5)).toBe(false);
    expect(isInteger(fraction(5, 10), 5)).toBe(true);
  });
});

describe('Places', () => {
  it('medallions never overlap, and stay inside their wheel', () => {
    for (const p of PRIMES) {
      const { ratio, out } = SHAPE[p];
      expect(2 * out * Math.sin(Math.PI / p)).toBeGreaterThan(2 * ratio);
      expect(out + ratio).toBeLessThan(1);
      // And by measuring every pair three levels in
      const all = Array.from({ length: p ** 3 }, (_, n) => wheelAt(digitsOf(fraction(n), p), 3, p));
      for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y)).toBeGreaterThan(all[i].radius + all[j].radius);
    }
  });

  it('the smallest medallion that holds two numbers orders exactly as their distance p^(−v)', () => {
    for (const p of PRIMES) {
      const { ratio } = SHAPE[p];
      const pairs: { distance: number; size: number }[] = [];
      for (let i = 0; i < 1500; i++) {
        const a = fraction((i * 7919) % 20011 - 9000, [1, 11, 13][i % 3]);
        const b = plus(a, times(fraction((i * 31) % 17 + 1, 11), p ** (i % 6)));
        const [x, y] = [place(a, p), place(b, p)];
        // Found from the picture alone: the deepest wheel round both points
        const [da, db] = [digitsAt(...x, p, 12)!, digitsAt(...y, p, 12)!];
        let depth = 0;
        while (da[depth] === db[depth]) depth++;
        const v = valuation(minus(a, b), p);
        const distance = p ** -v;
        expect(depth).toBe(v);
        pairs.push({ distance, size: ratio ** depth });
        // On the page they are apart by at least the gap between medallions there, and at most that wheel
        expect(gap(x, y)).toBeLessThan(2 * ratio ** depth);
        expect(gap(x, y)).toBeGreaterThan(2 * (SHAPE[p].out * Math.sin(Math.PI / p) - ratio) * ratio ** depth);
      }
      for (let i = 1; i < pairs.length; i++) expect(Math.sign(pairs[i].distance - pairs[i - 1].distance)).toBe(Math.sign(pairs[i].size - pairs[i - 1].size));
    }
  });

  it('0 and 625 are neighbours, 0 and 1 are not', () => {
    expect(valuation(fraction(625), 5)).toBe(4);
    expect(valuation(fraction(1250), 5)).toBe(4);
    expect(gap(place(fraction(0), 5), place(fraction(625), 5))).toBeLessThan(0.012);
    expect(gap(place(fraction(0), 5), place(ONE, 5))).toBeGreaterThan(0.3);
  });

  it('can be read back into digits, and agree from any depth', () => {
    for (const p of PRIMES) for (const x of [fraction(0), fraction(-1), fraction(123456), fraction(-5, 11)]) {
      const digits = digitsOf(x, p);
      expect(digitsAt(...place(x, p), p, 10)).toEqual(first(digits, 10));
      const wheel = wheelAt(digits, 4, p);
      const [u, v] = inwards(digits, 4, p);
      expect(gap([wheel.x + wheel.radius * u, wheel.y + wheel.radius * v], place(x, p))).toBeLessThan(1e-12);
    }
    expect(digitsAt(0.9, 0.9, 5, 4)).toBeNull();
    expect(digitsAt(0, 0, 5, 4)).toEqual([]);
  });
});

describe('Turning', () => {
  /** Where the number x has been carried when every wheel has finished its steps */
  const carried = (x: Fraction, s: Fraction, p: Prime, done = 1) => {
    const digits = digitsOf(x, p);
    return inwards(midway(digits, stepsOf(digits, digitsOf(s, p), p), () => done), 0, p);
  };

  it('by one step carries x to x + 1, for thousands of numbers and for …4444', () => {
    for (const p of PRIMES) {
      for (let n = -1300; n < 1300; n++) expect(gap(carried(fraction(n), ONE, p), place(fraction(n + 1), p))).toBeLessThan(1e-9);
      expect(gap(carried(fraction(-1), ONE, p), place(fraction(0), p))).toBeLessThan(1e-9);
      // Every wheel on the way to −1 makes one step, without end
      const digits = digitsOf(fraction(-1), p);
      expect(first(stepsOf(digits, digitsOf(ONE, p), p), 60)).toEqual(Array(60).fill(1));
    }
  });

  it('carries x to x + s for any other s, backwards too', () => {
    for (const p of PRIMES) for (const s of [fraction(-1), fraction(156), fraction(-1, 11), fraction(-317)]) {
      for (let n = -300; n < 300; n += 7) expect(gap(carried(fraction(n, 11 ** (n & 1)), s, p), place(plus(fraction(n, 11 ** (n & 1)), s), p))).toBeLessThan(1e-9);
    }
  });

  it('by every wheel at once, four times, goes from 0 to −1', () => {
    let x = fraction(0);
    for (let i = 0; i < 4; i++) {
      const digits = digitsOf(x, 5);
      expect(first(stepsOf(digits, digitsOf(fraction(-1, 4), 5), 5), 40)).toEqual(Array(40).fill(1));
      x = plus(x, fraction(-1, 4));
    }
    expect(x).toEqual(fraction(-1));
  });

  it('halfway through, a number whose last digit does not carry has simply gone round the middle', () => {
    const [a, b] = [place(fraction(7), 5), carried(fraction(7), ONE, 5, 0.5)];
    expect(Math.hypot(...b)).toBeCloseTo(Math.hypot(...a), 12);
    expect(Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])).toBeCloseTo(Math.PI / 5, 12);
  });

  it('keeps all distances: adding 1 does not change how often p divides a difference', () => {
    for (let a = 0; a < 200; a += 3) expect(valuation(minus(plus(fraction(a), ONE), plus(fraction(a * a + 1), ONE)), 5)).toBe(valuation(minus(fraction(a), fraction(a * a + 1)), 5));
  });
});

describe('Multiplying by p', () => {
  it('shrinks the whole disc into the medallion of digit 0', () => {
    for (const p of PRIMES) for (let n = -400; n < 400; n += 3) {
      const [x, y] = place(fraction(n), p);
      const into = wheelAt(() => 0, 1, p);
      expect(gap(place(times(fraction(n), p), p), [into.x + into.radius * x, into.y + into.radius * y])).toBeLessThan(1e-12);
    }
  });
});
