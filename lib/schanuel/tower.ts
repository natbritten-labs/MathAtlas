/**
 * Numbers built from fractions, square roots, i, π, e, exponentials and logarithms, kept in a normal form.
 *
 * A number is a sum of terms, each an exact algebraic coefficient (see algebraic.ts) times a product of powers
 * of "atoms". An atom is π, or e^β for a single β, or log w. Exponentials of sums are split into products,
 * logarithms of products into sums, e^(iπ/6) and its relatives become algebraic, and powers of 2, 3, 5 … come
 * out of logarithms. Each rewriting is an identity, so two numbers with the same normal form are equal.
 *
 * The converse is where Schanuel's conjecture comes in. For numbers made with +, −, ×, exp, fractions, square
 * roots, and logarithms that come down to logs of primes and of single atoms, the atoms are algebraically
 * independent if the conjecture holds, so that different normal forms mean different numbers. (Put iπ, every
 * exponent β and every log on the list of the conjecture, in the order they were built. Each brings one new atom
 * and no more.) Logarithms of sums are allowed here too, but for those the normal form can miss an equality.
 */
import { evaluateWith } from './evaluate';
import { A0, A1, AI, algAdd, algBall, algInv, algKey, algMul, algNeg, algRat, algRoot, algText, Beyond, isRational, isReal, primesOf, rootText, type Alg } from './algebraic';
import { type CBall, NeedMoreDigits, Reals, sizeInBits } from './ball';
import { radd, R0, R1, rat, ratKey, ratText, rmul, type Rat } from './rational';
import type { Expr } from '@/lib/calculus/expr';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B2 = BigInt(2);
const B12 = BigInt(12);
const B24 = BigInt(24);
const B64 = BigInt(64);
const B400 = BigInt(400);
const B5000 = BigInt(5000);


export interface Atom {
  id: string;
  kind: 'pi' | 'exp' | 'log';
  /** What the exponential or logarithm is taken of. */
  of: Num | null;
  real: boolean;
  /** Certified greater than zero. */
  positive: boolean;
}
export type Mono = readonly (readonly [Atom, Rat])[];
export interface Term {
  c: Alg;
  m: Mono;
}
export interface Num {
  terms: readonly Term[];
  key: string;
}

const MAX_TERMS = 400;
/** The most bits that a power may put above or below a fraction bar. */
const LONGEST_FRACTION = 20000;
export const monoKey = (m: Mono): string => m.map(([a, p]) => `${a.id}^${ratKey(p)}`).join('*');

export function make(terms: readonly Term[]): Num {
  const byKey = new Map<string, Term>();
  for (const t of terms) {
    const k = monoKey(t.m);
    const old = byKey.get(k);
    const c = old ? algAdd(old.c, t.c) : t.c;
    if (c.size) byKey.set(k, { c, m: t.m });
    else byKey.delete(k);
  }
  if (byKey.size > MAX_TERMS) throw new Beyond('Multiplied out, that has too many terms for this page');
  const sorted = [...byKey].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return { terms: sorted.map(([, t]) => t), key: `[${sorted.map(([k, t]) => `(${algKey(t.c)})${k}`).join('+')}]` };
}

const fromAlg = (c: Alg): Num => make([{ c, m: [] }]);
export const fromRat = (r: Rat): Num => fromAlg(algRat(r));
const ZERO = fromAlg(A0);
export const ONE = fromAlg(A1);
const single = (a: Atom, p: Rat = R1): Num => make([{ c: A1, m: [[a, p]] }]);
const PI_ATOM: Atom = { id: 'pi', kind: 'pi', of: null, real: true, positive: true };
const PI = single(PI_ATOM);
export const IPI = make([{ c: AI, m: [[PI_ATOM, R1]] }]);

export const isZero = (a: Num): boolean => a.terms.length === 0;
export const add = (a: Num, b: Num): Num => make([...a.terms, ...b.terms]);
const neg = (a: Num): Num => make(a.terms.map((t) => ({ c: algNeg(t.c), m: t.m })));
const sub = (a: Num, b: Num): Num => add(a, neg(b));
export function monoMul(a: Mono, b: Mono): Mono {
  const out = new Map<string, readonly [Atom, Rat]>(a.map((f) => [f[0].id, f]));
  for (const [x, p] of b) {
    const s = radd(out.get(x.id)?.[1] ?? R0, p);
    if (s.n) out.set(x.id, [x, s]);
    else out.delete(x.id);
  }
  return [...out.values()].sort(([x], [y]) => (x.id < y.id ? -1 : 1));
}
export const monoPow = (m: Mono, p: Rat): Mono => (p.n ? m.map(([a, q]) => [a, rmul(q, p)] as const) : []);
export function mul(a: Num, b: Num): Num {
  if (a.terms.length * b.terms.length > 40 * MAX_TERMS) throw new Beyond('Multiplied out, that has too many terms for this page');
  return make(a.terms.flatMap((s) => b.terms.map((t) => ({ c: algMul(s.c, t.c), m: monoMul(s.m, t.m) }))));
}
function inverse(a: Num): Num {
  if (isZero(a)) throw new Error('Division by zero');
  if (a.terms.length > 1) throw new Beyond(`This page can divide by one term at a time, not by ${numText(a)}`);
  const [{ c, m }] = a.terms;
  return make([{ c: algInv(c), m: monoPow(m, rat(-1)) }]);
}
function powInt(a: Num, n: bigint): Num {
  if (n < B0) return powInt(inverse(a), -n);
  if (n > B400 && a.terms.length > 1) throw new Beyond('That power is too large for this page');
  if (n > B5000) throw new Beyond('That power is too large for this page');
  const longest = Math.max(0, ...a.terms.flatMap(({ c }) => [...c.values()].map((v) => Math.max(sizeInBits(v.n), sizeInBits(v.d)))));
  if (longest > 1 && longest * Number(n) > LONGEST_FRACTION) throw new Beyond('That power is too large for this page');
  let [out, base, k] = [ONE, a, n];
  while (k) {
    if (k & B1) out = mul(out, base);
    k >>= B1;
    if (k) base = mul(base, base);
  }
  return out;
}

export const isAlgebraic = (a: Num): boolean => a.terms.every((t) => t.m.length === 0);
export const asAlg = (a: Num): Alg | null => (isZero(a) ? A0 : isAlgebraic(a) ? a.terms[0].c : null);
export const isRealForm = (a: Num): boolean => a.terms.every((t) => isReal(t.c) && t.m.every(([x]) => x.real));

/** Whether Schanuel's conjecture guarantees that this normal form is zero only when it is written 0. */
export function isComplete(a: Num): boolean {
  return a.terms.every(({ m }) => m.every(([x]) => {
    if (x.kind === 'pi') return true;
    if (x.kind === 'exp') return isComplete(x.of!);
    const w = x.of!;
    if (w.terms.length !== 1) return false;
    const c = isRational(w.terms[0].c);
    if (!c || c.d !== B1) return false;
    if (!w.terms[0].m.length) return c.n > B1 && primesOf(c.n).length === 1 && primesOf(c.n)[0][1] === 1;
    return (c.n === B1 || c.n === -B1) && w.terms[0].m.length === 1 && isComplete(w);
  }));
}

/* ------------------------------------------------------------ values */

function atomBall(R: Reals, a: Atom, memo: Map<string, CBall>): CBall {
  const known = memo.get(a.id);
  if (known) return known;
  const v = a.kind === 'pi' ? R.complex(R.pi()) : a.kind === 'exp' ? R.cexp(value(R, a.of!, memo)) : R.clog(value(R, a.of!, memo));
  memo.set(a.id, v);
  return v;
}
/** The number itself, as balls. Fractional powers only ever sit on exponentials and on positive atoms. */
export function value(R: Reals, a: Num, memo: Map<string, CBall> = new Map()): CBall {
  let sum = R.complex(R.int(0));
  for (const { c, m } of a.terms) {
    let v = algBall(R, c);
    for (const [x, p] of m) {
      if (p.d === B1 && p.n > B0 && p.n < B64) {
        const b = atomBall(R, x, memo);
        for (let k = B0; k < p.n; k++) v = R.cmul(v, b);
      } else if (p.d === B1 && p.n < B0 && p.n > -B64) {
        const b = atomBall(R, x, memo);
        for (let k = B0; k < -p.n; k++) v = R.cdiv(v, b);
      } else {
        const base = x.kind === 'exp' ? value(R, x.of!, memo) : R.clog(atomBall(R, x, memo));
        const q = R.complex(R.ratio(p.n, p.d));
        v = R.cmul(v, R.cexp(R.cmul(base, q)));
      }
    }
    sum = R.cadd(sum, v);
  }
  return sum;
}
const LADDER = [80, 200, 600];
/** The sign of a real number, certified; null if it could not be told from zero. */
function signOf(a: Num): 1 | -1 | null {
  if (isZero(a)) return null;
  for (const bits of LADDER) {
    const R = new Reals(bits);
    try {
      const s = R.sign(value(R, a).re);
      if (s) return s;
    } catch (e) {
      if (!(e instanceof NeedMoreDigits)) throw e;
    }
  }
  return null;
}
const halfTurns = (n: bigint): Num => make([{ c: algMul(AI, algRat(rat(n))), m: IPI.terms[0].m }]);
/**
 * The whole number k that puts the imaginary part of a − 2πik above −π and at most at π, certified. An edge can only
 * be told from its neighbourhood exactly, so when the digits run out there the normal form has to settle it.
 */
function turnsOf(a: Num): bigint {
  for (const bits of [160, 400, 1000]) {
    const R = new Reals(bits);
    const t = R.add(R.div(value(R, a).im, R.scale(R.pi(), B2)), R.ratio(B1, B2));
    // k < t ≤ k + 1, so k = ⌈t⌉ − 1.
    const up = (m: bigint) => -(-m >> R.P);
    const [low, high] = [up(t.m - t.r), up(t.m + t.r)];
    if (low === high) return low - B1;
    if (high === low + B1) {
      const imaginary = make(a.terms.flatMap(({ c, m }) => (m.every(([x]) => x.real) ? [{ c: new Map([...c].filter(([k]) => k & 1)), m }] : [{ c, m }])));
      if (isZero(sub(imaginary, halfTurns(B2 * low - B1)))) return low - B1;
    }
  }
  throw new Beyond(`This page could not tell which branch of the logarithm to take for e^(${numText(a)})`);
}

/* ------------------------------------------------------------ exp and log */

/** e^(πi·q) for the angles whose cosine is built from square roots: multiples of 15°. */
function rootOfUnity(q: Rat): Alg {
  if (B12 % q.d) throw new Beyond(`e^(${ratText(q)}·iπ) is algebraic, but this page only knows the angles that are multiples of 15 degrees`);
  let k = Number(((q.n * (B12 / q.d)) % B24 + B24) % B24);
  const quarter = algAdd(algRoot(rat(6)), algRoot(rat(2)));
  const other = algAdd(algRoot(rat(6)), algNeg(algRoot(rat(2))));
  const step = algAdd(algMul(algRat(rat(1, 4)), quarter), algMul(AI, algMul(algRat(rat(1, 4)), other)));
  let out = A1;
  for (; k; k--) out = algMul(out, step);
  return out;
}

function expAtom(of: Num): Atom {
  const real = isRealForm(of);
  return { id: `E${of.key}`, kind: 'exp', of, real, positive: real };
}
function logAtom(of: Num): Atom {
  const id = `L${of.key}`;
  const above = signOf(sub(of, ONE));
  // Every atom has to be a number that is certainly not 0, or dividing by it could pass for a proof.
  if (!above) throw new Beyond(`This page could not tell ${numText(of)} from 1, so it will not work with its logarithm`);
  return { id, kind: 'log', of, real: true, positive: above === 1 };
}

/** w^q for a fraction q, where it is a single positive term. */
function power(w: Num, q: Rat): Num {
  if (q.d === B1) return powInt(w, q.n);
  const alg = asAlg(w);
  const r = alg && isRational(alg);
  if (r && r.n > B0 && q.d === B2) return powInt(fromAlg(algRoot(r)), q.n);
  if (w.terms.length === 1) {
    const [{ c, m }] = w.terms;
    const cr = isRational(c);
    if (cr && cr.n > B0 && m.every(([a]) => a.positive) && (q.d === B2 || (cr.n === B1 && cr.d === B1))) {
      const root = cr.n === B1 && cr.d === B1 ? ONE : powInt(fromAlg(algRoot(cr)), q.n);
      return mul(root, make([{ c: A1, m: monoPow(m, q) }]));
    }
  }
  throw new Beyond(`This page has no exact form for (${numText(w)})^(${ratText(q)})`);
}

export function exp(w: Num): Num {
  let out = ONE;
  for (const { c, m } of w.terms)
    for (const [k, q] of c) {
      const imaginary = !!(k & 1);
      const plain = k >> 1 === 1;
      const only = m.length === 1 && m[0][1].n === B1 && m[0][1].d === B1 ? m[0][0] : null;
      if (plain && imaginary && only?.kind === 'pi') out = mul(out, fromAlg(rootOfUnity(q)));
      else if (plain && !imaginary && only?.kind === 'log') out = mul(out, power(only.of!, q));
      else out = mul(out, single(expAtom(make([{ c: new Map([[k, R1]]), m }])), q));
    }
  return out;
}

const logOfPrimes = (r: Rat): Num => {
  let out = ZERO;
  for (const [n, s] of [[r.n, 1], [r.d, -1]] as const)
    for (const [p, k] of primesOf(n)) out = add(out, make([{ c: algRat(rat(s * k)), m: [[logAtom(fromRat(rat(p))), R1]] }]));
  return out;
};
const HALF = algRat(rat(1, 2));

/** The principal logarithm: imaginary part above −π and at most π. */
export function log(w: Num): Num {
  if (isZero(w)) throw new Error('Logarithm of zero');
  let out = ZERO;
  if (w.terms.length === 1) {
    let { c } = w.terms[0];
    const { m } = w.terms[0];
    if (!isReal(c)) {
      const turned = algMul(c, algNeg(AI));
      if (!isReal(turned)) throw new Beyond(`This page has no exact form for the logarithm of ${numText(w)}`);
      c = turned;
      out = make([{ c: algMul(HALF, AI), m: IPI.terms[0].m }]);
    }
    if (signOf(fromAlg(c)) === -1) {
      c = algNeg(c);
      out = add(out, IPI);
    }
    // √d = d^(1/2), so a single root is a power of primes too.
    if (c.size === 1) {
      const [[k, v]] = c;
      out = add(out, add(logOfPrimes(v), mul(fromAlg(HALF), logOfPrimes(rat(k >> 1)))));
    } else out = add(out, single(logAtom(fromAlg(c))));
    for (const [a, p] of m) {
      const times = fromRat(p);
      if (a.kind === 'exp') out = add(out, mul(times, a.of!));
      else if (a.positive) out = add(out, mul(times, single(logAtom(single(a)))));
      else {
        if (p.d !== B1) throw new Beyond('A fractional power of a negative number');
        out = add(out, mul(times, add(IPI, single(logAtom(neg(single(a)))))));
      }
    }
  } else {
    if (!isRealForm(w)) throw new Beyond(`This page has no exact form for the logarithm of ${numText(w)}`);
    const s = signOf(w);
    if (!s) throw new Beyond(`This page could not tell ${numText(w)} from zero, so it will not take the logarithm`);
    out = s > 0 ? single(logAtom(w)) : add(IPI, single(logAtom(neg(w))));
  }
  // Back to the principal branch.
  if (isRealForm(out)) return out;
  const k = turnsOf(out);
  return k ? sub(out, halfTurns(B2 * k)) : out;
}

function pow(a: Num, b: Num): Num {
  const e = asAlg(b);
  const q = e && isRational(e);
  if (q && q.d === B1) return powInt(a, q.n);
  if (isZero(a)) {
    if (q && q.n > B0) return ZERO;
    throw new Error('Zero to a power that is not a positive fraction');
  }
  if (q && q.d === B2) {
    const base = asAlg(a);
    const r = base && isRational(base);
    if (r) return powInt(fromAlg(algRoot(r)), q.n);
  }
  return exp(mul(b, log(a)));
}

/* ------------------------------------------------------------ text */

const bare = (s: string): boolean => /^[^\s+−/^·]*$/.test(s) || /^√\d+$/.test(s);
const wrap = (s: string): string => (bare(s) ? s : `(${s})`);

function expText(of: Num, p: Rat): string {
  // e^(√2 log 2) reads better as 2^√2.
  const [{ c, m }] = of.terms;
  const at = m.findIndex(([a, q]) => a.kind === 'log' && q.n === B1 && q.d === B1);
  const base = at < 0 ? 'e' : wrap(numText(m[at][0].of!));
  const rest = make([{ c: algMul(c, algRat(p)), m: at < 0 ? m : m.filter((_, i) => i !== at) }]);
  const top = numText(rest);
  return top === '1' ? base : `${base}^${[...top].length === 1 ? top : `(${top})`}`;
}
export function atomText(a: Atom, p: Rat = R1): string {
  if (a.kind === 'exp') return expText(a.of!, p);
  const inside = a.kind === 'pi' ? 'π' : `log ${wrap(numText(a.of!))}`;
  if (p.n === B1 && p.d === B1) return inside;
  const top = ratText(p);
  return `${a.kind === 'pi' ? inside : `(${inside})`}^${top.length === 1 ? top : `(${top})`}`;
}
function monoText(m: Mono): string {
  const order = [...m].sort(([a], [b]) => Number(a.kind === 'log') - Number(b.kind === 'log'));
  return order.map(([a, p]) => atomText(a, p)).join('·');
}
export function numText(a: Num): string {
  if (isZero(a)) return '0';
  const parts: string[] = [];
  const kinds = { pi: 0, exp: 1, log: 2 };
  const lead = (t: Term) => (t.m.length ? Math.max(...t.m.map(([x]) => kinds[x.kind])) : -1);
  const lengths = [...a.terms].sort((s, t) => s.m.length - t.m.length || lead(s) - lead(t));
  for (const { c, m } of lengths) {
    const body = monoText(m);
    if (!body) {
      const t = algText(c);
      parts.push(parts.length ? (t.startsWith('−') ? ` − ${t.slice(1)}` : ` + ${t}`) : t);
    } else if (c.size === 1) {
      const [[k, v]] = c;
      const factor = rootText(k, { n: v.n, d: B1 });
      const whole = factor === '1' ? body : factor === 'i' && body === 'π' ? 'iπ' : `${factor}·${body}`;
      const sign = v.n < B0 ? (parts.length ? ' − ' : '−') : parts.length ? ' + ' : '';
      parts.push(`${sign}${whole}${v.d > B1 ? `/${v.d}` : ''}`);
    } else parts.push(`${parts.length ? ' + ' : ''}(${algText(c)})·${body}`);
  }
  return parts.join('');
}

/* ------------------------------------------------------------ reading what was typed */

/** Exact form of a parsed formula with no variables. */
export const normalise = (e: Expr): Num =>
  evaluateWith<Num>(e, {
    rat: fromRat,
    pi: PI,
    e: single(expAtom(ONE)),
    i: fromAlg(AI),
    add, sub, neg, mul, pow, exp, log,
    div: (a, b) => mul(a, inverse(b)),
    sqrt: (a) => pow(a, fromRat(rat(1, 2))),
  });
