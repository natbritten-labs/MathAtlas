import { binomial, factorial, fadd, fdiv, fmul, frac, fsub, type Frac } from './exact';
import type { Poly } from './poly';
import { roots } from './poly';
import { guessRecurrence, type Outcome } from './series';

/**
 * Formulas in n and k with C( , ), factorials and exact fractions, such as (−1)^k C(n, k) / (k + 1).
 * Parsed by hand: nothing the reader types is ever run as code.
 */
type Node =
  | { t: 'num'; v: bigint }
  | { t: 'var'; v: 'n' | 'k' }
  | { t: 'op'; op: '+' | '-' | '*' | '/' | '^' | 'C'; a: Node; b: Node }
  | { t: 'neg'; a: Node }
  | { t: 'fact'; a: Node };

export type Summand = Node;

export function readSummand(text: string): Outcome<Summand> {
  const s = text.replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/\s+/g, '');
  let i = 0;
  const fail = (m: string): never => {
    throw new SyntaxError(m);
  };
  const sum = (): Node => {
    let a = product();
    while (s[i] === '+' || s[i] === '-') {
      const op = s[i++] as '+' | '-';
      a = { t: 'op', op, a, b: product() };
    }
    return a;
  };
  const product = (): Node => {
    let a = signed();
    for (;;) {
      if (s[i] === '*' || s[i] === '/') {
        const op = s[i++] as '*' | '/';
        a = { t: 'op', op, a, b: signed() };
      } else if (i < s.length && /[0-9nkC(]/.test(s[i])) a = { t: 'op', op: '*', a, b: power() };
      else return a;
    }
  };
  const signed = (): Node => (s[i] === '-' ? (i++, { t: 'neg', a: signed() }) : power());
  const power = (): Node => {
    let a = atom();
    while (s[i] === '!') {
      i++;
      a = { t: 'fact', a };
    }
    if (s[i] === '^') {
      i++;
      return { t: 'op', op: '^', a, b: signed() };
    }
    return a;
  };
  const atom = (): Node => {
    if (i >= s.length) return fail('the formula stops too soon');
    const c = s[i];
    if (/[0-9]/.test(c)) {
      const m = /^\d+/.exec(s.slice(i))![0];
      if (m.length > 6) fail('numbers may have at most six digits');
      i += m.length;
      return { t: 'num', v: BigInt(m) };
    }
    if (c === 'n' || c === 'k') {
      i++;
      return { t: 'var', v: c };
    }
    if (c === 'C') {
      i++;
      if (s[i++] !== '(') fail('write C(top, bottom)');
      const a = sum();
      if (s[i++] !== ',') fail('C needs two entries with a comma between them');
      const b = sum();
      if (s[i++] !== ')') fail('a bracket is not closed');
      return { t: 'op', op: 'C', a, b };
    }
    if (c === '(') {
      i++;
      const a = sum();
      if (s[i++] !== ')') fail('a bracket is not closed');
      return a;
    }
    return fail(`“${c}” does not fit here`);
  };
  try {
    if (!s) return { ok: false, error: 'type a formula in n and k, such as C(n,k)^2' };
    if (s.length > 80) return { ok: false, error: 'the formula is too long' };
    const v = sum();
    if (i < s.length) fail(`“${s[i]}” does not fit here`);
    return { ok: true, value: v };
  } catch (e) {
    return { ok: false, error: e instanceof SyntaxError ? e.message : 'the formula cannot be read' };
  }
}

const whole = (f: Frac, what: string): number => {
  if (f.d !== BigInt(1)) throw new RangeError(`${what} must be a whole number`);
  const v = Number(f.n);
  if (Math.abs(v) > 400) throw new RangeError(`${what} gets too large`);
  return v;
};

export function valueAt(e: Summand, n: number, k: number): Frac {
  if (e.t === 'num') return frac(e.v);
  if (e.t === 'var') return frac(e.v === 'n' ? n : k);
  const a = valueAt(e.a, n, k);
  if (e.t === 'neg') return frac(-a.n, a.d);
  if (e.t === 'fact') {
    const v = whole(a, 'a factorial');
    if (v < 0) throw new RangeError('a factorial of a negative number');
    return frac(factorial(v));
  }
  const b = valueAt(e.b, n, k);
  switch (e.op) {
    case '+': return fadd(a, b);
    case '-': return fsub(a, b);
    case '*': return fmul(a, b);
    case '/':
      if (b.n === BigInt(0)) throw new RangeError(`division by zero at n = ${n}, k = ${k}`);
      return fdiv(a, b);
    case 'C': {
      const [top, bottom] = [whole(a, 'the top of C'), whole(b, 'the bottom of C')];
      if (top < 0) throw new RangeError('the top of C is negative');
      return frac(binomial(top, bottom));
    }
    default: {
      const v = whole(b, 'a power');
      if (v < 0 && a.n === BigInt(0)) throw new RangeError(`division by zero at n = ${n}, k = ${k}`);
      const p = BigInt(Math.abs(v));
      return v >= 0 ? frac(a.n ** p, a.d ** p) : frac(a.d ** p, a.n ** p);
    }
  }
}

/** The sums over k from 0 to n, for n = 0, …, most − 1. */
export function sums(e: Summand, most: number): Outcome<Frac[]> {
  try {
    return {
      ok: true,
      value: Array.from({ length: most }, (_, n) => {
        let s = frac(0);
        for (let k = 0; k <= n; k++) s = fadd(s, valueAt(e, n, k));
        return s;
      }),
    };
  } catch (err) {
    return { ok: false, error: err instanceof RangeError ? err.message : 'the sum cannot be worked out' };
  }
}

export interface Verdict {
  /** Σ q_i(n) a(n + i) = 0, found in the terms. */
  recurrence: Poly[] | null;
  /** A closed form that agrees with every term, or null. */
  closed: string | null;
}

/** Look for a recurrence in the sums, and for a closed form when each term is a fixed multiple of the one before. */
export function detect(a: readonly Frac[]): Verdict {
  if (a.every((v) => v.n === BigInt(0))) return { recurrence: null, closed: '0' };
  // Later terms may all be zero, as in the alternating sum: then the first term is the whole story.
  if (a.slice(1).every((v) => v.n === BigInt(0))) return { recurrence: null, closed: `${a[0].n} for n = 0, and 0 after that` };
  const lcm = a.reduce((l, v) => {
    const g = frac(l, v.d);
    return l * g.d;
  }, BigInt(1));
  const scaled = lcm.toString().length > 60 ? null : a.map((v) => (v.n * lcm) / v.d);
  const recurrence = scaled && (guessRecurrence(scaled, 1, 3) ?? guessRecurrence(scaled, 3, 3));
  if (!recurrence) return { recurrence: null, closed: null };
  return { recurrence, closed: recurrence.length === 2 ? product(recurrence, a) : null };
}

const same = (x: Frac, y: Frac) => x.n === y.n && x.d === y.d;

/** Try the usual building blocks: constants, powers, small polynomials and binomials, tested against every term. */
function product([q0, q1]: Poly[], a: readonly Frac[]): string | null {
  const blocks: { name: string; f: (n: number) => bigint }[] = [
    { name: '', f: () => BigInt(1) },
    { name: 'C(2n, n)', f: (n) => binomial(2 * n, n) },
    { name: 'C(3n, n)', f: (n) => binomial(3 * n, n) },
    { name: 'C(2n + 1, n)', f: (n) => binomial(2 * n + 1, n) },
    { name: 'C(2n, n + 1)', f: (n) => binomial(2 * n, n + 1) },
    { name: 'C(3n, n) C(2n, n)', f: (n) => binomial(3 * n, n) * binomial(2 * n, n) },
    { name: 'n!', f: (n) => factorial(n) },
  ];
  const lead = (p: Poly) => p[p.length - 1];
  const start = Math.max(1, a.findIndex((v) => v.n !== BigInt(0)));
  if (roots(q1).some(([x, y]) => y === 0 && x > start && Number.isInteger(x))) return null;
  for (const { name, f } of blocks) {
    // What is left after dividing by the block should be c · bⁿ · u(n) / v(n) with small u and v.
    const rest = a.map((v, n) => (f(n) === BigInt(0) ? null : fdiv(v, frac(f(n)))));
    const growth = q0.length === q1.length ? frac(-lead(q0), lead(q1)) : null;
    const blockGrowth: Record<string, Frac> = { '': frac(1), 'C(2n, n)': frac(4), 'C(3n, n)': frac(27, 4), 'C(2n + 1, n)': frac(4), 'C(2n, n + 1)': frac(4), 'C(3n, n) C(2n, n)': frac(27) };
    const b = name === 'n!' ? frac(1) : growth && fdiv(growth, blockGrowth[name]);
    if (!b || b.n === BigInt(0)) continue;
    const flat = rest.map((v, n) => v && fdiv(v, frac(b.n ** BigInt(n), b.d ** BigInt(n))));
    for (const [u, un] of FACTORS) for (const [v, vn] of FACTORS) {
      if (u !== FACTORS[0][0] && v !== FACTORS[0][0] && un === vn) continue;
      const values = flat.map((x, n) => (x === null || u(n) === BigInt(0) ? undefined : fdiv(fmul(x, frac(v(n) || BigInt(1))), frac(u(n)))));
      const c = values.find((x, n) => x !== undefined && n >= start);
      if (!c) continue;
      const fits = a.every((x, n) => v(n) !== BigInt(0) && same(x, fdiv(fmul(fmul(c, frac(f(n) * u(n))), frac(b.n ** BigInt(n), b.d ** BigInt(n))), frac(v(n)))));
      if (!fits) continue;
      const top = [c.n === BigInt(1) ? '' : c.n === -BigInt(1) ? '−' : `${c.n}`.replace('-', '−'), un, b.n === BigInt(1) ? '' : `${b.n < BigInt(0) || b.n > BigInt(9) ? `(${`${b.n}`.replace('-', '−')})` : b.n}^{n}`, name].filter(Boolean);
      const bottom = [c.d === BigInt(1) ? '' : `${c.d}`, vn, b.d === BigInt(1) ? '' : `${b.d}^{n}`].filter(Boolean);
      const text = top.length && !(top.length === 1 && top[0] === '−') ? top.join(' ') : `${top[0] ?? ''}1`;
      return bottom.length ? `${text} / ${bottom.length > 1 ? `(${bottom.join(' ')})` : bottom[0]}` : text;
    }
  }
  return null;
}

const FACTORS: [(n: number) => bigint, string][] = [
  [() => BigInt(1), ''],
  [(n) => BigInt(n), 'n'],
  [(n) => BigInt(n + 1), '(n + 1)'],
  [(n) => BigInt(n + 2), '(n + 2)'],
  [(n) => BigInt(2 * n + 1), '(2n + 1)'],
  [(n) => BigInt(n * (n + 1)), 'n (n + 1)'],
  [(n) => BigInt((n + 1) * (n + 2)), '(n + 1) (n + 2)'],
  [(n) => BigInt(n * (n + 1) * (2 * n + 1)), 'n (n + 1) (2n + 1)'],
  [(n) => BigInt(n * n * (n + 1) * (n + 1)), 'n^{2} (n + 1)^{2}'],
];
