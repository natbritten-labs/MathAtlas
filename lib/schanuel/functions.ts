/** The version of the conjecture for functions, which James Ax proved in 1971. */
import { type Expr, parse } from '@/lib/calculus/expr';
import { kernel, R0, radd, rankOf, rat, ratKey, ratNumber, ratText, rmul, rneg, type Rat } from './rational';

const B0 = BigInt(0);

/* ------------------------------------------------------------ algebraic curves through points of y = eˣ */

/** The monomials xⁱyʲ of total degree at most d. */
export const monomials = (d: number): [number, number][] => Array.from({ length: d + 1 }, (_, s) => Array.from({ length: s + 1 }, (_, j): [number, number] => [s - j, j])).flat();
/** The number of points that fix a curve of degree d. */
export const pointsFor = (d: number): number => ((d + 1) * (d + 2)) / 2 - 1;

export interface PlaneCurve {
  d: number;
  c: number[];
}
export const curveAt = ({ d, c }: PlaneCurve, x: number, y: number): number => monomials(d).reduce((s, [i, j], k) => s + c[k] * x ** i * y ** j, 0);

/** The curve of degree d through pointsFor(d) points of the graph of eˣ. */
export function curveThrough(d: number, xs: readonly number[]): PlaneCurve {
  const m = monomials(d);
  const rows = xs.map((x) => m.map(([i, j]) => x ** i * Math.exp(j * x)));
  const n = m.length;
  // Gaussian elimination with full pivoting: one column stays free.
  const columns = m.map((_, k) => k);
  for (let r = 0; r < n - 1; r++) {
    let [pi, pj] = [r, r];
    for (let i = r; i < n - 1; i++) for (let j = r; j < n; j++) if (Math.abs(rows[i][columns[j]]) > Math.abs(rows[pi][columns[pj]])) [pi, pj] = [i, j];
    [rows[r], rows[pi]] = [rows[pi], rows[r]];
    [columns[r], columns[pj]] = [columns[pj], columns[r]];
    for (let i = r + 1; i < n - 1; i++) {
      const f = rows[i][columns[r]] / rows[r][columns[r]];
      for (let j = r; j < n; j++) rows[i][columns[j]] -= f * rows[r][columns[j]];
    }
  }
  const c = Array<number>(n).fill(0);
  c[columns[n - 1]] = 1;
  for (let r = n - 2; r >= 0; r--) {
    let s = 0;
    for (let j = r + 1; j < n; j++) s += rows[r][columns[j]] * c[columns[j]];
    c[columns[r]] = -s / rows[r][columns[r]];
  }
  const size = Math.hypot(...c);
  return { d, c: c.map((v) => v / size) };
}

/** Line segments of f = 0 in a box, by marching squares. */
export function zeroSet(f: (x: number, y: number) => number, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], nx = 130, ny = 110): number[][] {
  const [hx, hy] = [(x1 - x0) / nx, (y1 - y0) / ny];
  const v = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: ny + 1 }, (_, j) => f(x0 + i * hx, y0 + j * hy)));
  const out: number[][] = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
      const cut: number[] = [];
      for (let k = 0; k < 4; k++) {
        const [a, b] = [corners[k], corners[(k + 1) % 4]];
        const [p, q] = [v[a[0]][a[1]], v[b[0]][b[1]]];
        if (p < 0 === q < 0) continue;
        const t = p / (p - q);
        cut.push(x0 + (a[0] + t * (b[0] - a[0])) * hx, y0 + (a[1] + t * (b[1] - a[1])) * hy);
      }
      for (let k = 0; k + 3 < cut.length; k += 4) out.push(cut.slice(k, k + 4));
    }
  return out;
}

/* ------------------------------------------------------------ power series */

/** A polynomial without constant term: its coefficients of x, x², x³, … */
export type Poly = Rat[];
export const TOP = 5;
export function readPolynomial(source: string): Poly {
  const times = (a: Poly, b: Poly): Poly => {
    const out = Array<Rat>(a.length + b.length - 1).fill(R0);
    a.forEach((p, i) => b.forEach((q, j) => (out[i + j] = radd(out[i + j], rmul(p, q)))));
    return out;
  };
  const plus = (a: Poly, b: Poly): Poly => Array.from({ length: Math.max(a.length, b.length) }, (_, k) => radd(a[k] ?? R0, b[k] ?? R0));
  const go = (e: Expr): Poly => {
    switch (e.k) {
      case 'num': {
        if (!Number.isInteger(e.v) || Math.abs(e.v) > 1000) throw new Error('Use whole numbers up to 1000 and fractions made from them');
        return [rat(e.v)];
      }
      case 'var': return [R0, rat(1)];
      case 'neg': return go(e.a).map(rneg);
      case 'add': return plus(go(e.a), go(e.b));
      case 'sub': return plus(go(e.a), go(e.b).map(rneg));
      case 'mul': return times(go(e.a), go(e.b));
      case 'div': {
        const b = go(e.b);
        if (b.length !== 1 && b.slice(1).some((c) => c.n)) throw new Error('Divide only by a number');
        if (!b[0].n) throw new Error('This divides by 0');
        return go(e.a).map((c) => rmul(c, rat(b[0].d, b[0].n)));
      }
      case 'pow': {
        if (e.b.k !== 'num' || !Number.isInteger(e.b.v) || e.b.v < 0 || e.b.v > TOP) throw new Error(`Use whole powers up to ${TOP}`);
        let out: Poly = [rat(1)];
        const base = go(e.a);
        for (let k = 0; k < e.b.v; k++) out = times(out, base);
        return out;
      }
      default: throw new Error('Use a polynomial in x');
    }
  };
  const p = go(parse(source, ['x']));
  if (p[0]?.n) throw new Error('Leave out the constant term: it only multiplies the exponential by a number');
  const c = p.slice(1);
  while (c.length && !c[c.length - 1].n) c.pop();
  if (c.length > TOP) throw new Error(`Keep the degree at ${TOP} or less`);
  return c;
}
export function polyLabel(p: Poly): string {
  const parts = p.map((c, k) => (c.n ? { c, m: k ? `x^${k + 1}` : 'x' } : null)).filter((t) => t !== null).reverse();
  if (!parts.length) return '0';
  return parts.map(({ c, m }, i) => {
    const t = ratText({ n: c.n < B0 ? -c.n : c.n, d: c.d });
    return `${c.n < B0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${t === '1' ? '' : t.includes('/') ? `(${t})` : t}${m}`;
  }).join('');
}

/** The Taylor coefficients of e^p up to x^(terms − 1), exactly: from y′ = p′y. */
export function expSeries(p: Poly, terms: number): Rat[] {
  const y: Rat[] = [rat(1)];
  for (let n = 1; n < terms; n++) {
    let s = R0;
    p.forEach((c, k) => {
      const m = k + 1;
      if (c.n && n - m >= 0) s = radd(s, rmul(rmul(rat(m), c), y[n - m]));
    });
    y.push(rmul(s, rat(1, n)));
  }
  return y;
}

export interface FunctionReport {
  /** Independent over the fractions, once constants are ignored. */
  rank: number;
  /** Ax: exactly this many of x, f₁ …, e^f₁ … are free. */
  free: number;
  /** Whole numbers m with Σ mᵢfᵢ = 0, so Π (e^fᵢ)^mᵢ = 1. */
  relations: bigint[][];
}
export function functionReport(fs: readonly Poly[]): FunctionReport {
  const top = Math.max(1, ...fs.map((f) => f.length));
  const rows = Array.from({ length: top }, (_, k) => fs.map((f) => f[k] ?? R0));
  const rank = rankOf(rows);
  // The fᵢ are polynomials in x, so with the exponentials the count is at most rank + 1; Ax says at least.
  return { rank, free: rank + 1, relations: kernel(rows, fs.length) };
}

/** Coefficients of Π over positive powers − Π over negative powers, which vanish when m is a relation. */
export function sidesOf(fs: readonly Poly[], m: readonly bigint[], terms: number): { left: Rat[]; right: Rat[] } {
  const side = (sign: 1 | -1) => {
    const total = Array.from({ length: Math.max(1, ...fs.map((f) => f.length)) }, (_, k) => fs.reduce((s, f, i) => (Number(m[i]) * sign > 0 ? radd(s, rmul(rat(m[i] < B0 ? -m[i] : m[i]), f[k] ?? R0)) : s), R0));
    return expSeries(total, terms);
  };
  return { left: side(1), right: side(-1) };
}
export { ratKey, ratNumber };
