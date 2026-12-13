
const ZERO = BigInt(0);
const ONE = BigInt(1);
/**
 * Polynomials in integer variables with integer coefficients, exactly (BigInt), for the Direct
 * Proof lesson. Parity and divisibility arguments are algebra on such polynomials: “n is odd”
 * means n = 2k + 1 for an integer k, and “mn is odd” is the identity
 * (2a + 1)(2b + 1) = 2(2ab + a + b) + 1.
 *
 * Two checks are exact and are labelled as such in the demos:
 *  - an identity between two polynomials is checked by expanding both sides (a symbolic proof);
 *  - “d divides P for every integer value of the variables” is checked on every residue class
 *    mod d, which is a complete proof by cases, because P(x + d) ≡ P(x) (mod d) for a
 *    polynomial with integer coefficients.
 * Evaluating at sample values is offered alongside as a spot check, never as a proof.
 */

/** A monomial is a sorted list of [variable, exponent ≥ 1]; its key is e.g. "a^2 b". */
export type Poly = Map<string, bigint>;

const MAX_DEGREE = 40;
const MAX_TERMS = 400;
const MAX_INPUT_LENGTH = 160;

function parseKey(key: string): [string, number][] {
  if (!key) return [];
  return key.split(' ').map((part) => {
    const [v, e] = part.split('^');
    return [v, e ? Number(e) : 1];
  });
}

function makeKey(factors: [string, number][]): string {
  return factors
    .filter(([, e]) => e > 0)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([v, e]) => (e === 1 ? v : `${v}^${e}`))
    .join(' ');
}

const degreeOf = (key: string) => parseKey(key).reduce((s, [, e]) => s + e, 0);

function clean(p: Poly): Poly {
  for (const [k, c] of p) if (c === ZERO) p.delete(k);
  if (p.size > MAX_TERMS) throw new RangeError(`More than ${MAX_TERMS} terms: try a smaller expression`);
  return p;
}

export const constant = (c: bigint | number): Poly => clean(new Map([['', BigInt(c)]]));
export const variable = (name: string): Poly => new Map([[name, ONE]]);

export function add(p: Poly, q: Poly): Poly {
  const r = new Map(p);
  for (const [k, c] of q) r.set(k, (r.get(k) ?? ZERO) + c);
  return clean(r);
}

export const scale = (p: Poly, s: bigint): Poly => clean(new Map([...p].map(([k, c]) => [k, c * s])));
export const sub = (p: Poly, q: Poly): Poly => add(p, scale(q, -ONE));

function mul(p: Poly, q: Poly): Poly {
  const r: Poly = new Map();
  for (const [k1, c1] of p) {
    for (const [k2, c2] of q) {
      const exps = new Map<string, number>();
      for (const [v, e] of [...parseKey(k1), ...parseKey(k2)]) exps.set(v, (exps.get(v) ?? 0) + e);
      const key = makeKey([...exps]);
      if (degreeOf(key) > MAX_DEGREE) throw new RangeError(`Degree above ${MAX_DEGREE}: try a smaller expression`);
      r.set(key, (r.get(key) ?? ZERO) + c1 * c2);
    }
  }
  return clean(r);
}

function pow(p: Poly, e: number): Poly {
  let r = constant(1);
  for (let k = 0; k < e; k++) r = mul(r, p);
  return r;
}

export function equal(p: Poly, q: Poly): boolean {
  return sub(p, q).size === 0;
}

export function variablesOf(p: Poly): string[] {
  const vs = new Set<string>();
  for (const k of p.keys()) for (const [v] of parseKey(k)) vs.add(v);
  return [...vs].sort();
}

export function evaluatePoly(p: Poly, values: Record<string, bigint>): bigint {
  let total = ZERO;
  for (const [k, c] of p) {
    let term = c;
    for (const [v, e] of parseKey(k)) term *= (values[v] ?? ZERO) ** BigInt(e);
    total += term;
  }
  return total;
}

/** Substitute polynomials for variables, e.g. m ↦ 2a + 1. */
export function substitute(p: Poly, map: Record<string, Poly>): Poly {
  let r: Poly = new Map();
  for (const [k, c] of p) {
    let term = constant(c);
    for (const [v, e] of parseKey(k)) term = mul(term, pow(map[v] ?? variable(v), e));
    r = add(r, term);
  }
  return r;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (e: number) => String(e).replace(/\d/g, (d) => SUPERSCRIPTS[Number(d)]);

function formatMonomial(key: string): string {
  return parseKey(key)
    .map(([v, e]) => (e === 1 ? v : `${v}${sup(e)}`))
    .join('');
}

/** Order terms by degree, highest first, then alphabetically, constant last. */
function sortedTerms(p: Poly): [string, bigint][] {
  return [...p].sort(([a], [b]) => degreeOf(b) - degreeOf(a) || (a < b ? -1 : a > b ? 1 : 0));
}

/** The polynomial in the usual notation, e.g. "4ab + 2a + 2b + 1". */
export function formatPoly(p: Poly): string {
  const terms = sortedTerms(p);
  if (terms.length === 0) return '0';
  return terms
    .map(([k, c], i) => {
      const neg = c < ZERO;
      const abs = neg ? -c : c;
      const body = k === '' ? String(abs) : `${abs === ONE ? '' : String(abs)}${formatMonomial(k)}`;
      if (i === 0) return neg ? `−${body}` : body;
      return `${neg ? ' − ' : ' + '}${body}`;
    })
    .join('');
}

const absBig = (x: bigint) => (x < ZERO ? -x : x);
function gcd(a: bigint, b: bigint): bigint {
  let x = absBig(a);
  let y = absBig(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

/**
 * Write p = d·q + r with r an integer constant in [0, d), when every non-constant coefficient of
 * p is a multiple of d. This is the algebraic form of “p leaves remainder r on division by d for
 * every value of the variables”. Returns null when the coefficients do not allow it.
 */
export function divideOut(p: Poly, d: number): { q: Poly; r: bigint } | null {
  const D = BigInt(d);
  if (D <= ZERO) return null;
  const c0 = p.get('') ?? ZERO;
  const r = ((c0 % D) + D) % D;
  const q: Poly = new Map();
  for (const [k, c] of p) {
    const value = k === '' ? c - r : c;
    if (value % D !== ZERO) return null;
    if (value !== ZERO) q.set(k, value / D);
  }
  return { q, r };
}

/** "2(2ab + a + b) + 1", from divideOut. */
export function formatDivided(d: number, q: Poly, r: bigint): string {
  const inner = formatPoly(q);
  const lead = q.size === 1 && !inner.includes(' ') && !inner.startsWith('−') ? `${d}·${inner}` : `${d}(${inner})`;
  if (q.size === 0) return String(r);
  return r === ZERO ? lead : `${lead} + ${r}`;
}

/** The gcd of all coefficients (0 for the zero polynomial). */
export function content(p: Poly): bigint {
  let g = ZERO;
  for (const c of p.values()) g = gcd(g, c);
  return g;
}

export interface ResidueCheck {
  /** Every assignment of residues was checked. */
  complete: boolean;
  /** Number of residue classes checked. */
  cases: number;
  /** The remainders of p mod d that occur, sorted. */
  remainders: number[];
  /** A residue assignment where p is not 0 mod d, if any. */
  counterexample: Record<string, number> | null;
}

/** Residue classes checked at most, and term evaluations (cases × terms) at most, per check. */
const MAX_RESIDUE_CASES = 100_000;
const MAX_RESIDUE_WORK = 200_000;

/**
 * Check p mod d on every assignment of residues 0, …, d − 1 to the variables. Since p has integer
 * coefficients this decides p ≡ 0 (mod d) for all integer values: a complete proof by cases.
 */
export function residueCheck(p: Poly, d: number): ResidueCheck {
  const vars = variablesOf(p);
  const D = BigInt(d);
  const total = d ** vars.length;
  if (d < 1 || !Number.isInteger(d) || total > MAX_RESIDUE_CASES || total * Math.max(1, p.size) > MAX_RESIDUE_WORK) return { complete: false, cases: 0, remainders: [], counterexample: null };
  const seen = new Set<number>();
  let counterexample: Record<string, number> | null = null;
  for (let idx = 0; idx < total; idx++) {
    const values: Record<string, bigint> = {};
    let rest = idx;
    for (const v of vars) {
      values[v] = BigInt(rest % d);
      rest = Math.floor(rest / d);
    }
    const r = Number(((evaluatePoly(p, values) % D) + D) % D);
    seen.add(r);
    if (r !== 0 && !counterexample) counterexample = Object.fromEntries(vars.map((v) => [v, Number(values[v])]));
  }
  return { complete: true, cases: total, remainders: [...seen].sort((a, b) => a - b), counterexample };
}

/**
 * p reduced modulo a prime q as a function on the integers: coefficients taken mod q, and each
 * power xᵉ (e ≥ 1) lowered to x^(1 + (e − 1) mod (q − 1)), since x^q ≡ x (mod q) for every integer x
 * (Fermat’s little theorem). Reduced polynomials with every exponent below q are distinct as
 * functions on residues, so p ≡ 0 (mod q) for all integer values exactly when the result is the
 * zero polynomial. This decides the question however many letters p has, without enumerating
 * residue classes. Returns null if q is not a prime below 1000.
 */
export function reduceModPrime(p: Poly, q: number): Poly | null {
  if (!Number.isInteger(q) || q < 2 || q > 1000) return null;
  for (let k = 2; k * k <= q; k++) if (q % k === 0) return null;
  const Q = BigInt(q);
  const out: Poly = new Map();
  for (const [key, c] of p) {
    const reducedKey = makeKey(parseKey(key).map(([v, e]) => [v, 1 + ((e - 1) % (q - 1))]));
    out.set(reducedKey, ((out.get(reducedKey) ?? ZERO) + c) % Q);
  }
  for (const [k, c] of out) if (((c % Q) + Q) % Q === ZERO) out.delete(k);
  return out;
}

// ---------------------------------------------------------------------------------------------
// Parsing

export type PolyParse = { ok: true; poly: Poly } | { ok: false; error: string };

const SUPERSCRIPT_DIGITS: Record<string, string> = Object.fromEntries([...SUPERSCRIPTS].map((s, i) => [s, String(i)]));

type Tok = { t: 'num'; v: bigint } | { t: 'var'; v: string } | { t: 'op'; v: string } | { t: 'pow'; v: number };

function tokenise(src: string, allowed: readonly string[] | null): Tok[] | string {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
    } else if (/\d/.test(ch)) {
      let j = i;
      while (j < src.length && /\d/.test(src[j])) j++;
      if (j - i > 30) return 'That number is too long';
      out.push({ t: 'num', v: BigInt(src.slice(i, j)) });
      i = j;
    } else if (/[a-z]/.test(ch)) {
      if (allowed && !allowed.includes(ch)) return `Use only the letters ${allowed.join(', ')}`;
      out.push({ t: 'var', v: ch });
      i++;
    } else if (ch in SUPERSCRIPT_DIGITS) {
      let j = i;
      while (j < src.length && src[j] in SUPERSCRIPT_DIGITS) j++;
      out.push({ t: 'pow', v: Number([...src.slice(i, j)].map((c) => SUPERSCRIPT_DIGITS[c]).join('')) });
      i = j;
    } else if ('+-−*·×^()'.includes(ch)) {
      out.push({ t: 'op', v: ch === '−' ? '-' : ch === '·' || ch === '×' ? '*' : ch });
      i++;
    } else {
      return `“${ch}” is not something I can read here: use numbers, letters, + − × ^ and brackets`;
    }
  }
  return out;
}

/**
 * Parse an integer polynomial such as "(2a + 1)(2b + 1)", "4ab+2a+2b+1", "2(2a^2 + 2a)" or
 * "n³ − n". Multiplication may be written ×, ·, * or left implicit; powers as ^k or superscripts.
 */
export function parsePoly(src: string, allowed: readonly string[] | null = null): PolyParse {
  if (src.length > MAX_INPUT_LENGTH) return { ok: false, error: `Keep it under ${MAX_INPUT_LENGTH} characters` };
  if (!src.trim()) return { ok: false, error: 'Type an expression' };
  const tokenised = tokenise(src, allowed);
  if (typeof tokenised === 'string') return { ok: false, error: tokenised };
  const tokens: Tok[] = tokenised;
  let pos = 0;
  const fail = (m: string): never => {
    throw new SyntaxError(m);
  };
  const isOp = (v: string) => tokens[pos]?.t === 'op' && tokens[pos].v === v;

  function expr(): Poly {
    let neg = false;
    if (isOp('+') || isOp('-')) neg = tokens[pos++].v === '-';
    let p = term();
    if (neg) p = scale(p, -ONE);
    while (isOp('+') || isOp('-')) {
      const minus = tokens[pos++].v === '-';
      const t = term();
      p = minus ? sub(p, t) : add(p, t);
    }
    return p;
  }
  function term(): Poly {
    let p = power();
    for (;;) {
      if (isOp('*')) {
        pos++;
        p = mul(p, power());
      } else if (tokens[pos] && (tokens[pos].t === 'num' || tokens[pos].t === 'var' || isOp('('))) {
        p = mul(p, power());
      } else return p;
    }
  }
  function power(): Poly {
    const base = atom();
    let e: number | null = null;
    if (tokens[pos]?.t === 'pow') e = (tokens[pos++] as { v: number }).v;
    else if (isOp('^')) {
      pos++;
      const t = tokens[pos++];
      if (!t || t.t !== 'num') fail('A power needs a whole-number exponent');
      e = Number((t as { v: bigint }).v);
    }
    if (e === null) return base;
    if (e > MAX_DEGREE) fail(`Exponents above ${MAX_DEGREE} are not allowed`);
    return pow(base, e);
  }
  function atom(): Poly {
    const t = tokens[pos++];
    if (!t) return fail('The expression ends too early');
    if (t.t === 'num') return constant(t.v);
    if (t.t === 'var') return variable(t.v);
    if (t.t === 'op' && t.v === '(') {
      const p = expr();
      if (!isOp(')')) fail('A bracket is not closed');
      pos++;
      return p;
    }
    if (t.t === 'op' && t.v === '-') return scale(power(), -ONE);
    return fail(t.t === 'op' && t.v === ')' ? 'There is an extra closing bracket' : 'Something is missing before an operator');
  }

  try {
    const poly = expr();
    if (pos < tokens.length) return { ok: false, error: isOp(')') ? 'There is an extra closing bracket' : 'Something is out of place' };
    return { ok: true, poly };
  } catch (e) {
    if (e instanceof SyntaxError || e instanceof RangeError) return { ok: false, error: e.message };
    return { ok: false, error: 'That expression could not be read' };
  }
}
