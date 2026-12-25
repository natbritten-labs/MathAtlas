/**
 * Real numbers to as many digits as asked for. A formula without variables, such as sqrt(2) + pi/e,
 * is enclosed between two whole multiples of 2^−bits, using whole-number arithmetic only, so every
 * digit shown is a digit of the number. Works at any precision up to a few thousand bits.
 */
import { parse, type Expr } from '@/lib/calculus/expr';
import { absBig, bitLength, continuedQ, exact, floorDiv, powBig, type Q } from './rational';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const shl = (a: bigint, k: number) => (k >= 0 ? a << BigInt(k) : a >> BigInt(-k));

/** The number lies in [lo, hi] / 2^bits. */
export interface Enclosure {
  lo: bigint;
  hi: bigint;
  bits: number;
}

function isqrt(n: bigint): bigint {
  if (n < TWO) return n;
  let x = shl(ONE, Math.ceil(bitLength(n) / 2));
  for (;;) {
    const y = (x + n / x) >> ONE;
    if (y >= x) return x;
    x = y;
  }
}

const cache = new Map<string, bigint>();
/** arctan(1/n)·2^bits, within a few units. */
function atanInverse(n: number, bits: number): bigint {
  const nn = BigInt(n * n);
  let term = shl(ONE, bits) / BigInt(n);
  let sum = term;
  for (let k = 3, sign = -1; term !== ZERO; k += 2, sign = -sign) {
    term /= nn;
    sum += (BigInt(sign) * term) / BigInt(k);
  }
  return sum;
}
const GUARD = 48;
/** Constants with error below one unit in the last place, computed once for each precision. */
function constant(name: 'pi' | 'ln2', bits: number): bigint {
  const key = `${name}${bits}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const w = bits + GUARD;
  // Machin's formula; and ln 2 = 2·artanh(1/3)
  const v = name === 'pi' ? BigInt(16) * atanInverse(5, w) - BigInt(4) * atanInverse(239, w) : TWO * artanhSeries(shl(ONE, w) / BigInt(3), w);
  const r = shl(v, -GUARD);
  if (cache.size > 200) cache.clear();
  cache.set(key, r);
  return r;
}
const piBits = (bits: number) => constant('pi', bits);

function artanhSeries(z: bigint, w: number): bigint {
  const z2 = (z * z) >> BigInt(w);
  let term = z;
  let sum = z;
  for (let k = 3; term !== ZERO && term !== -ONE; k += 2) {
    term = (term * z2) >> BigInt(w);
    sum += term / BigInt(k);
  }
  return sum;
}

/* Point functions: x is a multiple of 2^−w, the answer is within a few thousand units of 2^−w, far below the guard bits. */

function expPoint(x: bigint, bits: number): bigint {
  const size = Math.max(0, bitLength(x) - bits);
  if (size > 11) {
    if (x < ZERO) return ZERO;
    throw new Error('This number is too large to write out');
  }
  const halvings = size + 12;
  const w = bits + GUARD + halvings + Math.max(0, Math.ceil((Number(shl(x, 20 - bits)) / 2 ** 20) * 1.4427));
  const r = shl(x, w - bits - halvings);
  let term = shl(ONE, w);
  let sum = term;
  for (let k = 1; term !== ZERO && term !== -ONE; k++) {
    term = (term * r) / BigInt(k);
    term >>= BigInt(w);
    sum += term;
  }
  for (let k = 0; k < halvings; k++) sum = (sum * sum) >> BigInt(w);
  return shl(sum, bits - w);
}

function lnPoint(x: bigint, bits: number): bigint {
  const w = bits + GUARD;
  const e = bitLength(x) - 1 - bits;
  const m = shl(x, w - bits - e);
  const one = shl(ONE, w);
  const z = ((m - one) << BigInt(w)) / (m + one);
  return shl(TWO * artanhSeries(z, w) + BigInt(e) * constant('ln2', w), -GUARD);
}

/** sine (or cosine) of x. */
function sinPoint(x: bigint, bits: number, quarter: 0 | 1): bigint {
  const w = bits + GUARD;
  const extra = Math.max(0, bitLength(x) - bits);
  const pi = constant('pi', w + extra);
  const X = shl(x, w + extra - bits) + (quarter ? pi >> ONE : ZERO);
  const turn = pi * TWO;
  let r = X - turn * floorDiv(X, turn);
  if (r > pi) r -= turn;
  // three thirds: sin 3a = 3 sin a − 4 sin³ a
  const v = shl(r, -extra);
  const small = v / BigInt(27);
  const s2 = (small * small) >> BigInt(w);
  let term = small;
  let sum = small;
  for (let k = 1; term !== ZERO && term !== -ONE; k++) {
    term = -((term * s2) >> BigInt(w)) / BigInt(2 * k * (2 * k + 1));
    sum += term;
  }
  for (let k = 0; k < 3; k++) sum = BigInt(3) * sum - BigInt(4) * ((((sum * sum) >> BigInt(w)) * sum) >> BigInt(w));
  return shl(sum, -GUARD);
}

function atanPoint(x: bigint, bits: number): bigint {
  if (x < ZERO) return -atanPoint(-x, bits);
  const w = bits + GUARD;
  const one = shl(ONE, w);
  let v = shl(x, GUARD);
  const flip = v > one;
  if (flip) v = (one * one) / v;
  for (let k = 0; k < 3; k++) v = (v << BigInt(w)) / (one + isqrt(one * one + v * v));
  const v2 = (v * v) >> BigInt(w);
  let term = v;
  let sum = v;
  for (let k = 3; term !== ZERO && term !== -ONE; k += 2) {
    term = -((term * v2) >> BigInt(w));
    sum += term / BigInt(k);
  }
  sum *= BigInt(8);
  return shl(flip ? (constant('pi', w) >> ONE) - sum : sum, -GUARD);
}

type Pair = [bigint, bigint];
const NO = (what: string) => new Error(what);

/** Endpoints rounded outwards. `x` is the value of the variable, if the formula has one. */
function walk(e: Expr, bits: number, x?: Pair): Pair {
  const B = BigInt(bits);
  const go = (n: Expr): Pair => walk(n, bits, x);
  const mul = (a: Pair, b: Pair): Pair => {
    const p = [a[0] * b[0], a[0] * b[1], a[1] * b[0], a[1] * b[1]];
    const lo = p.reduce((s, v) => (v < s ? v : s));
    const hi = p.reduce((s, v) => (v > s ? v : s));
    return [lo >> B, -(-hi >> B)];
  };
  const div = (a: Pair, b: Pair): Pair => {
    if (b[0] <= ZERO && b[1] >= ZERO) throw NO(b[0] === ZERO && b[1] === ZERO ? 'This divides by 0' : 'This divides by something that cannot be told from 0');
    const p = [a[0], a[1]].flatMap((v) => [b[0], b[1]].map((d): Pair => [floorDiv(v << B, d), -floorDiv(-v << B, d)]));
    return [p.reduce((s, v) => (v[0] < s ? v[0] : s), p[0][0]), p.reduce((s, v) => (v[1] > s ? v[1] : s), p[0][1])];
  };
  const pad = (f: (v: bigint) => bigint, a: Pair): Pair => [f(a[0]) - TWO, f(a[1]) + TWO];
  /** For functions that change no faster than their input. */
  const slow = (f: (v: bigint) => bigint, a: Pair): Pair => {
    const m = (a[0] + a[1]) >> ONE;
    const r = a[1] - m + TWO + TWO;
    const v = f(m);
    return [v - r, v + r];
  };
  const root = (a: Pair): Pair => {
    if (a[1] < ZERO) throw NO('The square root of a negative number is not real');
    return [isqrt((a[0] < ZERO ? ZERO : a[0]) << B), isqrt(a[1] << B) + ONE];
  };
  const ln = (a: Pair): Pair => {
    if (a[1] <= ZERO) throw NO('ln needs a positive number');
    if (a[0] <= ZERO) throw NO('ln needs a number that can be told from 0');
    return pad((v) => lnPoint(v, bits), a);
  };
  const exp = (a: Pair): Pair => {
    const r = pad((v) => expPoint(v, bits), a);
    return [r[0] < ZERO ? ZERO : r[0], r[1]];
  };
  const one: Pair = [shl(ONE, bits), shl(ONE, bits)];
  const neg = (a: Pair): Pair => [-a[1], -a[0]];
  const absP = (a: Pair): Pair => (a[0] >= ZERO ? a : a[1] <= ZERO ? neg(a) : [ZERO, -a[0] > a[1] ? -a[0] : a[1]]);
  const power = (a: Pair, k: number): Pair => {
    if (k < 0) return div(one, power(a, -k));
    if (k > 4096) throw NO('This power is too large to write out');
    let r = one;
    let base = k % 2 === 0 ? absP(a) : a;
    for (let j = k; j > 0; j = Math.floor(j / 2)) {
      if (j % 2) r = mul(r, base);
      if (j > 1) base = mul(base, base);
      if (bitLength(base[1]) > 8 * bits + 20000) throw NO('This number is too large to write out');
    }
    return r;
  };
  const fraction = (v: Q): Pair => {
    const f = floorDiv(v.n << B, v.d);
    return [f, f * v.d === v.n << B ? f : f + ONE];
  };
  switch (e.k) {
    case 'num':
      return fraction(Number.isInteger(e.v) || !/^\d+\.\d+$/.test(String(e.v)) ? exact(e.v) : exact(String(e.v)));
    case 'const': {
      if (e.n === 'e') return exp(one);
      if (e.n === 'i') throw NO('i is not a real number');
      const p = piBits(bits);
      return [p - TWO, p + TWO];
    }
    case 'var':
      if (!x) throw NO(`“${e.n}” has no value here`);
      return x;
    case 'neg':
      return neg(go(e.a));
    case 'add': {
      const [a, b] = [go(e.a), go(e.b)];
      return [a[0] + b[0], a[1] + b[1]];
    }
    case 'sub': {
      const [a, b] = [go(e.a), neg(go(e.b))];
      return [a[0] + b[0], a[1] + b[1]];
    }
    case 'mul':
      return mul(go(e.a), go(e.b));
    case 'div':
      return div(go(e.a), go(e.b));
    case 'pow': {
      if (e.a.k === 'const' && e.a.n === 'e') return exp(go(e.b));
      const k = whole(e.b);
      if (k !== null) return power(go(e.a), k);
      const a = go(e.a);
      const odd = oddRoot(e.b);
      if (odd && a[1] < ZERO) {
        const r = exp(mul(go(e.b), ln(neg(a))));
        return odd.top % 2 === 0 ? r : neg(r);
      }
      if (a[0] === ZERO && a[1] === ZERO) {
        if (go(e.b)[0] > ZERO) return [ZERO, ZERO];
        throw NO('0 cannot be raised to this power');
      }
      return exp(mul(go(e.b), ln(a)));
    }
    case 'fn': {
      const a = go(e.a);
      const sin = (v: Pair, k: 0 | 1) => slow((t) => sinPoint(t, bits, k), v);
      switch (e.f) {
        case 'sqrt': return root(a);
        case 'cbrt': {
          if (a[0] === ZERO && a[1] === ZERO) return a;
          const third = fraction({ n: ONE, d: BigInt(3) });
          return a[1] < ZERO ? neg(exp(mul(third, ln(neg(a))))) : exp(mul(third, ln(a)));
        }
        case 'exp': return exp(a);
        case 'ln': return ln(a);
        case 'log10': return div(ln(a), ln([shl(BigInt(10), bits), shl(BigInt(10), bits)]));
        case 'sin': return a[0] === ZERO && a[1] === ZERO ? a : sin(a, 0);
        case 'cos': return a[0] === ZERO && a[1] === ZERO ? one : sin(a, 1);
        case 'tan': return div(sin(a, 0), sin(a, 1));
        case 'sec': return div(one, sin(a, 1));
        case 'csc': return div(one, sin(a, 0));
        case 'cot': return div(sin(a, 1), sin(a, 0));
        case 'atan': return slow((t) => atanPoint(t, bits), a);
        case 'asin': return slow((t) => atanPoint(t, bits), div(a, root([one[0] - mul(a, a)[1], one[0] - mul(a, a)[0]])));
        case 'acos': {
          const s = slow((t) => atanPoint(t, bits), div(a, root([one[0] - mul(a, a)[1], one[0] - mul(a, a)[0]])));
          const h = piBits(bits) >> ONE;
          return [h - s[1] - TWO, h - s[0] + TWO];
        }
        case 'sinh':
        case 'cosh':
        case 'tanh': {
          const [p, m] = [exp(a), exp(neg(a))];
          const up: Pair = [p[0] - m[1], p[1] - m[0]];
          const sum: Pair = [p[0] + m[0], p[1] + m[1]];
          const half = (v: Pair): Pair => [v[0] >> ONE, -(-v[1] >> ONE)];
          return e.f === 'sinh' ? half(up) : e.f === 'cosh' ? half(sum) : div(up, sum);
        }
        case 'abs': return absP(a);
        case 'sign':
          if (a[0] > ZERO) return one;
          if (a[1] < ZERO) return neg(one);
          if (a[0] === ZERO && a[1] === ZERO) return a;
          throw NO('The sign of this number cannot be told from 0');
        default: throw NO(`${e.f} is not available here`);
      }
    }
  }
}

/** The value of a constant exponent if it is a whole number. */
function whole(e: Expr): number | null {
  if (e.k === 'num') return Number.isInteger(e.v) ? e.v : null;
  if (e.k === 'neg') {
    const v = whole(e.a);
    return v === null ? null : -v;
  }
  return null;
}
function oddRoot(e: Expr): { top: number } | null {
  if (e.k !== 'div') return null;
  const [p, r] = [whole(e.a), whole(e.b)];
  return p !== null && r !== null && Math.abs(r) % 2 === 1 ? { top: Math.abs(p) } : null;
}

/** Bits lost to rounding along the way, allowed for generously; the caller checks the width it gets. */
const SPARE = 24;
export function enclose(e: Expr, bits: number, x?: Enclosure): Enclosure {
  const w = bits + SPARE;
  const X: Pair | undefined = x && [x.bits <= w ? shl(x.lo, w - x.bits) : x.lo >> BigInt(x.bits - w), x.bits <= w ? shl(x.hi, w - x.bits) : -(-x.hi >> BigInt(x.bits - w))];
  const [lo, hi] = walk(e, w, X);
  return { lo: lo >> BigInt(SPARE), hi: -(-hi >> BigInt(SPARE)), bits };
}


const TEN = BigInt(10);
/**
 * Bounds no further apart than two units of the last bit asked for. Large numbers inside a formula, as in
 * e^(π√163), widen the plain bounds, and then the work is repeated with more bits.
 */
export function encloseWell(e: Expr, bits: number): Enclosure {
  let v = enclose(e, bits);
  for (let extra = 32; v.hi - v.lo > BigInt(2) && extra <= 1024; extra *= 2) {
    const w = enclose(e, bits + extra);
    v = { lo: w.lo >> BigInt(extra), hi: -(-w.hi >> BigInt(extra)), bits };
  }
  return v;
}

/** The digits on which both ends agree: they are digits of the number. Null if not even its sign is settled. */
export function sureDigits(v: Enclosure, places: number): { text: string; places: number } | null {
  if (v.lo < ZERO && v.hi > ZERO) return null;
  const negative = v.hi <= ZERO && v.lo < ZERO;
  const [a, b] = negative ? [-v.hi, -v.lo] : [v.lo, v.hi];
  const p = powBig(10, places);
  let [s, t] = [(a * p) >> BigInt(v.bits), (b * p) >> BigInt(v.bits)];
  let k = places;
  while (s !== t && k > 0) {
    s /= TEN;
    t /= TEN;
    k--;
  }
  if (s !== t) return null;
  const digits = s.toString().padStart(k + 1, '0');
  return { text: (negative ? '−' : '') + digits.slice(0, digits.length - k) + (k ? `.${digits.slice(-k)}` : ''), places: k };
}

/** The terms of the continued fraction on which both ends agree. */
export function sureContinued(v: Enclosure, limit = 100): bigint[] {
  const d = shl(ONE, v.bits);
  const a = continuedQ({ n: v.lo, d }, limit + 2);
  const b = continuedQ({ n: v.hi, d }, limit + 2);
  let k = 0;
  while (k < a.length && k < b.length && a[k] === b[k]) k++;
  // a last common term may be the end of one expansion only by accident of rounding
  return a.slice(0, Math.min(k, limit, v.lo === v.hi ? k : Math.min(a.length, b.length) - 1));
}

/**
 * The parser keeps numerals as doubles, which hold about 16 digits. Longer ones are written out in
 * pieces first, so that no digit the reader typed is dropped.
 */
function longNumerals(source: string): string {
  return source.replace(/\d+(?:\.\d*)?|\.\d+/g, (m) => {
    const [int, dec = ''] = m.split('.');
    const all = (int + dec).replace(/^0+/, '');
    if (all.length <= 15) return m;
    let out = '0';
    for (let at = 0; at < all.length; at += 12) {
      const piece = all.slice(at, at + 12);
      out = `(${out}*10^${piece.length}+${Number(piece)})`;
    }
    return dec ? `(${out}/10^${dec.length})` : out;
  });
}

export type RealNumber = { expr: Expr; error: null } | { expr: null; error: string };
/** A real number typed by the reader. */
export function tryNumber(source: string): RealNumber {
  if (!source.trim()) return { expr: null, error: 'Type a number' };
  if (source.length > 160) return { expr: null, error: 'This is too long' };
  try {
    const expr = parse(longNumerals(source), []);
    const at = enclose(expr, 64);
    if (bitLength(absBig(at.hi)) > 64 + 400) return { expr: null, error: 'Choose a smaller number' };
    return { expr, error: null };
  } catch (err) {
    return { expr: null, error: err instanceof RangeError ? 'This is nested too deeply' : err instanceof Error ? err.message : String(err) };
  }
}

export type Comparison = { order: -1 | 1; bits: number } | { order: 0; exact: true } | { order: 0; exact: false; bits: number };
/** Which is larger? Looks closer and closer, and says so when it has to stop without an answer. */
export function compare(a: Expr, b: Expr, most = 4096): Comparison {
  for (let bits = 32; ; bits *= 2) {
    const [x, y] = [enclose(a, bits), enclose(b, bits)];
    if (x.hi < y.lo) return { order: -1, bits };
    if (x.lo > y.hi) return { order: 1, bits };
    if (x.lo === x.hi && y.lo === y.hi && x.lo === y.lo) return { order: 0, exact: true };
    if (bits >= most) return { order: 0, exact: false, bits };
  }
}
