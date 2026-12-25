import type { Frac } from './exact';
import { bigGcd, fdiv, fmul, frac, fsub } from './exact';

/** Polynomials with whole coefficients, lowest power first. */
export type Poly = readonly bigint[];

export const trim = (p: Poly): bigint[] => {
  let n = p.length;
  while (n > 0 && p[n - 1] === BigInt(0)) n--;
  return p.slice(0, n);
};
export const polyMul = (a: Poly, b: Poly): bigint[] => {
  if (!a.length || !b.length) return [];
  const out = new Array<bigint>(a.length + b.length - 1).fill(BigInt(0));
  a.forEach((x, i) => x && b.forEach((y, j) => (out[i + j] += x * y)));
  return trim(out);
};
export const polyAdd = (a: Poly, b: Poly, by = BigInt(1)): bigint[] => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? BigInt(0)) + by * (b[i] ?? BigInt(0))));

/** Quotient of two polynomials when the division leaves nothing, otherwise null. */
export function polyDivide(a: Poly, b: Poly): bigint[] | null {
  const r = [...trim(a)];
  const d = trim(b);
  if (!d.length) return null;
  const q = new Array<bigint>(Math.max(0, r.length - d.length + 1)).fill(BigInt(0));
  for (let i = q.length - 1; i >= 0; i--) {
    const lead = r[i + d.length - 1];
    if (lead % d[d.length - 1] !== BigInt(0)) return null;
    q[i] = lead / d[d.length - 1];
    d.forEach((c, j) => (r[i + j] -= q[i] * c));
  }
  return r.every((c) => c === BigInt(0)) ? trim(q) : null;
}

export const content = (p: Poly): bigint => p.reduce((g, c) => bigGcd(g, c), BigInt(0));

/** The greatest common divisor, without a common factor and with a positive leading coefficient. */
export function polyGcd(a: Poly, b: Poly): bigint[] {
  let x: Frac[] = trim(a).map((c) => frac(c));
  let y: Frac[] = trim(b).map((c) => frac(c));
  const cut = (p: Frac[]) => {
    while (p.length && p[p.length - 1].n === BigInt(0)) p.pop();
    return p;
  };
  while (y.length) {
    const r = [...x];
    while (r.length >= y.length) {
      const q = fdiv(r[r.length - 1], y[y.length - 1]);
      const at = r.length - y.length;
      y.forEach((c, i) => (r[at + i] = fsub(r[at + i], fmul(q, c))));
      r.pop();
      cut(r);
    }
    [x, y] = [y, r];
  }
  if (!x.length) return [];
  const lcm = x.reduce((l, f) => (l * f.d) / bigGcd(l, f.d), BigInt(1));
  const whole = x.map((f) => (f.n * lcm) / f.d);
  const g = content(whole) * (whole[whole.length - 1] < BigInt(0) ? -BigInt(1) : BigInt(1));
  return whole.map((c) => c / g);
}

const derivative = (p: Poly): bigint[] => trim(p.slice(1).map((c, i) => c * BigInt(i + 1)));

/** All complex roots, each listed once, by the method of Durand and Kerner. */
export function roots(p: Poly): [number, number][] {
  const full = trim(p);
  if (full.length < 2) return [];
  const g = polyGcd(full, derivative(full));
  const simple = g.length > 1 ? polyDivide(full.map((c) => c * g[g.length - 1] ** BigInt(full.length)), g)! : full;
  return numericRoots(simple.map(Number));
}

/** Roots of a polynomial with ordinary coefficients, lowest power first. */
export function numericRoots(coefficients: readonly number[]): [number, number][] {
  const c = [...coefficients];
  while (c.length && Math.abs(c[c.length - 1]) === 0) c.pop();
  const zeros: [number, number][] = [];
  while (c.length > 1 && c[0] === 0) {
    c.shift();
    zeros.push([0, 0]);
  }
  const n = c.length - 1;
  if (n < 1) return zeros;
  const lead = c[n];
  const m = c.map((v) => v / lead);
  const size = Math.max(1e-6, Math.abs(m[0]) ** (1 / n));
  const z: [number, number][] = Array.from({ length: n }, (_, k) => {
    const a = (2 * Math.PI * k) / n + 0.4;
    return [size * Math.cos(a), size * Math.sin(a)];
  });
  for (let round = 0; round < 800; round++) {
    let moved = 0;
    for (let i = 0; i < n; i++) {
      let [re, im] = [1, 0];
      for (let k = n - 1; k >= 0; k--) [re, im] = [re * z[i][0] - im * z[i][1] + m[k], re * z[i][1] + im * z[i][0]];
      let [dr, di] = [1, 0];
      for (let j = 0; j < n; j++) if (j !== i) {
        const [a, b] = [z[i][0] - z[j][0], z[i][1] - z[j][1]];
        [dr, di] = [dr * a - di * b, dr * b + di * a];
      }
      const d = dr * dr + di * di || 1e-300;
      const [sr, si] = [(re * dr + im * di) / d, (im * dr - re * di) / d];
      z[i] = [z[i][0] - sr, z[i][1] - si];
      moved = Math.max(moved, Math.hypot(sr, si) / (1e-12 + Math.hypot(...z[i])));
    }
    if (moved < 1e-14) break;
  }
  return [...zeros, ...z.map(([a, b]): [number, number] => [a, Math.abs(b) < 1e-9 * Math.max(1, Math.abs(a)) ? 0 : b])];
}

const EXPONENT = (k: number, v: string) => (k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`);

/** "1 − 3z + z^{2}", for MathText. */
export function polyText(p: Poly, variable = 'z'): string {
  const t = trim(p);
  if (!t.length) return '0';
  let out = '';
  t.forEach((c, k) => {
    if (c === BigInt(0)) return;
    const a = c < BigInt(0) ? -c : c;
    const body = `${a === BigInt(1) && k > 0 ? '' : a}${EXPONENT(k, variable)}`;
    out += out ? ` ${c < BigInt(0) ? '−' : '+'} ${body}` : `${c < BigInt(0) ? '−' : ''}${body}`;
  });
  return out;
}

/** The value of p at x, as an ordinary number. */
export const polyAt = (p: Poly, x: number): number => p.reduceRight((s, c) => s * x + Number(c), 0);
