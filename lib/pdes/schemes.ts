/** Ways to move a shape along a grid, u_t + u_x = 0, and what each makes of it. */
import { thomas } from './heat';

export type Scheme = 'centred' | 'upwind' | 'lax-wendroff' | 'implicit';
/** One step on a ring; `c` = dt/h is Courant's number. */
export function carry(u: ArrayLike<number>, c: number, scheme: Scheme): Float64Array {
  const n = u.length;
  const at = (i: number) => u[(i + n) % n];
  if (scheme === 'implicit') {
    // (1 + c)u_i − c·u_{i−1} = old: go round the ring once with the unknown first value carried along.
    let [p, q] = [0, 1];
    const [a, b] = [new Float64Array(n), new Float64Array(n)];
    for (let i = 0; i < n; i++) {
      [p, q] = [(u[i] + c * p) / (1 + c), (c * q) / (1 + c)];
      [a[i], b[i]] = [p, q];
    }
    const last = p / (1 - q);
    return a.map((v, i) => v + b[i] * last);
  }
  return Float64Array.from({ length: n }, (_, i) => {
    const [l, m, r] = [at(i - 1), at(i), at(i + 1)];
    if (scheme === 'upwind') return m - c * (m - l);
    if (scheme === 'centred') return m - (c / 2) * (r - l);
    return m - (c / 2) * (r - l) + ((c * c) / 2) * (r - 2 * m + l);
  });
}
/** By how much one step multiplies the size of the ripple e^{ikx}; `phase` = kh (von Neumann's analysis). */
export function factor(c: number, phase: number, scheme: Scheme): number {
  const [s, q] = [Math.sin(phase), 1 - Math.cos(phase)];
  if (scheme === 'upwind') return Math.hypot(1 - c * q, c * s);
  if (scheme === 'centred') return Math.hypot(1, c * s);
  if (scheme === 'lax-wendroff') return Math.hypot(1 - c * c * q, c * s);
  return 1 / Math.hypot(1 + c * q, c * s);
}
export const worstFactor = (c: number, scheme: Scheme): number => Math.max(...Array.from({ length: 181 }, (_, i) => factor(c, (Math.PI * i) / 180, scheme)));

/** The implicit step of u_t = u_xx with insulated ends, for comparing with the explicit one. r = dt/h². */
export function implicitHeat(u: ArrayLike<number>, r: number): Float64Array {
  const n = u.length;
  const side = new Float64Array(n).fill(-r);
  const mid = Float64Array.from({ length: n }, (_, i) => 1 + (i === 0 || i === n - 1 ? r : 2 * r));
  return thomas(side, mid, side, u);
}
