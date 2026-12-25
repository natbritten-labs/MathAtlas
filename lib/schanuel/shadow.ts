/** How many of a few expressions are free, when they are built from free quantities x, y and z. */
import { type Expr, parse } from '@/lib/calculus/expr';

const P = 1_000_003;
const mod = (a: number) => ((a % P) + P) % P;
const inv = (a: number): number => {
  let [r, e, b] = [1, P - 2, mod(a)];
  for (; e; e = Math.floor(e / 2)) {
    if (e % 2) r = (r * b) % P;
    b = (b * b) % P;
  }
  return r;
};
/** A value mod P with its three partial derivatives. */
type Jet = [v: number, x: number, y: number, z: number];
class Bad extends Error {}

const VARS = ['x', 'y', 'z'];
export function readShape(source: string): Expr {
  const e = parse(source, VARS);
  const check = (t: Expr): void => {
    if (t.k === 'fn') throw new Error('Use only +, −, ×, ÷ and whole-number powers here');
    if (t.k === 'const') throw new Error('Use only x, y, z and whole numbers here');
    if (t.k === 'num' && !Number.isInteger(t.v)) throw new Error('Use whole numbers only');
    if (t.k === 'pow' && !(power(t.b) !== null && Math.abs(power(t.b)!) <= 6)) throw new Error('Powers must be whole numbers up to 6');
    if ('a' in t && typeof t.a === 'object') check(t.a);
    if ('b' in t && typeof t.b === 'object' && t.k !== 'pow') check(t.b);
  };
  check(e);
  if (!defined(e)) throw new Error('This divides by 0');
  return e;
}
const power = (e: Expr): number | null => (e.k === 'num' && Number.isInteger(e.v) ? e.v : e.k === 'neg' && e.a.k === 'num' ? -e.a.v : null);

function jet(e: Expr, at: readonly number[]): Jet {
  const mul = (a: Jet, b: Jet): Jet => [(a[0] * b[0]) % P, ...[1, 2, 3].map((k) => (a[0] * b[k] + a[k] * b[0]) % P)] as Jet;
  switch (e.k) {
    case 'num': return [mod(e.v), 0, 0, 0];
    case 'var': {
      const k = VARS.indexOf(e.n);
      return [at[k], +(k === 0), +(k === 1), +(k === 2)];
    }
    case 'neg': return jet(e.a, at).map((v) => mod(-v)) as Jet;
    case 'add': case 'sub': {
      const [a, b] = [jet(e.a, at), jet(e.b, at)];
      return a.map((v, k) => mod(e.k === 'add' ? v + b[k] : v - b[k])) as Jet;
    }
    case 'mul': return mul(jet(e.a, at), jet(e.b, at));
    case 'div': return mul(jet(e.a, at), one(jet(e.b, at)));
    case 'pow': {
      const n = power(e.b)!;
      let r: Jet = [1, 0, 0, 0];
      const b = n < 0 ? one(jet(e.a, at)) : jet(e.a, at);
      for (let k = 0; k < Math.abs(n); k++) r = mul(r, b);
      return r;
    }
    default: throw new Bad();
  }
  function one(b: Jet): Jet {
    if (!b[0]) throw new Bad();
    const i = inv(b[0]);
    const i2 = mod(-((i * i) % P));
    return [i, ...[1, 2, 3].map((k) => (b[k] * i2) % P)] as Jet;
  }
}

function reduce(rows: number[][]): { rank: number; rows: number[][]; pivots: number[] } {
  const m = rows.map((r) => [...r]);
  const pivots: number[] = [];
  let rank = 0;
  for (let c = 0; c < (m[0]?.length ?? 0) && rank < m.length; c++) {
    const p = m.findIndex((r, i) => i >= rank && r[c]);
    if (p < 0) continue;
    [m[rank], m[p]] = [m[p], m[rank]];
    const i = inv(m[rank][c]);
    m[rank] = m[rank].map((v) => (v * i) % P);
    m.forEach((r, k) => {
      if (k === rank || !r[c]) return;
      const f = r[c];
      for (let j = c; j < r.length; j++) r[j] = mod(r[j] - ((f * m[rank][j]) % P));
    });
    pivots.push(c);
    rank++;
  }
  return { rank, rows: m, pivots };
}

/** Repeatable "random" points. */
function* spots(): Generator<number[]> {
  let s = 12345;
  const next = () => (s = (s * 48271) % 2147483647) % P;
  for (;;) yield [next(), next(), next()];
}

/** Whether the expression has a value at some general point. */
function defined(e: Expr): boolean {
  let tried = 0;
  for (const at of spots()) {
    if (tried++ > 12) return false;
    try {
      jet(e, at);
      return true;
    } catch (x) {
      if (!(x instanceof Bad)) throw x;
    }
  }
  return false;
}

/** The largest number of the expressions linked by no polynomial: the rank of their derivatives at a general point. */
export function freeCount(shapes: readonly Expr[]): number {
  let [best, tried] = [0, 0];
  for (const at of spots()) {
    if (tried++ > 12) break;
    try {
      best = Math.max(best, reduce(shapes.map((e) => jet(e, at).slice(1))).rank);
    } catch (e) {
      if (!(e instanceof Bad)) throw e;
    }
  }
  return best;
}

export interface Link {
  /** Exponents of each expression, and a small whole coefficient. */
  terms: { powers: number[]; c: number }[];
}
/** The lowest-degree polynomial link between the expressions, up to the given degree, with small coefficients, or null. */
export function findLink(shapes: readonly Expr[], maxDegree = 4): Link | null {
  const n = shapes.length;
  for (let degree = 1; degree <= maxDegree; degree++) {
    const monos: number[][] = [];
    const grow = (k: number, left: number, p: number[]) => {
      if (k === n) monos.push(p);
      else for (let v = 0; v <= left; v++) grow(k + 1, left - v, [...p, v]);
    };
    grow(0, degree, []);
    // Simple terms last, so that they are the free columns.
    monos.sort((a, b) => b.reduce((s, v) => s + v, 0) - a.reduce((s, v) => s + v, 0));
    const rows: number[][] = [];
    let tried = 0;
    for (const at of spots()) {
      if (rows.length >= monos.length + 12 || tried++ > 400) break;
      try {
        const v = shapes.map((e) => jet(e, at)[0]);
        rows.push(monos.map((p) => p.reduce((s, k, i) => {
          let r = s;
          for (let j = 0; j < k; j++) r = (r * v[i]) % P;
          return r;
        }, 1)));
      } catch (e) {
        if (!(e instanceof Bad)) throw e;
      }
    }
    const { rows: m, pivots } = reduce(rows);
    for (let f = monos.length - 1; f >= 0; f--) {
      if (pivots.includes(f)) continue;
      const v = monos.map((_, k) => (k === f ? 1 : pivots.includes(k) ? mod(-m[pivots.indexOf(k)][f]) : 0));
      const small = lift(v);
      if (small) return { terms: small.map((c, k) => ({ powers: monos[k], c })).filter((t) => t.c) };
    }
  }
  return null;
}
/** Small whole numbers proportional to v mod P. */
function lift(v: readonly number[]): number[] | null {
  for (let s = 1; s <= 360; s++) {
    const w = v.map((x) => {
      const y = (x * s) % P;
      return y > P / 2 ? y - P : y;
    });
    if (w.every((x) => Math.abs(x) <= 360)) {
      const lead = w.find((x) => x)!;
      return lead < 0 ? w.map((x) => -x + 0) : w;
    }
  }
  return null;
}
export function linkText(l: Link, names: readonly string[]): string {
  return `${l.terms.map(({ powers, c }, i) => {
    const body = powers.map((p, k) => (p ? `${names[k]}${p > 1 ? `^${p}` : ''}` : '')).join('');
    const size = Math.abs(c) === 1 && body ? '' : Math.abs(c);
    return `${c < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${size}${body}`;
  }).join('')} = 0`;
}

export function valueAt(e: Expr, at: readonly number[]): number {
  switch (e.k) {
    case 'num': return e.v;
    case 'var': return at[VARS.indexOf(e.n)];
    case 'neg': return -valueAt(e.a, at);
    case 'add': return valueAt(e.a, at) + valueAt(e.b, at);
    case 'sub': return valueAt(e.a, at) - valueAt(e.b, at);
    case 'mul': return valueAt(e.a, at) * valueAt(e.b, at);
    case 'div': return valueAt(e.a, at) / valueAt(e.b, at);
    case 'pow': return valueAt(e.a, at) ** power(e.b)!;
    default: return NaN;
  }
}
