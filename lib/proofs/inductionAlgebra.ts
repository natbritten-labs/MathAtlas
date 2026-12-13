/**
 * Exact algebra for checking induction proofs of summation formulas.
 *
 * An expression is an "exponential polynomial" in one variable k: a finite sum of terms
 * c · kʲ · bᵏ with rational c and positive integer bases b. Sums, products and the shift
 * k ↦ k + 1 keep this form (bᵏ⁺¹ = b · bᵏ), and two such expressions agree for every integer k
 * exactly when their coefficients agree, so an inductive step g(k) + f(k + 1) = g(k + 1) can be
 * checked symbolically rather than on samples. All arithmetic is in BigInt.
 *
 * The parser accepts a small, safe language: integers, one variable letter (n, k, i or m),
 * + − * / ^, brackets and implicit multiplication. Division is only by non-zero constants,
 * exponents of the variable are whole numbers up to MAX_DEGREE, and an exponent containing the
 * variable needs a whole-number base, as in 2^(n+1).
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);

const MAX_DEGREE = 12;
const MAX_BASE = 100;
const MAX_BASE_POWER = BigInt(1_000_000);
const MAX_INPUT_LENGTH = 120;
const MAX_CONSTANT_DIGITS = 12;

/* ---------- rationals ---------- */

export interface Rational {
  n: bigint;
  d: bigint;
}

const abs = (a: bigint) => (a < ZERO ? -a : a);

function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}

function rat(n: bigint, d: bigint = ONE): Rational {
  if (d === ZERO) throw new Error('division by zero');
  if (d < ZERO) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return g > ONE ? { n: n / g, d: d / g } : { n, d };
}

const R0 = rat(ZERO);
const R1 = rat(ONE);
const radd = (a: Rational, b: Rational) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const rmul = (a: Rational, b: Rational) => rat(a.n * b.n, a.d * b.d);
const rdiv = (a: Rational, b: Rational) => rat(a.n * b.d, a.d * b.n);
const isZeroR = (a: Rational) => a.n === ZERO;
const requal = (a: Rational, b: Rational) => a.n === b.n && a.d === b.d;

export function formatRational(a: Rational): string {
  const sign = a.n < ZERO ? '−' : '';
  const n = abs(a.n).toString();
  return a.d === ONE ? `${sign}${n}` : `${sign}${n}/${a.d}`;
}

/* ---------- exponential polynomials ---------- */

/** Base (as a decimal string) → coefficients of k⁰, k¹, … */
export type ExpPoly = Map<string, Rational[]>;

function trim(p: Rational[]): Rational[] {
  let end = p.length;
  while (end > 0 && isZeroR(p[end - 1])) end--;
  return p.slice(0, end);
}

function normalise(e: ExpPoly): ExpPoly {
  const out: ExpPoly = new Map();
  for (const [b, p] of e) {
    const t = trim(p);
    if (t.length) out.set(b, t);
  }
  return out;
}

function constant(c: Rational): ExpPoly {
  return normalise(new Map([['1', [c]]]));
}

function variable(): ExpPoly {
  return new Map([['1', [R0, R1]]]);
}

function polyAdd(a: Rational[], b: Rational[]): Rational[] {
  const out: Rational[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) out.push(radd(a[i] ?? R0, b[i] ?? R0));
  return out;
}

function polyMul(a: Rational[], b: Rational[]): Rational[] {
  if (!a.length || !b.length) return [];
  const out: Rational[] = Array.from({ length: a.length + b.length - 1 }, () => R0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = radd(out[i + j], rmul(x, y)))));
  return out;
}

function add(a: ExpPoly, b: ExpPoly): ExpPoly {
  const out: ExpPoly = new Map(a);
  for (const [base, p] of b) out.set(base, polyAdd(out.get(base) ?? [], p));
  return normalise(out);
}

function scale(a: ExpPoly, c: Rational): ExpPoly {
  const out: ExpPoly = new Map();
  for (const [base, p] of a) out.set(base, p.map((x) => rmul(x, c)));
  return normalise(out);
}

const sub = (a: ExpPoly, b: ExpPoly) => add(a, scale(b, rat(-ONE)));

function mul(a: ExpPoly, b: ExpPoly): ExpPoly {
  let out: ExpPoly = new Map();
  for (const [ba, pa] of a) {
    for (const [bb, pb] of b) {
      const base = (BigInt(ba) * BigInt(bb)).toString();
      out = add(out, new Map([[base, polyMul(pa, pb)]]));
    }
  }
  return out;
}

/** The largest power of k appearing anywhere. */
function degree(e: ExpPoly): number {
  let d = 0;
  for (const p of e.values()) d = Math.max(d, p.length - 1);
  return d;
}

export const isZero = (e: ExpPoly) => normalise(e).size === 0;

/** The constant value, or null if the expression involves k. */
function asConstant(e: ExpPoly): Rational | null {
  const n = normalise(e);
  if (n.size === 0) return R0;
  if (n.size !== 1 || !n.has('1') || n.get('1')!.length !== 1) return null;
  return n.get('1')![0];
}

/** e(k + 1): (k + 1)ʲ expanded by the binomial theorem, and bᵏ⁺¹ = b · bᵏ. */
export function shift(e: ExpPoly): ExpPoly {
  const out: ExpPoly = new Map();
  for (const [base, p] of e) {
    const shifted: Rational[] = Array.from({ length: p.length }, () => R0);
    p.forEach((c, j) => {
      let binom = ONE;
      for (let i = 0; i <= j; i++) {
        shifted[i] = radd(shifted[i], rmul(c, rat(binom)));
        binom = (binom * BigInt(j - i)) / BigInt(i + 1);
      }
    });
    out.set(base, shifted.map((c) => rmul(c, rat(BigInt(base)))));
  }
  return normalise(out);
}

/** The exact value at an integer k (k ≥ 0, or any k when no exponential appears). */
export function evaluate(e: ExpPoly, k: number): Rational {
  const K = BigInt(k);
  let total = R0;
  for (const [base, p] of e) {
    let poly = R0;
    for (let j = p.length - 1; j >= 0; j--) poly = radd(rmul(poly, rat(K)), p[j]);
    const b = BigInt(base);
    const exp = k >= 0 ? rat(b ** K) : rat(ONE, b ** -K);
    total = radd(total, rmul(poly, exp));
  }
  return total;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscript = (n: number) =>
  String(n)
    .split('')
    .map((d) => SUPERSCRIPTS[Number(d)])
    .join('');

/** A readable form such as "k²/2 + k/2" or "2·2^k − 1" (the caret is rendered by MathText). */
export function formatExpPoly(e: ExpPoly, v = 'k'): string {
  const terms: { coeff: Rational; body: string }[] = [];
  const bases = [...normalise(e).keys()].sort((a, b) => (BigInt(b) > BigInt(a) ? 1 : BigInt(b) < BigInt(a) ? -1 : 0));
  for (const base of bases) {
    const p = e.get(base)!;
    for (let j = p.length - 1; j >= 0; j--) {
      if (isZeroR(p[j])) continue;
      const parts: string[] = [];
      if (j === 1) parts.push(v);
      if (j > 1) parts.push(`${v}${superscript(j)}`);
      if (base !== '1') parts.push(`${base}^${v}`);
      terms.push({ coeff: p[j], body: parts.join('·') });
    }
  }
  if (!terms.length) return '0';
  return terms
    .map(({ coeff, body }, i) => {
      const negative = coeff.n < ZERO;
      const mag = rat(abs(coeff.n), coeff.d);
      let text: string;
      if (!body) text = formatRational(mag);
      else if (requal(mag, R1)) text = body;
      else if (mag.d !== ONE && mag.n === ONE) text = `${body}/${mag.d}`;
      else text = `${formatRational(mag)}·${body}`;
      if (i === 0) return negative ? `−${text}` : text;
      return negative ? ` − ${text}` : ` + ${text}`;
    })
    .join('');
}

/* ---------- parser ---------- */

export type ParseResult = { ok: true; expr: ExpPoly; variable: string | null } | { ok: false; error: string };

type Token = { kind: 'num'; value: bigint } | { kind: 'var'; name: string } | { kind: 'op'; op: string };

const SUPER_MAP: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };

function tokenize(src: string): Token[] | string {
  const tokens: Token[] = [];
  let s = src.replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/÷/g, '/');
  // Unicode superscript digits become ^digits.
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${m.split('').map((c) => SUPER_MAP[c]).join('')}`);
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') {
      i++;
    } else if (/[0-9]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9]/.test(s[j])) j++;
      if (j - i > MAX_CONSTANT_DIGITS) return 'numbers are limited to 12 digits';
      if (s[j] === '.') return 'use fractions such as 1/2 rather than decimals';
      tokens.push({ kind: 'num', value: BigInt(s.slice(i, j)) });
      i = j;
    } else if (/[a-zA-Z]/.test(c)) {
      if (i + 1 < s.length && /[a-zA-Z]/.test(s[i + 1])) return `only single-letter variables are allowed (found “${s.slice(i, i + 2)}…”)`;
      if (!/[nkim]/.test(c)) return `use the variable n, k, i or m (found “${c}”)`;
      tokens.push({ kind: 'var', name: c });
      i++;
    } else if ('+-*/^()'.includes(c)) {
      tokens.push({ kind: 'op', op: c });
      i++;
    } else {
      return `the symbol “${c}” is not understood`;
    }
  }
  return tokens;
}

class ParseError extends Error {}

/** Parse a formula in one variable; returns a message rather than throwing on bad input. */
export function parseExpression(src: string): ParseResult {
  const text = src.trim();
  if (!text) return { ok: false, error: 'type a formula' };
  if (text.length > MAX_INPUT_LENGTH) return { ok: false, error: `keep formulas under ${MAX_INPUT_LENGTH} characters` };
  const tokens = tokenize(text);
  if (typeof tokens === 'string') return { ok: false, error: tokens };
  const names = new Set(tokens.flatMap((t) => (t.kind === 'var' ? [t.name] : [])));
  if (names.size > 1) return { ok: false, error: `use one variable letter, not ${[...names].join(' and ')}` };
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (op: string) => {
    const t = peek();
    return t !== undefined && t.kind === 'op' && t.op === op;
  };

  const check = (e: ExpPoly): ExpPoly => {
    if (degree(e) > MAX_DEGREE) throw new ParseError(`powers of the variable are limited to ${MAX_DEGREE}`);
    for (const base of e.keys()) if (BigInt(base) > MAX_BASE_POWER) throw new ParseError('exponential terms are limited to bases up to a million');
    return e;
  };

  function expr(): ExpPoly {
    let left = term();
    while (isOp('+') || isOp('-')) {
      const op = (peek() as { op: string }).op;
      pos++;
      const right = term();
      left = check(op === '+' ? add(left, right) : sub(left, right));
    }
    return left;
  }

  function term(): ExpPoly {
    let left = unary();
    for (;;) {
      const t = peek();
      if (isOp('*') || isOp('/')) {
        const op = (t as { op: string }).op;
        pos++;
        const right = unary();
        if (op === '*') left = check(mul(left, right));
        else {
          const c = asConstant(right);
          if (c === null) throw new ParseError('you can only divide by a number');
          if (isZeroR(c)) throw new ParseError('division by zero');
          left = scale(left, rdiv(R1, c));
        }
      } else if (t && (t.kind === 'var' || t.kind === 'num' || (t.kind === 'op' && t.op === '('))) {
        left = check(mul(left, unary()));
      } else return left;
    }
  }

  function unary(): ExpPoly {
    if (isOp('-')) {
      pos++;
      return scale(unary(), rat(-ONE));
    }
    if (isOp('+')) {
      pos++;
      return unary();
    }
    return power();
  }

  function power(): ExpPoly {
    const base = atom();
    if (!isOp('^')) return base;
    pos++;
    let exponent: ExpPoly;
    if (isOp('-')) {
      pos++;
      exponent = scale(atom(), rat(-ONE));
    } else exponent = atom();
    return check(raise(base, exponent));
  }

  function atom(): ExpPoly {
    const t = peek();
    if (!t) throw new ParseError('the formula ends too soon');
    if (t.kind === 'num') {
      pos++;
      return constant(rat(t.value));
    }
    if (t.kind === 'var') {
      pos++;
      return variable();
    }
    if (t.op === '(') {
      pos++;
      const inner = expr();
      if (!isOp(')')) throw new ParseError('a bracket is not closed');
      pos++;
      return inner;
    }
    throw new ParseError(`unexpected “${t.op}”`);
  }

  try {
    const result = expr();
    if (pos < tokens.length) {
      const t = tokens[pos];
      throw new ParseError(t.kind === 'op' && t.op === ')' ? 'a closing bracket has no partner' : 'the formula could not be read to the end');
    }
    return { ok: true, expr: result, variable: names.size ? [...names][0] : null };
  } catch (e) {
    if (e instanceof ParseError) return { ok: false, error: e.message };
    throw e;
  }
}

function raise(base: ExpPoly, exponent: ExpPoly): ExpPoly {
  const c = asConstant(exponent);
  if (c !== null) {
    if (c.d !== ONE) throw new ParseError('exponents must be whole numbers');
    if (c.n < ZERO) {
      const b = asConstant(base);
      if (b === null) throw new ParseError('negative powers of the variable are not allowed');
      if (isZeroR(b)) throw new ParseError('division by zero');
      if (c.n < -BigInt(MAX_DEGREE)) throw new ParseError(`exponents are limited to ${MAX_DEGREE}`);
      return constant(rat(b.d ** -c.n, b.n ** -c.n));
    }
    if (c.n > BigInt(MAX_DEGREE)) throw new ParseError(`exponents are limited to ${MAX_DEGREE}`);
    let out = constant(R1);
    for (let i = 0; i < Number(c.n); i++) out = mul(out, base);
    return out;
  }
  // The exponent involves the variable: it must be a·k + c with whole a, c, and the base a whole number.
  const b = asConstant(base);
  if (b === null || b.d !== ONE || b.n < ONE) throw new ParseError('an exponent containing the variable needs a positive whole-number base, as in 2^n');
  if (b.n > BigInt(MAX_BASE)) throw new ParseError(`bases are limited to ${MAX_BASE}`);
  if (exponent.size !== 1 || !exponent.has('1')) throw new ParseError('exponents can be linear in the variable, such as n + 1 or 2n');
  const p = exponent.get('1')!;
  if (p.length > 2) throw new ParseError('exponents can be linear in the variable, such as n + 1 or 2n');
  const [c0, a] = [p[0] ?? R0, p[1]];
  if (a.d !== ONE || c0.d !== ONE || a.n < ONE) throw new ParseError('exponents need whole-number coefficients, with a positive multiple of the variable');
  if (a.n > BigInt(6) || abs(c0.n) > BigInt(MAX_DEGREE)) throw new ParseError('that exponent is too large');
  const newBase = b.n ** a.n;
  if (newBase > MAX_BASE_POWER) throw new ParseError('exponential terms are limited to bases up to a million');
  const factor = c0.n >= ZERO ? rat(b.n ** c0.n) : rat(ONE, b.n ** -c0.n);
  return new Map([[newBase.toString(), [factor]]]);
}

/* ---------- checking a summation formula by induction ---------- */

export interface SumCheck {
  start: number;
  /** g(start) and f(start): the base case compares them. */
  baseLeft: Rational;
  baseRight: Rational;
  baseHolds: boolean;
  /** g(k) + f(k + 1), expanded. */
  stepLeft: ExpPoly;
  /** g(k + 1), expanded. */
  stepRight: ExpPoly;
  /** stepLeft − stepRight; the step holds for every k exactly when this is identically zero. */
  residual: ExpPoly;
  stepHolds: boolean;
  /** Values of k ≥ start (up to start + 40) where the residual happens to vanish, when it is not identically zero. */
  stepZeros: number[];
  /** The first rows of the table: n, the sum f(start) + … + f(n), and g(n). */
  rows: { n: number; sum: Rational; closed: Rational; equal: boolean }[];
  /** The first n ≥ start where the formula fails, among the rows. */
  firstFailure: number | null;
}

/** Check Σ_{i=start}^{n} f(i) = g(n) for all n ≥ start: the base case and the inductive step, exactly. */
export function checkSumFormula(f: ExpPoly, g: ExpPoly, start: number, rowCount = 10): SumCheck {
  const baseLeft = evaluate(g, start);
  const baseRight = evaluate(f, start);
  const stepLeft = add(g, shift(f));
  const stepRight = shift(g);
  const residual = sub(stepLeft, stepRight);
  const stepHolds = isZero(residual);
  const stepZeros: number[] = [];
  if (!stepHolds) for (let k = start; k <= start + 40; k++) if (isZeroR(evaluate(residual, k))) stepZeros.push(k);
  const rows: SumCheck['rows'] = [];
  let sum = R0;
  for (let n = start; n < start + rowCount; n++) {
    sum = radd(sum, evaluate(f, n));
    const closed = evaluate(g, n);
    rows.push({ n, sum, closed, equal: requal(sum, closed) });
  }
  const fail = rows.find((r) => !r.equal);
  return {
    start,
    baseLeft,
    baseRight,
    baseHolds: requal(baseLeft, baseRight),
    stepLeft,
    stepRight,
    residual,
    stepHolds,
    stepZeros,
    rows,
    firstFailure: fail ? fail.n : null,
  };
}
