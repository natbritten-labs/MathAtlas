import { rat, showR } from '@/lib/galois/exact';

export interface Nest {
  /** inside: a square in ℚ(√n); plain: a sum of two roots; ring: cyclic group of order 4; tangled: dihedral. */
  kind: 'inside' | 'plain' | 'ring' | 'tangled';
  flat: boolean;
  norm: number;
  /** √(a + b√n) = √x + √y. */
  x: number;
  y: number;
  nx: string;
  ny: string;
  text: string;
}
const square = (v: number) => v >= 0 && Math.round(Math.sqrt(v)) ** 2 === v;
/** √k as a whole number times a root without square factors. */
function simple(k2: number): [number, number] { let [out, m] = [1, k2]; for (let q = 2; q * q <= m; q++) while (m % (q * q) === 0) { m /= q * q; out *= q; } return [out, m]; }
/** √(t/2) written with a whole number under the root. */
function half(t: number): string {
  const [k, m] = simple(2 * t);
  const top = m === 1 ? String(k) : `${k === 1 ? '' : k}√${m}`;
  if (k % 2 === 0) return m === 1 ? String(k / 2) : `${k === 2 ? '' : k / 2}√${m}`;
  return `${top}/2`;
}
/** What becomes of √(a + b√n) for whole a, b > 0 and a whole n that is not a square. */
export function kindOfNest(a: number, b: number, n: number): Nest {
  const norm = a * a - n * b * b;
  const flat = square(norm);
  const c = flat ? Math.round(Math.sqrt(norm)) : Math.sqrt(Math.max(0, norm));
  const [x, y] = [(a + c) / 2, (a - c) / 2];
  const text = `${half(a + c)} + ${half(a - c)}`;
  // x or y is the square of a fraction: a ± c over 2 is a square when 2(a ± c) is.
  const inside = flat && (square(2 * (a + c)) || square(2 * (a - c)));
  return { kind: inside ? 'inside' : flat ? 'plain' : square(n * norm) ? 'ring' : 'tangled', flat, norm, x: norm < 0 ? -1 : x, y: norm < 0 ? -1 : y, nx: flat ? showR(rat(a + c, 2)) : '', ny: flat ? showR(rat(a - c, 2)) : '', text };
}
