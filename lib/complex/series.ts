/**
 * Power series. Taylor coefficients of a typed formula come from arithmetic on truncated series
 * (exact up to rounding, no difference quotients); Laurent coefficients come from Cauchy's
 * integral round a circle. The two are independent, and the tests hold them against each other.
 */
import { abs, add, cx, div, isFinite2, log, mul, polar, scale, sub, TAU, ZERO, exp, sqrt, type Complex } from './arithmetic';
import { compileProgram, runProgram, type Expr, type Formula, type Program, type Step } from './formula';
import { circle, findSpecialPoints, type At } from './find';

type Jet = Complex[];

const jmul = (a: Jet, b: Jet): Jet =>
  a.map((_, n) => {
    let re = 0;
    let im = 0;
    for (let k = 0; k <= n; k++) {
      re += a[k].re * b[n - k].re - a[k].im * b[n - k].im;
      im += a[k].re * b[n - k].im + a[k].im * b[n - k].re;
    }
    return { re, im };
  });

function jdiv(a: Jet, b: Jet): Jet {
  const out: Jet = [];
  for (let n = 0; n < a.length; n++) {
    let s = a[n];
    for (let k = 1; k <= n; k++) s = sub(s, mul(b[k], out[n - k]));
    out.push(div(s, b[0]));
  }
  return out;
}

/** Solve n·y_n = Σ k·u_k·g_{n−k}, that is y′ = g·u′, given y_0. `g` may depend on earlier y. */
function integrate(u: Jet, y0: Complex, g: (n: number, y: Jet) => Complex): Jet {
  const y: Jet = [y0];
  for (let n = 1; n < u.length; n++) {
    let s = ZERO;
    for (let k = 1; k <= n; k++) s = add(s, scale(mul(u[k], g(n - k, y)), k));
    y.push(scale(s, 1 / n));
  }
  return y;
}

const jexp = (u: Jet): Jet => integrate(u, exp(u[0]), (n, y) => y[n]);
const jlog = (u: Jet, y0 = log(u[0])): Jet => {
  const g = jdiv(constant(cx(1), u.length), u);
  return integrate(u, y0, (n) => g[n]);
};
function constant(c: Complex, n: number): Jet {
  return Array.from({ length: n }, (_, k) => (k === 0 ? c : ZERO));
}
function jsqrt(u: Jet, y0 = sqrt(u[0])): Jet {
  const y: Jet = [y0];
  for (let n = 1; n < u.length; n++) {
    let s = u[n];
    for (let k = 1; k < n; k++) s = sub(s, mul(y[k], y[n - k]));
    y.push(div(s, scale(y[0], 2)));
  }
  return y;
}
const jscale = (u: Jet, c: Complex): Jet => u.map((v) => mul(v, c));
const jadd = (a: Jet, b: Jet): Jet => a.map((v, n) => add(v, b[n]));

/** sin and cos of a series through e^{±iu}. */
function sinCos(u: Jet): [Jet, Jet] {
  const p = jexp(jscale(u, cx(0, 1)));
  const m = jexp(jscale(u, cx(0, -1)));
  return [jscale(jadd(p, jscale(m, cx(-1))), cx(0, -0.5)), jscale(jadd(p, m), cx(0.5))];
}

/** `branch` is the value to take at c, for the steps that have a choice (logs, roots, inverse functions). */
function jetStep(s: Step, jets: Jet[], c: Complex, n: number, params: readonly Complex[], branch?: Complex): Jet {
  if (s.op === 'const') return constant(s.value, n);
  if (s.op === 'param') return constant(params[s.index] ?? ZERO, n);
  if (s.op === 'z') return Array.from({ length: n }, (_, k) => (k === 0 ? c : k === 1 ? cx(1) : ZERO));
  const a = jets[s.a];
  if ('b' in s) {
    const b = jets[s.b];
    if (s.op === 'add') return jadd(a, b);
    if (s.op === 'sub') return a.map((v, k) => sub(v, b[k]));
    return s.op === 'mul' ? jmul(a, b) : jdiv(a, b);
  }
  const I = cx(0, 1);
  switch (s.op) {
    case 'neg':
      return jscale(a, cx(-1));
    case 'exp':
      return jexp(a);
    case 'log':
      return jlog(a, branch);
    case 'sqrt':
      return jsqrt(a, branch);
    case 'sin':
      return sinCos(a)[0];
    case 'cos':
      return sinCos(a)[1];
    case 'tan': {
      const [sn, cs] = sinCos(a);
      return jdiv(sn, cs);
    }
    case 'sinh':
      return jscale(sinCos(jscale(a, I))[0], cx(0, -1));
    case 'cosh':
      return sinCos(jscale(a, I))[1];
    case 'tanh': {
      const [sn, cs] = sinCos(jscale(a, I));
      return jscale(jdiv(sn, cs), cx(0, -1));
    }
    case 'atan':
    case 'asin':
    case 'acos': {
      const one = constant(cx(1), n);
      const sq = jmul(a, a);
      const y0 = branch ?? unaryAt(s.op, a[0]);
      // √(1 − u²) is cos y on an arcsine's branch and sin y on an arccosine's
      const under = s.op === 'atan' ? jadd(one, sq) : jsqrt(one.map((v, k) => sub(v, sq[k])), unaryAt(s.op === 'asin' ? 'cos' : 'sin', y0));
      const g = jdiv(one, under);
      const y = integrate(a, s.op === 'acos' ? ZERO : y0, (k) => g[k]);
      return s.op === 'acos' ? jscale(y, cx(-1)).map((v, k) => (k === 0 ? y0 : v)) : y;
    }
    default:
      throw new Error(`No series rule for ${s.op}`);
  }
}

function unaryAt(op: 'atan' | 'asin' | 'acos' | 'sin' | 'cos', a: Complex): Complex {
  const program: Program = { steps: [{ op: 'z' }, { op, a: 0 }], params: [] };
  return runProgram(program)(a.re, a.im);
}

/**
 * The first n Taylor coefficients of f at c, or null when f has none there (or is not analytic).
 * Gamma has no simple rule, so its coefficients come from Cauchy's integral instead. `branches`
 * holds the value of every step at c when the branch is not the principal one (see continuation.ts).
 */
export function taylor(f: Formula, c: Complex, n: number, params: readonly Complex[] = [], branches?: readonly Complex[]): Complex[] | null {
  if (!f.analytic) return null;
  if (f.program.steps.some((s) => s.op === 'gamma' || s.op === 'psi')) {
    const r = 0.8 * radiusFromSingularities(singularities(f, boxAround(c, 6)), c);
    if (!(r > 1e-6)) return null;
    return laurent(f.at, c, Math.min(r, 4), 0, n - 1, 512);
  }
  const jets: Jet[] = [];
  f.program.steps.forEach((s, k) => jets.push(jetStep(s, jets, c, n, params, branches?.[k])));
  const out = jets[jets.length - 1];
  return out.every(isFinite2) ? out : null;
}

/** a_n for lo ≤ n ≤ hi, from a_n = (1/2πi) ∮ f(z)(z − c)^(−n−1) dz round a circle of radius r. */
export function laurent(f: At, c: Complex, r: number, lo: number, hi: number, samples = 256): Complex[] {
  const values = circle(c, r, samples).map((p) => f(p.re, p.im));
  const out: Complex[] = [];
  for (let n = lo; n <= hi; n++) {
    let re = 0;
    let im = 0;
    for (let k = 0; k < samples; k++) {
      // reduce n·k first: the angle stays small and exact
      const t = (-TAU * ((((n * k) % samples) + samples) % samples)) / samples;
      const cs = Math.cos(t);
      const sn = Math.sin(t);
      re += values[k].re * cs - values[k].im * sn;
      im += values[k].re * sn + values[k].im * cs;
    }
    const s = 1 / (samples * r ** n);
    out.push(cx(re * s, im * s));
  }
  return out;
}

/** Σ a_k (z − c)^k by Horner's rule. */
export function sumSeries(a: readonly Complex[], c: Complex, z: Complex, terms = a.length): Complex {
  const wr = z.re - c.re;
  const wi = z.im - c.im;
  let re = 0;
  let im = 0;
  for (let k = Math.min(terms, a.length) - 1; k >= 0; k--) {
    const t = re * wr - im * wi + a[k].re;
    im = re * wi + im * wr + a[k].im;
    re = t;
  }
  return { re, im };
}

/** An estimate of the radius of convergence from the coefficients alone: the root test, fitted over the last third of them. */
export function radiusFromCoefficients(a: readonly Complex[]): number {
  const pts: [number, number][] = [];
  const from = Math.floor(a.length * 0.4);
  // take the largest coefficient in each short window, so that functions of z² or z³ do not fool the fit
  const w = 6;
  for (let k = from; k + w <= a.length; k += w) {
    let best = -Infinity;
    let at = k;
    for (let j = k; j < k + w; j++) {
      const l = Math.log(abs(a[j]));
      if (l > best) {
        best = l;
        at = j;
      }
    }
    if (Number.isFinite(best)) pts.push([at, best]);
  }
  if (pts.length < 3) return Infinity;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  const slope = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const r = Math.exp(-slope);
  // An entire function's coefficients fall faster and faster: the fit keeps growing with the window.
  const last = pts.slice(-Math.ceil(n / 2));
  const tail = Math.exp(-(last[last.length - 1][1] - last[0][1]) / (last[last.length - 1][0] - last[0][0]));
  return tail > 1.25 * r && r > 3 ? Infinity : r;
}

export type SingularKind = 'pole' | 'branch' | 'essential' | 'removable';
export interface Singularity {
  z: Complex;
  kind: SingularKind;
  /** For a pole, its order. */
  order: number;
  /** The coefficient a₋₁ (0 for a branch point, which has none). */
  residue: Complex;
}

const boxAround = (c: Complex, half: number) => ({ left: c.re - half, right: c.re + half, bottom: c.im - half, top: c.im + half });

/**
 * The isolated singularities and branch points of a formula in a box. Candidates are the places
 * where some part of the formula stops being analytic (zeros of a denominator, zeros and poles
 * under a logarithm or a root, poles of any part); each is then judged by the whole function:
 * does it come back to its value after a small circle, and what does its Laurent series look like?
 */
export function singularities(f: Formula, box: { left: number; right: number; bottom: number; top: number }, limit = 40): Singularity[] {
  if (!f.analytic) return [];
  const candidates: Complex[] = [];
  const near = 1e-7 * Math.max(box.right - box.left, box.top - box.bottom);
  const take = (list: readonly { z: Complex; order: number }[], keep: (order: number) => boolean) => {
    for (const p of list) if (keep(p.order) && candidates.length < 4 * limit && !candidates.some((q) => abs(sub(q, p.z)) < near)) candidates.push(p.z);
  };
  const sub1 = (e: Expr, add1 = 0): Formula => {
    const g: Expr = add1 === 0 ? e : { k: 'add', a: { k: 'pow', a: e, b: { k: 'num', v: 2 } }, b: { k: 'num', v: add1 } };
    const program = compileProgram(g, f.program.params);
    return { source: '', expr: g, program, text: '', analytic: true, at: runProgram(program) };
  };
  const scan = (e: Expr, add1: number, keep: (order: number) => boolean) => {
    const g = sub1(e, add1);
    if (g.program.steps.every((s) => s.op !== 'z')) return;
    take(findSpecialPoints(g, box, { cells: 28, limit }), keep);
  };
  const any = () => true;
  const zero = (o: number) => o > 0;
  const walk = (e: Expr) => {
    if (e.k === 'num' || e.k === 'const' || e.k === 'var') return;
    if (e.k === 'fn') {
      if (e.f === 'ln' || e.f === 'log10' || e.f === 'sqrt' || e.f === 'cbrt') scan(e.a, 0, any);
      else if (e.f === 'asin' || e.f === 'acos') scan(e.a, -1, any);
      else if (e.f === 'atan') scan(e.a, 1, any);
      else if (['tan', 'sec', 'csc', 'cot', 'tanh', 'gamma', 'psi'].includes(e.f)) scan(e, 0, (o) => o < 0);
      walk(e.a);
      return;
    }
    walk(e.a);
    if (e.k === 'neg') return;
    walk(e.b);
    if (e.k === 'div') scan(e.b, 0, zero);
    if (e.k === 'pow') {
      const p = e.b.k === 'neg' && e.b.a.k === 'num' ? -e.b.a.v : e.b.k === 'num' ? e.b.v : NaN;
      if (Number.isInteger(p)) {
        if (p < 0) scan(e.a, 0, zero);
      } else if (!(e.a.k === 'const' && e.a.n === 'e')) scan(e.a, 0, any);
    }
  };
  walk(f.expr);
  const out: Singularity[] = [];
  for (const z of candidates) {
    const gap = Math.min(...candidates.filter((q) => q !== z).map((q) => abs(sub(q, z))), box.right - box.left);
    const s = classify(f.at, z, 0.3 * gap);
    if (s) out.push(s);
    if (out.length >= limit) break;
  }
  return out;
}

/** What sort of singularity f has at z, judged on circles of radius up to r. Null when f is analytic there after all. */
export function classify(f: At, z: Complex, r: number): Singularity | null {
  // Walk once round: a function that does not return to its value has a branch point.
  const steps = 720;
  let largest = 0;
  let scaleOf = 1e-300;
  const ring = circle(z, r, steps).map((p) => f(p.re, p.im));
  for (const v of ring) scaleOf = Math.max(scaleOf, abs(v));
  const typical = ring.reduce((s, v, k) => s + abs(sub(v, ring[(k + 1) % steps])), 0) / steps;
  for (let k = 0; k < steps; k++) largest = Math.max(largest, abs(sub(ring[k], ring[(k + 1) % steps])));
  if (!Number.isFinite(scaleOf)) return null;
  if (largest > 25 * typical && largest > 1e-6 * scaleOf) {
    // a single large jump that survives a finer circle is a cut; a steep pole is not
    const at = ring.findIndex((v, k) => abs(sub(v, ring[(k + 1) % steps])) === largest);
    let [a, b] = [(TAU * at) / steps, (TAU * (at + 1)) / steps];
    const value = (t: number) => {
      const p = polar(r, t);
      return f(z.re + p.re, z.im + p.im);
    };
    for (let k = 0; k < 24; k++) {
      const m = (a + b) / 2;
      if (abs(sub(value(a), value(m))) > abs(sub(value(m), value(b)))) b = m;
      else a = m;
    }
    if (abs(sub(value(a), value(b))) > 0.3 * largest) return { z, kind: 'branch', order: 0, residue: ZERO };
  }
  // Size of the principal part on this circle, against rounding noise.
  const a = laurent(f, z, r, -40, -1, 512).map((c, k) => mul(c, cx(r ** (k - 40))));
  const noise = 1e-10 * scaleOf;
  const residue = scale(a[39], r);
  let order = 0;
  for (let n = 1; n <= 40; n++) if (abs(a[40 - n]) > noise) order = n;
  if (order === 0) return { z, kind: 'removable', order: 0, residue: ZERO };
  // The terms of an essential singularity shrink on a circle this wide; shrink the circle and more of them appear.
  const small = r / 8;
  const v = circle(z, small, 512).map((p) => abs(f(p.re, p.im)));
  const s2 = Math.max(...v);
  const finer = Number.isFinite(s2) ? laurent(f, z, small, -40, -1, 512).map((c, k) => abs(c) * small ** (k - 40)) : [Infinity];
  let order2 = 0;
  finer.forEach((c, k) => {
    if (c > 1e-10 * s2 || c === Infinity) order2 = Math.max(order2, 40 - k);
  });
  if (order2 > order || order > 30) return { z, kind: 'essential', order: 0, residue };
  return { z, kind: 'pole', order, residue };
}

/** Distance from c to the nearest singularity that is not removable. */
export function radiusFromSingularities(list: readonly Singularity[], c: Complex): number {
  return Math.min(Infinity, ...list.filter((s) => s.kind !== 'removable').map((s) => abs(sub(s.z, c))));
}

/** The residue at p, computed on a circle of radius r. */
export function residueAt(f: At, p: Complex, r: number, samples = 256): Complex {
  return laurent(f, p, r, -1, -1, samples)[0];
}

