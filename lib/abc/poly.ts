/**
 * Polynomials in t with exact rational coefficients, for the Mason–Stothers theorem.
 *
 * Mason–Stothers (Stothers 1981, Mason 1983/84): if a(t) + b(t) = c(t) with a, b, c coprime
 * polynomials over a field of characteristic 0, not all constant, then
 *   max(deg a, deg b, deg c) ≤ n₀(abc) − 1,
 * where n₀(f) is the number of distinct complex roots of f. Over the complex numbers n₀(f) is the
 * degree of the squarefree part f / gcd(f, f′), which is computed here exactly, with BigInt
 * fractions, so no root is ever approximated. (Numerical roots, for pictures only, come from
 * `numericRoots`.)
 *
 * A polynomial is an array of coefficients, index = power of t, with no trailing zeros; the zero
 * polynomial is []. Coefficients are fractions { n, d } with d > 0 in lowest terms.
 */
import { ONE, ZERO, abs, gcd } from './bigint';

interface Frac {
  n: bigint;
  d: bigint;
}

export type Poly = Frac[];

/** Largest degree any parsed or computed polynomial may reach, so that typing t^999999 cannot hang the page. */
export const MAX_DEGREE = 240;
/** The largest input degree the polynomial demos accept: exact gcds over Q get slow on dense inputs beyond it. */
export const MAX_INPUT_DEGREE = 16;
/** The largest degree of aⁿ + bⁿ the Fermat demo computes. */
export const MAX_FERMAT_DEGREE = 36;

function frac(n: bigint | number, d: bigint | number = 1): Frac {
  let N = typeof n === 'bigint' ? n : BigInt(n);
  let D = typeof d === 'bigint' ? d : BigInt(d);
  if (D === ZERO) throw new RangeError('division by zero');
  if (D < ZERO) {
    N = -N;
    D = -D;
  }
  const g = gcd(N, D);
  return g > ONE ? { n: N / g, d: D / g } : { n: N, d: D };
}

const F0 = { n: ZERO, d: ONE };

function fAdd(x: Frac, y: Frac): Frac {
  return frac(x.n * y.d + y.n * x.d, x.d * y.d);
}
function fSub(x: Frac, y: Frac): Frac {
  return frac(x.n * y.d - y.n * x.d, x.d * y.d);
}
function fMul(x: Frac, y: Frac): Frac {
  return frac(x.n * y.n, x.d * y.d);
}
function fDiv(x: Frac, y: Frac): Frac {
  return frac(x.n * y.d, x.d * y.n);
}
const isZero = (x: Frac) => x.n === ZERO;

function trim(p: Poly): Poly {
  let k = p.length;
  while (k > 0 && isZero(p[k - 1])) k--;
  return k === p.length ? p : p.slice(0, k);
}

/** A polynomial from integer coefficients, constant term first. */
export function fromInts(coefficients: readonly (number | bigint)[]): Poly {
  return trim(coefficients.map((c) => frac(c)));
}

export function degree(p: Poly): number {
  return p.length - 1; // −1 for the zero polynomial
}

export function add(p: Poly, q: Poly): Poly {
  const out: Poly = [];
  for (let i = 0; i < Math.max(p.length, q.length); i++) out.push(fAdd(p[i] ?? F0, q[i] ?? F0));
  return trim(out);
}

function neg(p: Poly): Poly {
  return p.map((c) => ({ n: -c.n, d: c.d }));
}

function sub(p: Poly, q: Poly): Poly {
  return add(p, neg(q));
}

function scale(p: Poly, k: Frac): Poly {
  return trim(p.map((c) => fMul(c, k)));
}

export function mul(p: Poly, q: Poly): Poly {
  if (!p.length || !q.length) return [];
  if (p.length + q.length - 2 > MAX_DEGREE) throw new RangeError(`degree above ${MAX_DEGREE}`);
  const out: Poly = new Array(p.length + q.length - 1).fill(F0);
  for (let i = 0; i < p.length; i++) {
    if (isZero(p[i])) continue;
    for (let j = 0; j < q.length; j++) out[i + j] = fAdd(out[i + j], fMul(p[i], q[j]));
  }
  return trim(out);
}

export function pow(p: Poly, e: number): Poly {
  if (!Number.isInteger(e) || e < 0) throw new RangeError('exponent must be a whole number');
  if (p.length && (p.length - 1) * e > MAX_DEGREE) throw new RangeError(`degree above ${MAX_DEGREE}`);
  let result: Poly = [frac(1)];
  let base = p;
  while (e > 0) {
    if (e & 1) result = mul(result, base);
    e >>= 1;
    if (e) base = mul(base, base);
  }
  return result;
}

export function derivative(p: Poly): Poly {
  return trim(p.slice(1).map((c, i) => fMul(c, frac(i + 1))));
}

/** Quotient and remainder of p by q (q ≠ 0). */
export function divmod(p: Poly, q: Poly): { quotient: Poly; remainder: Poly } {
  if (!q.length) throw new RangeError('division by the zero polynomial');
  let r = p.slice();
  const dq = degree(q);
  const lead = q[dq];
  const quotient: Poly = new Array(Math.max(0, degree(p) - dq + 1)).fill(F0);
  while (r.length && degree(r) >= dq) {
    const k = degree(r) - dq;
    const coeff = fDiv(r[degree(r)], lead);
    quotient[k] = coeff;
    const next = r.slice();
    for (let i = 0; i <= dq; i++) next[i + k] = fSub(next[i + k], fMul(coeff, q[i]));
    next.length = degree(r); // the leading term cancels exactly
    r = trim(next);
  }
  return { quotient: trim(quotient), remainder: r };
}

function monic(p: Poly): Poly {
  if (!p.length) return p;
  return scale(p, fDiv(frac(1), p[p.length - 1]));
}

/** The monic gcd (gcd(0, 0) = 0). */
export function polyGcd(p: Poly, q: Poly): Poly {
  let a = p;
  let b = q;
  while (b.length) {
    const { remainder } = divmod(a, b);
    a = b;
    // Keeping the remainders monic stops the fractions from growing without bound.
    b = remainder.length ? monic(remainder) : remainder;
  }
  return monic(a);
}

export function equal(p: Poly, q: Poly): boolean {
  return p.length === q.length && p.every((c, i) => c.n === q[i].n && c.d === q[i].d);
}

/** The squarefree part f / gcd(f, f′): the product of (t − r) over the distinct roots r, times a constant. */
function squarefreePart(f: Poly): Poly {
  if (degree(f) <= 0) return f.length ? [frac(1)] : [];
  return divmod(f, polyGcd(f, derivative(f))).quotient;
}

/** n₀(f): the number of distinct complex roots of a non-zero f. */
export function distinctRoots(f: Poly): number {
  if (degree(f) <= 0) return 0;
  return degree(squarefreePart(f));
}

/**
 * Yun's squarefree decomposition: f = lc · ∏ factors[i]^(i+1), each factor monic and squarefree and
 * the factors pairwise coprime. factors[i] collects the roots of multiplicity exactly i + 1.
 */
export function squarefreeDecomposition(f: Poly): Poly[] {
  if (degree(f) <= 0) return [];
  const out: Poly[] = [];
  const fp = derivative(f);
  const a = polyGcd(f, fp);
  let b = divmod(f, a).quotient;
  let c = divmod(fp, a).quotient;
  let d = sub(c, derivative(b));
  while (degree(b) > 0) {
    const g = polyGcd(b, d);
    out.push(g);
    b = divmod(b, g).quotient;
    c = divmod(d, g).quotient;
    d = sub(c, derivative(b));
  }
  // Drop trailing constant factors (multiplicities that do not occur at the end).
  while (out.length && degree(out[out.length - 1]) <= 0) out.pop();
  return out.map(monic);
}

/** Roots grouped by multiplicity: [{ multiplicity, count }] with count > 0. */
export function rootMultiplicities(f: Poly): { multiplicity: number; count: number }[] {
  return squarefreeDecomposition(f)
    .map((g, i) => ({ multiplicity: i + 1, count: Math.max(0, degree(g)) }))
    .filter((r) => r.count > 0);
}

/** f is a perfect n-th power over the complex numbers exactly when every root multiplicity is a multiple of n. */
export function isNthPowerOverC(f: Poly, n: number): boolean {
  if (degree(f) <= 0) return f.length > 0;
  return rootMultiplicities(f).every((r) => r.multiplicity % n === 0);
}

// ————— Text —————

function fracText(x: Frac): string {
  return x.d === ONE ? x.n.toString() : `${x.n}/${x.d}`;
}

const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function sup(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUPS[Number(d)])
    .join('');
}

/** “t⁶ + 6t⁴ + 9t²” style text, highest power first. */
export function format(p: Poly, variable = 't'): string {
  if (!p.length) return '0';
  const parts: string[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i];
    if (isZero(c)) continue;
    const negative = c.n < ZERO;
    const a = { n: abs(c.n), d: c.d };
    const one = a.n === ONE && a.d === ONE;
    let body: string;
    if (i === 0) body = fracText(a);
    else {
      const v = i === 1 ? variable : `${variable}${sup(i)}`;
      body = one ? v : a.d === ONE ? `${a.n}${v}` : `(${fracText(a)})${v}`;
    }
    if (!parts.length) parts.push(negative ? `−${body}` : body);
    else parts.push(negative ? `− ${body}` : `+ ${body}`);
  }
  return parts.join(' ');
}

// ————— Parsing —————

export type ParseResult = { ok: true; poly: Poly } | { ok: false; error: string };

type Token = { kind: 'num'; value: bigint } | { kind: 'var' } | { kind: 'op'; value: string };

function tokenize(input: string): Token[] {
  const s = input
    .replace(/[−–]/g, '-')
    .replace(/[·×]/g, '*')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\*\*/g, '^');
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
    } else if (/\d/.test(ch)) {
      let j = i;
      while (j < s.length && /\d/.test(s[j])) j++;
      if (j - i > 30) throw new SyntaxError('number too long');
      out.push({ kind: 'num', value: BigInt(s.slice(i, j)) });
      i = j;
    } else if (ch === 't' || ch === 'x' || ch === 'T' || ch === 'X') {
      out.push({ kind: 'var' });
      i++;
    } else if ('+-*^()/'.includes(ch)) {
      out.push({ kind: 'op', value: ch });
      i++;
    } else {
      throw new SyntaxError(`unexpected “${ch}”`);
    }
  }
  return out;
}

/** Parse text such as “(t^2+2)^3 - (t^3+3t)^2” or “2(t+1)(t−1)”. Division by a whole number is allowed (t/2). */
export function parsePoly(input: string): ParseResult {
  try {
    const tokens = tokenize(input);
    if (!tokens.length) return { ok: false, error: 'empty' };
    let pos = 0;
    const peek = () => tokens[pos];
    const isOp = (v: string) => {
      const t = peek();
      return t !== undefined && t.kind === 'op' && t.value === v;
    };
    const expr = (): Poly => {
      let left = term();
      while (isOp('+') || isOp('-')) {
        const op = (tokens[pos++] as { value: string }).value;
        const right = term();
        left = op === '+' ? add(left, right) : sub(left, right);
      }
      return left;
    };
    const startsFactor = () => {
      const t = peek();
      return t !== undefined && (t.kind === 'num' || t.kind === 'var' || (t.kind === 'op' && t.value === '('));
    };
    const term = (): Poly => {
      let left = unary();
      for (;;) {
        if (isOp('*')) {
          pos++;
          left = mul(left, unary());
        } else if (isOp('/')) {
          pos++;
          const t = peek();
          if (!t || t.kind !== 'num' || t.value === ZERO) throw new SyntaxError('divide only by a non-zero whole number');
          pos++;
          left = scale(left, frac(1, t.value));
        } else if (startsFactor()) {
          left = mul(left, power());
        } else break;
      }
      return left;
    };
    const unary = (): Poly => {
      if (isOp('-')) {
        pos++;
        return neg(unary());
      }
      if (isOp('+')) {
        pos++;
        return unary();
      }
      return power();
    };
    const power = (): Poly => {
      const base = atom();
      if (isOp('^')) {
        pos++;
        const t = peek();
        if (!t || t.kind !== 'num') throw new SyntaxError('exponent must be a whole number');
        pos++;
        if (t.value > BigInt(MAX_DEGREE)) throw new RangeError(`degree above ${MAX_DEGREE}`);
        return pow(base, Number(t.value));
      }
      return base;
    };
    const atom = (): Poly => {
      const t = tokens[pos++];
      if (!t) throw new SyntaxError('unexpected end');
      if (t.kind === 'num') return trim([frac(t.value)]);
      if (t.kind === 'var') return [F0, frac(1)];
      if (t.value === '(') {
        const inner = expr();
        if (!isOp(')')) throw new SyntaxError('missing )');
        pos++;
        return inner;
      }
      throw new SyntaxError(`unexpected “${t.value}”`);
    };
    const result = expr();
    if (pos < tokens.length) throw new SyntaxError('unexpected text at the end');
    return { ok: true, poly: result };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'could not read that' };
  }
}

// ————— Mason–Stothers —————

export interface MasonStothers {
  a: Poly;
  b: Poly;
  c: Poly;
  degA: number;
  degB: number;
  degC: number;
  maxDeg: number;
  /** n₀ of a, b and c, and of abc (their sum when the three are coprime). */
  n0a: number;
  n0b: number;
  n0c: number;
  n0abc: number;
  coprime: boolean;
  /** All three constant: the theorem says nothing. */
  allConstant: boolean;
  /** max deg ≤ n₀(abc) − 1. */
  holds: boolean;
  /** max deg = n₀(abc) − 1, the best possible. */
  sharp: boolean;
}

export function masonStothers(a: Poly, b: Poly): MasonStothers {
  const c = add(a, b);
  const g = polyGcd(a, b);
  const coprime = degree(g) === 0;
  const abc = mul(mul(a, b), c);
  const n0abc = abc.length ? distinctRoots(abc) : 0;
  const degA = degree(a);
  const degB = degree(b);
  const degC = degree(c);
  const maxDeg = Math.max(degA, degB, degC);
  const allConstant = maxDeg <= 0;
  return {
    a,
    b,
    c,
    degA,
    degB,
    degC,
    maxDeg,
    n0a: distinctRoots(a),
    n0b: distinctRoots(b),
    n0c: distinctRoots(c),
    n0abc,
    coprime,
    allConstant,
    holds: maxDeg <= n0abc - 1,
    sharp: maxDeg === n0abc - 1,
  };
}

export interface WronskianProof {
  /** W = a b′ − a′ b, which also equals a c′ − a′ c. */
  W: Poly;
  /** W computed the second way, to show the two agree. */
  Wfromc: Poly;
  /** D = gcd(a, a′)·gcd(b, b′)·gcd(c, c′): the repeated part of abc. */
  D: Poly;
  /** W / D, exactly (the remainder is zero). */
  quotient: Poly;
  remainderIsZero: boolean;
  degW: number;
  degD: number;
  /** deg(abc) − n₀(abc), which equals deg D. */
  repeated: number;
  /** deg a + deg b − 1, the most deg W can be. */
  degBound: number;
}

/** The steps of the Wronskian proof for a + b = c (a, b coprime, not both constant). */
export function wronskianProof(a: Poly, b: Poly): WronskianProof {
  const c = add(a, b);
  const W = sub(mul(a, derivative(b)), mul(derivative(a), b));
  const Wfromc = sub(mul(a, derivative(c)), mul(derivative(a), c));
  const rep = (f: Poly) => (degree(f) <= 0 ? [frac(1)] : polyGcd(f, derivative(f)));
  const D = mul(mul(rep(a), rep(b)), rep(c));
  const { quotient, remainder } = W.length ? divmod(W, D) : { quotient: [] as Poly, remainder: [] as Poly };
  const abc = mul(mul(a, b), c);
  return {
    W,
    Wfromc,
    D,
    quotient,
    remainderIsZero: remainder.length === 0,
    degW: degree(W),
    degD: degree(D),
    repeated: degree(abc) - distinctRoots(abc),
    degBound: Math.max(degree(a), 0) + Math.max(degree(b), 0) - 1,
  };
}

// ————— Numerical roots, for drawing only —————

export interface ComplexRoot {
  re: number;
  im: number;
}

/** Approximate roots of a squarefree polynomial by the Durand–Kerner iteration (for pictures, never for counting). */
export function numericRoots(p: Poly, iterations = 400): ComplexRoot[] {
  const n = degree(p);
  if (n < 1) return [];
  const lead = Number(p[n].n) / Number(p[n].d);
  const coeffs = p.map((c) => Number(c.n) / Number(c.d) / lead);
  if (!coeffs.every(Number.isFinite)) return [];
  const evalAt = (re: number, im: number): [number, number] => {
    let r = 1;
    let i = 0;
    for (let k = n - 1; k >= 0; k--) {
      const nr = r * re - i * im + coeffs[k];
      const ni = r * im + i * re;
      r = nr;
      i = ni;
    }
    return [r, i];
  };
  // Starting points on a circle of the Cauchy bound radius, slightly rotated.
  const radius = 1 + Math.max(...coeffs.slice(0, n).map(Math.abs));
  const z: [number, number][] = Array.from({ length: n }, (_, k) => {
    const angle = (2 * Math.PI * k) / n + 0.4;
    return [radius * 0.5 * Math.cos(angle), radius * 0.5 * Math.sin(angle)];
  });
  for (let it = 0; it < iterations; it++) {
    let moved = 0;
    for (let k = 0; k < n; k++) {
      const [fr, fi] = evalAt(z[k][0], z[k][1]);
      let dr = 1;
      let di = 0;
      for (let j = 0; j < n; j++) {
        if (j === k) continue;
        const ar = z[k][0] - z[j][0];
        const ai = z[k][1] - z[j][1];
        const nr = dr * ar - di * ai;
        di = dr * ai + di * ar;
        dr = nr;
      }
      const den = dr * dr + di * di || 1e-300;
      const qr = (fr * dr + fi * di) / den;
      const qi = (fi * dr - fr * di) / den;
      z[k][0] -= qr;
      z[k][1] -= qi;
      moved = Math.max(moved, Math.abs(qr) + Math.abs(qi));
    }
    if (moved < 1e-14) break;
  }
  return z.filter(([re, im]) => Number.isFinite(re) && Number.isFinite(im)).map(([re, im]) => ({ re, im }));
}
