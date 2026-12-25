/** Taylor coefficients of a typed formula, by arithmetic on whole power series, and two famous smooth functions. */
import { dependsOn, evaluate, type Expr } from '@/lib/calculus/expr';

export type Jet = Float64Array;
const constant = (c: number, n: number): Jet => {
  const j = new Float64Array(n + 1);
  j[0] = c;
  return j;
};
const mul = (a: Jet, b: Jet): Jet => a.map((_, k) => {
  let s = 0;
  for (let i = 0; i <= k; i++) s += a[i] * b[k - i];
  return s;
});
const div = (a: Jet, b: Jet): Jet => {
  // a common factor (x − c)^m cancels, as in sin(x)/x at 0
  let m = 0;
  while (m < b.length - 1 && b[m] === 0 && a[m] === 0) m++;
  const [p, q] = [a.slice(m), b.slice(m)];
  const out = new Float64Array(a.length).fill(m ? NaN : 0);
  for (let k = 0; k < p.length; k++) {
    let s = p[k];
    for (let i = 1; i <= k; i++) s -= q[i] * out[k - i];
    out[k] = s / q[0];
  }
  return out;
};
/** From u and f′(u) build f(u): k·out_k = Σ i·u_i·d_{k−i}. */
const chain = (value: number, u: Jet, slope: Jet): Jet => {
  const out = new Float64Array(u.length);
  out[0] = value;
  for (let k = 1; k < u.length; k++) {
    let s = 0;
    for (let i = 1; i <= k; i++) s += i * u[i] * slope[k - i];
    out[k] = s / k;
  }
  return out;
};
const exp = (u: Jet): Jet => {
  const out = new Float64Array(u.length);
  out[0] = Math.exp(u[0]);
  for (let k = 1; k < u.length; k++) {
    let s = 0;
    for (let i = 1; i <= k; i++) s += i * u[i] * out[k - i];
    out[k] = s / k;
  }
  return out;
};
const pair = (u: Jet, sign: 1 | -1, s0: number, c0: number): [Jet, Jet] => {
  const [s, c] = [new Float64Array(u.length), new Float64Array(u.length)];
  [s[0], c[0]] = [s0, c0];
  for (let k = 1; k < u.length; k++) {
    for (let i = 1; i <= k; i++) {
      s[k] += (i * u[i] * c[k - i]) / k;
      c[k] += (sign * i * u[i] * s[k - i]) / k;
    }
  }
  return [s, c];
};
const power = (u: Jet, p: number): Jet => {
  if (Number.isInteger(p) && p >= 0 && p <= 64) {
    let r = constant(1, u.length - 1);
    for (let k = 0; k < p; k++) r = mul(r, u);
    return r;
  }
  const out = new Float64Array(u.length);
  out[0] = u[0] < 0 && !Number.isInteger(p) ? oddRoot(u[0], p) : u[0] ** p;
  for (let k = 1; k < u.length; k++) {
    let s = 0;
    for (let i = 1; i <= k; i++) s += (p * i - (k - i)) * u[i] * out[k - i];
    out[k] = s / (k * u[0]);
  }
  return out;
};
function oddRoot(x: number, p: number): number {
  for (let d = 3; d <= 15; d += 2) if (Math.abs(p * d - Math.round(p * d)) < 1e-9) return (Math.round(p * d) % 2 ? -1 : 1) * (-x) ** p;
  return NaN;
}

/** Coefficients c₀ … c_order of the Taylor series at `at`. Entries are not finite where there is no such series. */
export function jet(e: Expr, at: number, order: number, v = 'x'): Jet {
  const one = constant(1, order);
  const go = (n: Expr): Jet => {
    if (!dependsOn(n, v)) return constant(evaluate(n, {}), order);
    switch (n.k) {
      case 'var': {
        const j = constant(at, order);
        if (order > 0) j[1] = 1;
        return j;
      }
      case 'neg': return go(n.a).map((c) => -c);
      case 'add': {
        const b = go(n.b);
        return go(n.a).map((c, k) => c + b[k]);
      }
      case 'sub': {
        const b = go(n.b);
        return go(n.a).map((c, k) => c - b[k]);
      }
      case 'mul': return mul(go(n.a), go(n.b));
      case 'div': return div(go(n.a), go(n.b));
      case 'pow':
        if (!dependsOn(n.b, v)) return power(go(n.a), evaluate(n.b, {}));
        if (n.a.k === 'const') return exp(go(n.b));
        return exp(mul(go(n.b), go({ k: 'fn', f: 'ln', a: n.a })));
      case 'fn': {
        const u = go(n.a);
        const x = u[0];
        const over = (d: Jet) => div(one, d);
        const sq = mul(u, u);
        switch (n.f) {
          case 'exp': return exp(u);
          case 'ln': return chain(x > 0 ? Math.log(x) : NaN, u, over(u));
          case 'log10': return chain(x > 0 ? Math.log(x) : NaN, u, over(u)).map((c) => c / Math.LN10);
          case 'sqrt': return power(u, x < 0 ? NaN : 0.5);
          case 'cbrt': return power(u, 1 / 3);
          case 'sin': return pair(u, -1, Math.sin(x), Math.cos(x))[0];
          case 'cos': return pair(u, -1, Math.sin(x), Math.cos(x))[1];
          case 'sinh': return pair(u, 1, Math.sinh(x), Math.cosh(x))[0];
          case 'cosh': return pair(u, 1, Math.sinh(x), Math.cosh(x))[1];
          case 'tan': return div(...pair(u, -1, Math.sin(x), Math.cos(x)));
          case 'tanh': return div(...pair(u, 1, Math.sinh(x), Math.cosh(x)));
          case 'sec': return over(pair(u, -1, Math.sin(x), Math.cos(x))[1]);
          case 'csc': return over(pair(u, -1, Math.sin(x), Math.cos(x))[0]);
          case 'cot': {
            const [s, c] = pair(u, -1, Math.sin(x), Math.cos(x));
            return div(c, s);
          }
          case 'atan': return chain(Math.atan(x), u, over(sq.map((c, k) => c + one[k])));
          case 'asin': return chain(Math.asin(x), u, power(sq.map((c, k) => one[k] - c), -0.5));
          case 'acos': return chain(Math.acos(x), u, power(sq.map((c, k) => one[k] - c), -0.5).map((c) => -c));
          case 'abs': return x === 0 ? new Float64Array(order + 1).fill(NaN) : u.map((c) => Math.sign(x) * c);
          case 'sign': return constant(x === 0 ? NaN : Math.sign(x), order);
          default: throw new Error(`${n.f} is not available here`);
        }
      }
      default: throw new Error('not available here');
    }
  };
  return go(e);
}
export const polyAt = (c: ArrayLike<number>, n: number, d: number) => {
  let s = 0;
  for (let k = Math.min(n, c.length - 1); k >= 0; k--) s = s * d + c[k];
  return s;
};
/** The radius of convergence as the coefficients suggest it: 1/limsup |c_k|^(1/k) over the later half of those known. */
export function radiusGuess(c: ArrayLike<number>): number {
  let most = 0;
  for (let k = Math.floor(c.length / 2); k < c.length; k++) if (c[k]) most = Math.max(most, Math.abs(c[k]) ** (1 / k));
  return most ? 1 / most : Infinity;
}

/**
 * ln |e(x)|, worked out from the logarithms of the parts, so that e^(−1/x²) or x^60 has a size even where the
 * number itself is far below the smallest double. −Infinity where the value is 0, NaN where there is none.
 */
export function logSize(e: Expr, x: number): number {
  switch (e.k) {
    case 'neg':
      return logSize(e.a, x);
    case 'mul':
      return logSize(e.a, x) + logSize(e.b, x);
    case 'div':
      return logSize(e.a, x) - logSize(e.b, x);
    case 'pow':
      if (e.a.k === 'const' && e.a.n === 'e') return evaluate(e.b, { x });
      return Number.isNaN(evaluate(e, { x })) ? NaN : evaluate(e.b, { x }) * logSize(e.a, x);
    case 'fn':
      if (e.f === 'exp') return evaluate(e.a, { x });
      if (e.f === 'abs') return logSize(e.a, x);
      return Math.log(Math.abs(evaluate(e, { x })));
    default:
      return Math.log(Math.abs(evaluate(e, { x })));
  }
}

/** e^(−1/x²), with 0 at 0. */
export const flat = (x: number) => (x === 0 ? 0 : Math.exp(-1 / (x * x)));
/** log₁₀ of e^(−1/x²) and of xⁿ at x = 10^−s, where the numbers themselves are too small to hold. */
export const flatLog = (s: number) => -(10 ** (2 * s)) / Math.LN10;
/** The largest x ≤ 1 with e^(−1/x²) ≤ xⁿ all the way from 0 to x; 1 if there is no crossing below 1. */
export function overtakes(n: number): number {
  // −1/x² ≤ n ln x; the gap n ln x + 1/x² is least at x = √(2/n)
  const g = (x: number) => n * Math.log(x) + 1 / (x * x);
  const low = Math.sqrt(2 / n);
  if (low >= 1 || g(low) >= 0) return 1;
  let [a, b] = [1e-3 * low, low];
  for (let k = 0; k < 80; k++) {
    const m = (a + b) / 2;
    if (g(m) > 0) a = m;
    else b = m;
  }
  return a;
}

/** A switch that is 0 up to 0 and 1 from 1 on, with derivatives of every order everywhere. */
export function smoothSwitch(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 / (1 + Math.exp(1 / t - 1 / (1 - t)));
}
/** Its Taylor coefficients at a point: all 0 after the first outside (0, 1). */
export function switchJet(t: number, order: number): Jet {
  if (t <= 0 || t >= 1) return constant(t <= 0 ? 0 : 1, order);
  const u = new Float64Array(order + 1);
  u[0] = t;
  if (order) u[1] = 1;
  const one = constant(1, order);
  const w = div(one, u).map((c, k) => c - div(one, u.map((x, i) => one[i] - x))[k]);
  // 1/(1 + e^w), arranged so that nothing overflows
  if (w[0] > 0) {
    const e = exp(w.map((c) => -c));
    return div(e, e.map((c, k) => c + one[k]));
  }
  return div(one, exp(w).map((c, k) => c + one[k]));
}
/** Glue two functions: the first up to a, the second from b on, and a smooth hand-over in between. Taylor coefficients at x. */
export function glueJet(f: Expr, g: Expr, a: number, b: number, x: number, order: number): Jet {
  if (x <= a) return jet(f, x, order);
  if (x >= b) return jet(g, x, order);
  const s = switchJet((x - a) / (b - a), order).map((c, k) => c / (b - a) ** k);
  const [p, q] = [jet(f, x, order), jet(g, x, order)];
  const d = mul(s, q.map((c, k) => c - p[k]));
  return p.map((c, k) => c + d[k]);
}
