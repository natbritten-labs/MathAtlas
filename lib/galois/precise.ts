/** Complex numbers with as many binary places as asked for, and roots of whole-number polynomials with a proven bound on the error. */
import { polyRoots } from '@/lib/complex/polynomial';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { absB, big, isqrt, Z0, Z1 } from './exact';

export interface Fix { re: bigint; im: bigint }
/** Fixed-point arithmetic with `bits` binary places. */
export class Fixed {
  readonly one: bigint;
  private readonly shift: bigint;
  constructor(readonly bits: number) { this.shift = big(bits); this.one = Z1 << this.shift; }
  from(z: Complex): Fix {
    const f = (v: number) => {
      if (!v || !Number.isFinite(v)) return Z0;
      const k = 52 - Math.floor(Math.log2(Math.abs(v)));
      const m = BigInt(Math.round(v * 2 ** k));
      return this.bits >= k ? m << big(this.bits - k) : m >> big(k - this.bits);
    };
    return { re: f(z.re), im: f(z.im) };
  }
  int(n: bigint): Fix { return { re: n << this.shift, im: Z0 }; }
  add(a: Fix, b: Fix): Fix { return { re: a.re + b.re, im: a.im + b.im }; }
  sub(a: Fix, b: Fix): Fix { return { re: a.re - b.re, im: a.im - b.im }; }
  mul(a: Fix, b: Fix): Fix { return { re: (a.re * b.re - a.im * b.im) >> this.shift, im: (a.re * b.im + a.im * b.re) >> this.shift }; }
  div(a: Fix, b: Fix): Fix {
    const d = b.re * b.re + b.im * b.im;
    return { re: ((a.re * b.re + a.im * b.im) << this.shift) / d, im: ((a.im * b.re - a.re * b.im) << this.shift) / d };
  }
  size(a: Fix): bigint { return isqrt(a.re * a.re + a.im * a.im) + Z1; }
  /** The nearest whole number and how far away it is, as a power of two (so −30 means within 2^−30). */
  near(a: Fix): { n: bigint; gap: number } {
    const n = (a.re + (this.one >> Z1)) >> this.shift;
    const off = this.size({ re: a.re - (n << this.shift), im: a.im });
    return { n, gap: off.toString(2).length - this.bits };
  }
  number(a: Fix): Complex {
    const f = (v: bigint) => { const cut = Math.max(0, lengthB(v) - 60); return Number(v >> big(cut)) * 2 ** (cut - this.bits); };
    return cx(f(a.re), f(a.im));
  }
  /** An n-th root, chosen by where the ordinary approximation starts. */
  root(a: Fix, n: number, near?: Complex): Fix {
    const z = this.number(a);
    const size = Math.hypot(z.re, z.im);
    if (!size) return this.int(Z0);
    const t = Math.atan2(z.im + 0, z.re) / n;
    let w = this.from(near ?? cx(size ** (1 / n) * Math.cos(t), size ** (1 / n) * Math.sin(t)));
    for (let k = 0; k < 12; k++) {
      let p = this.int(Z1);
      for (let i = 1; i < n; i++) p = this.mul(p, w);
      w = this.sub(w, this.div(this.sub(this.mul(p, w), a), { re: p.re * big(n), im: p.im * big(n) }));
    }
    return w;
  }
}
/**
 * All roots of a monic polynomial with whole coefficients and no repeated root. Each returned value is within
 * 2^−(bits − 20 − log₂ of the sizes) of a root: near any z there is a root closer than n·|f(z)/f′(z)|, and that is checked.
 */
export function preciseRoots(f: readonly bigint[], bits: number): { F: Fixed; roots: Fix[] } | null {
  const n = f.length - 1;
  const F = new Fixed(bits + 40);
  const start = polyRoots(f.map((c) => cx(Number(c))));
  const at = (z: Fix) => {
    let [v, d]: Fix[] = [F.int(Z0), F.int(Z0)];
    for (let k = n; k >= 0; k--) { d = F.add(F.mul(d, z), v); v = F.add(F.mul(v, z), F.int(f[k])); }
    return { v, d };
  };
  const roots = start.map((z0) => {
    let z = F.from(z0);
    for (let k = 0; k < 60; k++) {
      const { v, d } = at(z);
      if (d.re === Z0 && d.im === Z0) return null;
      const step = F.div(v, d);
      z = F.sub(z, step);
      if (big(n) * F.size(step) < Z1 << big(30)) return z;
    }
    return null;
  });
  if (roots.some((r) => !r)) return null;
  const good = roots as Fix[];
  // The discs of radius n·|f/f′| must not meet, so that every root is caught once.
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (F.size(F.sub(good[i], good[j])) < Z1 << big(40)) return null;
  return { F, roots: good };
}
/** Coefficients of (x − v₁)(x − v₂)…, constant term first. */
export function expand(F: Fixed, vs: readonly Fix[]): Fix[] {
  let out: Fix[] = [F.int(Z1)];
  for (const v of vs) {
    const next = [...out.map((c) => F.sub(F.int(Z0), F.mul(c, v))), F.int(Z0)];
    out.forEach((c, i) => (next[i + 1] = F.add(next[i + 1], c)));
    out = next;
  }
  return out;
}
/** How many binary digits a whole number has. */
export const lengthB = (n: bigint) => (n === Z0 ? 0 : absB(n).toString(2).length);
