/** An equation typed by the reader: u_t or u_tt equal to a formula in u, its slopes, x and t. It is checked, judged, and run on a ring of points. */
import { compile3, dependsOn, diff, tryParse, type Expr } from '@/lib/calculus/expr';

/** Names inside the formula: u, its first four slopes, x and t. */
const SLOPES = ['u', 'p', 'q', 'r', 's'] as const;
const NAMES = [...SLOPES, 'x', 't'];
export interface Typed {
  source: string;
  order: 1 | 2;
  /** Highest slope that occurs. */
  highest: number;
  f: (v: Float64Array) => number;
  /** How fast the right side changes with u and with each slope. */
  parts: ((v: Float64Array) => number)[];
}
/** Turns an expression over seven names into a function of one array, whatever compile function the algebra offers. */
function compile(e: Expr): (v: Float64Array) => number {
  switch (e.k) {
    case 'num': {
      const c = e.v;
      return () => c;
    }
    case 'const': {
      const c = e.n === 'e' ? Math.E : Math.PI;
      return () => c;
    }
    case 'var': {
      const i = NAMES.indexOf(e.n);
      return (v) => v[i];
    }
    case 'neg': {
      const a = compile(e.a);
      return (v) => -a(v);
    }
    case 'fn': {
      const a = compile(e.a);
      const g = compile3({ k: 'fn', f: e.f, a: { k: 'var', n: 'x' } });
      return (v) => g(a(v), 0, 0);
    }
    case 'pow': {
      const a = compile(e.a);
      if (e.b.k === 'num' && Number.isInteger(e.b.v) && e.b.v > 0 && e.b.v < 9) {
        const n = e.b.v;
        return (v) => {
          const x = a(v);
          let y = x;
          for (let i = 1; i < n; i++) y *= x;
          return y;
        };
      }
      const b = compile(e.b);
      return (v) => a(v) ** b(v);
    }
    default: {
      const [a, b] = [compile(e.a), compile(e.b)];
      if (e.k === 'add') return (v) => a(v) + b(v);
      if (e.k === 'sub') return (v) => a(v) - b(v);
      if (e.k === 'mul') return (v) => a(v) * b(v);
      return (v) => a(v) / b(v);
    }
  }
}
export function readEquation(source: string, order: 1 | 2): { value: Typed; error: null } | { value: null; error: string } {
  if (source.length > 160) return { value: null, error: 'That is too long: 160 characters at most.' };
  if (/u_?x{5,}/.test(source)) return { value: null, error: 'Four x-derivatives at most, please.' };
  // Longer names first, so that uxx is not read as ux times x.
  const plain = source
    .replace(/∂/g, '')
    .replace(/u_?\{?xxxx\}?(?![a-z])/g, '(s)')
    .replace(/u_?\{?xxx\}?(?![a-z])/g, '(r)')
    .replace(/u_?\{?xx\}?(?![a-z])/g, '(q)')
    .replace(/u_?\{?x\}?(?![a-z])/g, '(p)');
  if (/[pqrs]/.test(source.replace(/a?sinh?|a?cosh?|exp|sqrt|sec|csc|abs|sign?|sgn|pi/g, ''))) return { value: null, error: 'Use u, ux, uxx, uxxx, uxxxx, x and t.' };
  if (/u_?t/.test(plain)) return { value: null, error: 'Write only the right-hand side, without u_t.' };
  const r = tryParse(plain, NAMES);
  if (r.error !== null) return { value: null, error: r.error.replace(/“([pqrs])”/, (_, c: string) => `“u${'x'.repeat(SLOPES.indexOf(c as 'p'))}”`) };
  let highest = 0;
  SLOPES.forEach((n, i) => dependsOn(r.expr, n) && (highest = i));
  try {
    const f = compile(r.expr);
    const parts = SLOPES.map((n) => compile(diff(r.expr, n)));
    const v = new Float64Array([0.3, 0.2, -0.1, 0.1, 0.1, 0.5, 0.1]);
    if (!Number.isFinite(f(v)) || !parts.every((g) => Number.isFinite(g(v)))) return { value: null, error: 'That formula has no value at ordinary heights such as u = 0.3.' };
    return { value: { source, order, highest, f, parts }, error: null };
  } catch {
    return { value: null, error: 'That formula could not be worked out.' };
  }
}

export type Verdict = 'fine' | 'ill-posed' | 'plain';
/**
 * What the highest derivative says about ripples that are very short, at the present heights. With first order in time, ripples of wavenumber k grow at the rate
 * Re(f_u − f_q k² + f_s k⁴): if the highest even part has the wrong sign, shorter ripples always grow faster, and the problem is ill-posed. In second order the same
 * holds for −f_q k² + f_s k⁴, and odd derivatives (from the third, or the first without a second) spoil it too.
 */
export function judge(e: Typed, samples: readonly Float64Array[]): Verdict {
  if (e.highest === 0) return 'plain';
  const worst = (i: number, sign: number) => Math.max(...samples.map((v) => sign * e.parts[i](v)));
  const some = (i: number) => samples.some((v) => Math.abs(e.parts[i](v)) > 1e-9);
  if (e.order === 2) {
    if (some(4)) return worst(4, 1) > 1e-9 ? 'ill-posed' : 'fine';
    if (some(3)) return 'ill-posed';
    if (some(2)) return worst(2, -1) > 1e-9 ? 'ill-posed' : 'fine';
    return some(1) ? 'ill-posed' : 'fine';
  }
  if (some(4)) return worst(4, 1) > 1e-9 ? 'ill-posed' : 'fine';
  if (some(2)) return worst(2, -1) > 1e-9 ? 'ill-posed' : 'fine';
  return 'fine';
}

export interface Run {
  u: Float64Array;
  /** Speeds, for equations of second order in time. */
  w: Float64Array;
  time: number;
  /** Points are h = length/n apart on a ring centred on 0. */
  length: number;
  gone: 'blow-up' | 'too stiff' | null;
}
export const RING = 20;
export const newRun = (u: ArrayLike<number>): Run => ({ u: Float64Array.from(u), w: new Float64Array(u.length), time: 0, length: RING, gone: null });

function slopesAt(u: Float64Array, i: number, h: number, v: Float64Array) {
  const n = u.length;
  const at = (k: number) => u[(i + k + n) % n];
  const [a, b, c, d, e] = [at(-2), at(-1), u[i], at(1), at(2)];
  v[0] = c;
  v[1] = (d - b) / (2 * h);
  v[2] = (d - 2 * c + b) / (h * h);
  v[3] = (e - 2 * d + 2 * b - a) / (2 * h ** 3);
  v[4] = (e - 4 * d + 6 * c - 4 * b + a) / h ** 4;
}
/** The numbers that the formula sees at every point, or at every `skip`-th. */
export function samplesOf(r: Run, skip = 8): Float64Array[] {
  const h = r.length / r.u.length;
  const out: Float64Array[] = [];
  for (let i = 0; i < r.u.length; i += skip) {
    const v = new Float64Array(7);
    slopesAt(r.u, i, h, v);
    v[5] = i * h - r.length / 2;
    v[6] = r.time;
    out.push(v);
  }
  return out;
}
/** The longest step that the formula allows here, for Runge and Kutta's method, whose region of stability reaches 2.7 along both axes. */
export function safeStep(e: Typed, r: Run): number {
  const h = r.length / r.u.length;
  let most = 0;
  for (const v of samplesOf(r, 2)) {
    const g = e.parts.map((p) => Math.abs(p(v)));
    const size = g[0] + g[1] / h + (4 * g[2]) / (h * h) + (2.6 * g[3]) / h ** 3 + (16 * g[4]) / h ** 4;
    most = Math.max(most, e.order === 2 ? Math.sqrt(size) : size);
  }
  return Math.min(0.02, 2.2 / Math.max(1e-9, most));
}
/** Goes on for `span` of time or `work` steps, whichever ends first. */
export function advance(e: Typed, r: Run, span: number, work = 400): void {
  if (r.gone) return;
  const n = r.u.length;
  const h = r.length / n;
  const v = new Float64Array(7);
  const right = (u: Float64Array, t: number) => {
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      slopesAt(u, i, h, v);
      v[5] = i * h - r.length / 2;
      v[6] = t;
      out[i] = e.f(v);
    }
    return out;
  };
  const end = r.time + span;
  const plus = (a: Float64Array, b: Float64Array, f: number) => a.map((x, i) => x + f * b[i]);
  for (let s = 0; s < work && r.time < end - 1e-12; s++) {
    const dt = Math.min(end - r.time, safeStep(e, r));
    if (!(dt > 1e-9)) {
      r.gone = Math.max(...r.u.map(Math.abs)) > 100 ? 'blow-up' : 'too stiff';
      return;
    }
    let [u, w]: Float64Array[] = [r.u, r.w];
    if (e.order === 1) {
      const a = right(u, r.time);
      const b = right(plus(u, a, dt / 2), r.time + dt / 2);
      const c = right(plus(u, b, dt / 2), r.time + dt / 2);
      const d = right(plus(u, c, dt), r.time + dt);
      u = u.map((x, i) => x + (dt / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
    } else {
      const a = right(u, r.time);
      const b = right(plus(u, w, dt / 2), r.time + dt / 2);
      const c = right(
        u.map((x, i) => x + (dt / 2) * w[i] + ((dt * dt) / 4) * a[i]),
        r.time + dt / 2,
      );
      const d = right(
        u.map((x, i) => x + dt * w[i] + ((dt * dt) / 2) * b[i]),
        r.time + dt,
      );
      u = u.map((x, i) => x + dt * w[i] + ((dt * dt) / 6) * (a[i] + b[i] + c[i]));
      w = w.map((x, i) => x + (dt / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
    }
    if (!u.every((x) => Math.abs(x) < 1e4)) {
      r.gone = 'blow-up';
      return;
    }
    r.u = u;
    r.w = w;
    r.time += dt;
  }
}

/**
 * Reads a law out of a film (Rudy, Brunton, Proctor and Kutz 2017): at many points the change u_t is written as a mixture of u, u_x, u_xx, u_xxx and uu_x, by least squares, and
 * then terms that explain little are struck out one at a time.
 */
export const TERMS = ['u', 'u_x', 'u_xx', 'u_xxx', 'u u_x'] as const;
export function findLaw(film: readonly ArrayLike<number>[], dt: number, h: number, threshold = 0.04): { amounts: number[]; left: number } {
  const n = film[0].length;
  const rows: number[][] = [];
  for (let f = 2; f < film.length - 2; f++)
    for (let i = 0; i < n; i++) {
      const at = (k: number) => film[f][(i + k + 4 * n) % n];
      const u = at(0);
      // Fourth-order differences in space and time.
      const x = (8 * (at(1) - at(-1)) - (at(2) - at(-2))) / (12 * h);
      const xx = (16 * (at(1) + at(-1)) - (at(2) + at(-2)) - 30 * u) / (12 * h * h);
      const xxx = (-13 * (at(1) - at(-1)) + 8 * (at(2) - at(-2)) - (at(3) - at(-3))) / (8 * h ** 3);
      const t = (8 * (film[f + 1][i] - film[f - 1][i]) - (film[f + 2][i] - film[f - 2][i])) / (12 * dt);
      rows.push([u, x, xx, xxx, u * x, t]);
    }
  const size = TERMS.map((_, c) => Math.sqrt(rows.reduce((s, r) => s + r[c] * r[c], 0) / rows.length) || 1);
  const target = Math.sqrt(rows.reduce((s, r) => s + r[5] * r[5], 0) / rows.length) || 1;
  const gram = Array.from({ length: 6 }, (_, a) => Array.from({ length: 6 }, (_, b) => rows.reduce((s, r) => s + (r[a] / (a < 5 ? size[a] : target)) * (r[b] / (b < 5 ? size[b] : target)), 0) / rows.length));
  const fit = (use: number[]) => {
    const m = use.map((a) => [...use.map((b) => gram[a][b] + (a === b ? 1e-10 : 0)), gram[a][5]]);
    for (let i = 0; i < m.length; i++)
      for (let r = 0; r < m.length; r++) {
        if (r === i) continue;
        const g = m[r][i] / m[i][i];
        for (let c = i; c <= m.length; c++) m[r][c] -= g * m[i][c];
      }
    const w = m.map((r, i) => r[m.length] / r[i]);
    const left = 1 - use.reduce((s, a, i) => s + w[i] * gram[a][5], 0);
    return { w, left: Math.sqrt(Math.max(0, left)) };
  };
  let use = [0, 1, 2, 3, 4];
  let best = fit(use);
  while (use.length > 1) {
    const tries = use.map((_, i) => use.filter((_, j) => j !== i)).map((u) => ({ u, r: fit(u) }));
    const next = tries.reduce((a, b) => (b.r.left < a.r.left ? b : a));
    if (next.r.left > best.left + threshold) break;
    use = next.u;
    best = next.r;
  }
  const amounts = [0, 0, 0, 0, 0];
  use.forEach((c, i) => (amounts[c] = (best.w[i] * target) / size[c]));
  return { amounts, left: best.left };
}
