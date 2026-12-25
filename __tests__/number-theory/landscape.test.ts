import { describe, expect, it } from 'vitest';
import { cellNumber, inSieve, oddSieve, onPolynomial, paintLandscape, parseQuadratic, polynomialRun, sacksNumber, ulamNumber, viewReach } from '@/lib/number-theory/landscape';
import { isPrime, sieveOfEratosthenes } from '@/lib/number-theory/primes';

describe('the sieve', () => {
  it('matches trial division and the known counts of primes', () => {
    const bits = oddSieve(1_000_000);
    for (let n = 0; n < 3000; n++) expect(inSieve(bits, n), String(n)).toBe(isPrime(n));
    let count = 0;
    for (let n = 0; n <= 1_000_000; n++) if (inSieve(bits, n)) count++;
    expect(count).toBe(78498);
  });
});

describe('the spirals', () => {
  it('Ulam: every cell once, each next number beside the last', () => {
    const at = new Map<number, [number, number]>();
    for (let x = -12; x <= 12; x++) for (let y = -12; y <= 12; y++) at.set(ulamNumber(x, y), [x, y]);
    expect(at.size).toBe(625);
    expect(at.get(1)).toEqual([0, 0]);
    expect(at.get(2)).toEqual([1, 0]);
    expect(at.get(3)).toEqual([1, 1]);
    for (let n = 1; n < 625; n++) {
      const [a, b] = [at.get(n)!, at.get(n + 1)!];
      expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), String(n)).toBe(1);
    }
  });

  it('Sacks: the point where n is drawn reads back as n', () => {
    for (let n = 0; n < 5000; n++) {
      const s = Math.sqrt(n);
      expect(sacksNumber(s * Math.cos(2 * Math.PI * s), s * Math.sin(2 * Math.PI * s)), String(n)).toBe(n);
    }
  });

  it('says how far a view reaches', () => {
    const view = { cx: 30, cy: -4, zoom: 2 };
    for (const layout of ['ulam', 'sacks', 'gauss'] as const) {
      const top = viewReach(layout, view, 80, 60);
      for (let x = 10; x <= 50; x++) for (let y = -19; y <= 11; y++) expect(cellNumber(layout, x, y)).toBeLessThanOrEqual(top);
    }
  });
});

describe('polynomials', () => {
  it('reads the usual ways of writing them', () => {
    expect(parseQuadratic('n^2 + n + 41')).toEqual({ a: 1, b: 1, c: 41 });
    expect(parseQuadratic('4n² − 2n + 41')).toEqual({ a: 4, b: -2, c: 41 });
    expect(parseQuadratic('3n+1')).toEqual({ a: 0, b: 3, c: 1 });
    for (const bad of ['', 'n^3', '7', '-n^2', 'hello', '3.5', '1/0', 'n n', '99999999n', '()']) expect(parseQuadratic(bad), bad).toHaveProperty('error');
  });

  it('knows which numbers are values', () => {
    for (const q of [{ a: 1, b: 1, c: 41 }, { a: 4, b: -2, c: 41 }, { a: 0, b: 6, c: 5 }, { a: 3, b: -30, c: 7 }]) {
      const values = new Set(Array.from({ length: 200 }, (_, k) => (q.a * k + q.b) * k + q.c));
      for (let n = 1; n < 1000; n++) expect(onPolynomial(q, n), `${JSON.stringify(q)} ${n}`).toBe(values.has(n));
    }
  });

  it('Euler’s polynomial starts with forty primes and beats the average', () => {
    const run = polynomialRun({ a: 1, b: 1, c: 41 }, isPrime, 1_000_000);
    expect(run.firstRun).toBe(40);
    expect(run.primes / run.expected).toBeGreaterThan(5);
    expect(polynomialRun({ a: 1, b: 1, c: 40 }, isPrime, 100_000).primes).toBe(0);
  });
});

describe('the painter', () => {
  it('lights exactly the primes when each cell is a pixel', () => {
    const bits = oddSieve(10_000);
    for (const layout of ['ulam', 'gauss'] as const) {
      const out = new Uint8ClampedArray(4 * 41 * 41);
      paintLandscape(out, 41, 41, { layout, view: { cx: 0, cy: 0, zoom: 1 }, bits, limit: 10_000, poly: null });
      const primes = new Set(sieveOfEratosthenes(2000));
      for (let j = 0; j < 41; j++) for (let i = 0; i < 41; i++) {
        const [x, y] = [i - 20, 20 - j];
        const n = Math.abs(x + y);
        const lit = layout === 'ulam' ? primes.has(ulamNumber(x, y)) : x && y ? primes.has(x * x + y * y) : n % 4 === 3 && primes.has(n);
        expect(out[4 * (j * 41 + i)] > 100, `${layout} ${x},${y}`).toBe(lit);
      }
    }
  });
});
