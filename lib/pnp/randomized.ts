/**
 * Randomised algorithms, and what it would take to do without the coins.
 *
 *  - Arithmetic expressions as trees: evaluation modulo a prime, exact
 *    expansion for small cases, and the Schwartz–Zippel identity test.
 *  - The Edmonds matrix of a bipartite graph: a perfect matching exists
 *    exactly when its determinant is a non-zero polynomial.
 *  - The Fermat and Miller–Rabin primality tests, with witness counts.
 *  - Amplification by majority vote, exactly and by simulation.
 *  - Two toy pseudorandom generators with 8-bit seeds, the statistical tests
 *    that tell them apart, and exhaustive enumeration of seeds and of coins.
 *
 * Field arithmetic uses plain doubles, so every modulus used for expressions
 * and determinants must be a prime below 2^26. Primality testing uses BigInt,
 * with a fast path in doubles for numbers below 2^26.
 */
import { finv, fmod, fpow } from './field';

// ---------------------------------------------------------------------------
// Expressions
// ---------------------------------------------------------------------------

export type Expr =
  | { kind: 'const'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'add'; terms: Expr[] }
  | { kind: 'mul'; factors: Expr[] }
  | { kind: 'neg'; arg: Expr }
  | { kind: 'pow'; base: Expr; exp: number }
  | { kind: 'det'; rows: Expr[][] };

export type Env = Record<string, number>;

const num = (value: number): Expr => ({ kind: 'const', value });
const variable = (name: string): Expr => ({ kind: 'var', name });
const add = (...terms: Expr[]): Expr => ({ kind: 'add', terms });
const mul = (...factors: Expr[]): Expr => ({ kind: 'mul', factors });
const neg = (arg: Expr): Expr => ({ kind: 'neg', arg });
const sub = (a: Expr, b: Expr): Expr => add(a, neg(b));
const pow = (base: Expr, exp: number): Expr => ({ kind: 'pow', base, exp });
const det = (rows: Expr[][]): Expr => ({ kind: 'det', rows });

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const MAX_EXPONENT = 60;

function scriptDigits(n: number, digits: string): string {
  return String(n)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}

/**
 * Parse a polynomial expression: + − * ^, brackets, whole numbers, and
 * variables that are one letter with an optional index (x, y, x1, x₁).
 * Multiplication may be written by juxtaposition: 2xy, (x + 1)(x − 1).
 * Throws an Error with a readable message when the text is not an expression.
 */
export function parseExpr(text: string): Expr {
  const src = text.replace(/\s+/g, '');
  if (src.length === 0) throw new Error('Type an expression.');
  if (src.length > 240) throw new Error('Keep the expression under 240 characters.');
  let i = 0;

  const digitsAt = (alphabet: string): string => {
    let out = '';
    while (i < src.length) {
      const plain = src[i] >= '0' && src[i] <= '9' ? src[i] : null;
      const scripted = alphabet.indexOf(src[i]);
      if (alphabet === '' && plain) out += plain;
      else if (alphabet !== '' && scripted >= 0) out += String(scripted);
      else if (alphabet === SUBSCRIPTS && plain) out += plain;
      else break;
      i++;
    }
    return out;
  };

  const exponent = (base: Expr): Expr => {
    let digits = '';
    if (src[i] === '^') {
      i++;
      digits = digitsAt('');
      if (digits === '') throw new Error('An exponent must be a whole number, as in x^3.');
    } else if (SUPERSCRIPTS.includes(src[i] ?? ' ')) {
      digits = digitsAt(SUPERSCRIPTS);
    } else return base;
    const exp = Number(digits);
    if (exp > MAX_EXPONENT) throw new Error(`Exponents go up to ${MAX_EXPONENT}.`);
    return exponent(pow(base, exp));
  };

  const atom = (): Expr => {
    const c = src[i];
    if (c === undefined) throw new Error('The expression ends too soon.');
    if (c === '(') {
      i++;
      const inner = sum();
      if (src[i] !== ')') throw new Error('A bracket is not closed.');
      i++;
      return exponent(inner);
    }
    if (c >= '0' && c <= '9') {
      const digits = digitsAt('');
      if (digits.length > 9) throw new Error('Keep numbers under a billion.');
      return exponent(num(Number(digits)));
    }
    if (/[a-zA-Z]/.test(c)) {
      i++;
      if (src[i] === '_') i++;
      return exponent(variable(c + digitsAt(SUBSCRIPTS)));
    }
    throw new Error(`Unexpected “${c}”.`);
  };

  const startsAtom = (): boolean => i < src.length && /[a-zA-Z0-9(]/.test(src[i]);

  const product = (): Expr => {
    const factors: Expr[] = [];
    let negative = false;
    while (src[i] === '-' || src[i] === '−') {
      negative = !negative;
      i++;
    }
    factors.push(atom());
    for (;;) {
      if (src[i] === '*' || src[i] === '·' || src[i] === '×') {
        i++;
        factors.push(atom());
      } else if (startsAtom()) factors.push(atom());
      else break;
    }
    const body = factors.length === 1 ? factors[0] : mul(...factors);
    return negative ? neg(body) : body;
  };

  function sum(): Expr {
    const terms: Expr[] = [product()];
    for (;;) {
      if (src[i] === '+') {
        i++;
        terms.push(product());
      } else if (src[i] === '-' || src[i] === '−') {
        i++;
        terms.push(neg(product()));
      } else break;
    }
    return terms.length === 1 ? terms[0] : add(...terms);
  }

  const result = sum();
  if (i < src.length) throw new Error(src[i] === ')' ? 'A bracket is closed that was never opened.' : `Unexpected “${src[i]}”.`);
  return result;
}

function variableLabel(name: string): string {
  const index = name.slice(1);
  return index === '' ? name : name[0] + scriptDigits(Number(index), SUBSCRIPTS);
}

/** An expression in ordinary notation, with Unicode subscripts and superscripts; parseExpr reads it back. */
export function formatExpr(e: Expr, parent = 0): string {
  const wrap = (text: string, level: number) => (parent > level ? `(${text})` : text);
  switch (e.kind) {
    case 'const':
      return e.value < 0 ? wrap(`−${-e.value}`, 1) : String(e.value);
    case 'var':
      return variableLabel(e.name);
    case 'add': {
      let out = formatExpr(e.terms[0], 1);
      for (const term of e.terms.slice(1)) {
        if (term.kind === 'neg') out += ` − ${formatExpr(term.arg, 2)}`;
        else if (term.kind === 'const' && term.value < 0) out += ` − ${-term.value}`;
        else out += ` + ${formatExpr(term, 1)}`;
      }
      return wrap(out, 1);
    }
    case 'mul': {
      let out = '';
      for (const factor of e.factors) {
        const text = formatExpr(factor, 3);
        out += out !== '' && /^[0-9]/.test(text) ? `·${text}` : text;
      }
      return wrap(out, 2);
    }
    case 'neg':
      return wrap(`−${formatExpr(e.arg, 3)}`, 1);
    case 'pow':
      return wrap(`${formatExpr(e.base, 4)}${scriptDigits(e.exp, SUPERSCRIPTS)}`, 3);
    case 'det':
      return `det[${e.rows.map((row) => row.map((entry) => formatExpr(entry)).join(', ')).join('; ')}]`;
  }
}

function children(e: Expr): Expr[] {
  switch (e.kind) {
    case 'const':
    case 'var':
      return [];
    case 'add':
      return e.terms;
    case 'mul':
      return e.factors;
    case 'neg':
      return [e.arg];
    case 'pow':
      return [e.base];
    case 'det':
      return e.rows.flat();
  }
}

/** The variables an expression mentions, in a stable order (by letter, then index). */
export function variablesOf(...exprs: Expr[]): string[] {
  const seen = new Set<string>();
  const walk = (e: Expr) => {
    if (e.kind === 'var') seen.add(e.name);
    for (const child of children(e)) walk(child);
  };
  exprs.forEach(walk);
  return [...seen].sort((a, b) => Number(a.slice(1) || 0) - Number(b.slice(1) || 0) || a.localeCompare(b));
}

/** Determinant of a square matrix over F_p (p prime), by Gaussian elimination. Zero for a singular matrix. */
export function detMod(matrix: readonly (readonly number[])[], p: number): number {
  const n = matrix.length;
  const a = matrix.map((row) => row.map((value) => fmod(value, p)));
  let result = 1;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    while (pivot < n && a[pivot][col] === 0) pivot++;
    if (pivot === n) return 0;
    if (pivot !== col) {
      [a[pivot], a[col]] = [a[col], a[pivot]];
      result = (p - result) % p;
    }
    result = (result * a[col][col]) % p;
    const inverse = finv(a[col][col], p);
    for (let row = col + 1; row < n; row++) {
      if (a[row][col] === 0) continue;
      const factor = (a[row][col] * inverse) % p;
      for (let k = col; k < n; k++) a[row][k] = fmod(a[row][k] - factor * a[col][k], p);
    }
  }
  return result;
}

/** Arithmetic operations Gaussian elimination spends on an n × n determinant: about 2n³/3. */
function eliminationOperations(n: number): number {
  let ops = n; // one inversion per pivot (the last is not needed), and n − 1 products along the diagonal
  for (let col = 0; col < n; col++) ops += (n - col - 1) * (1 + 2 * (n - col - 1));
  return ops;
}

/** The value of an expression at a point, modulo the prime p. */
export function evalExpr(e: Expr, env: Env, p: number): number {
  switch (e.kind) {
    case 'const':
      return fmod(e.value, p);
    case 'var': {
      const value = env[e.name];
      if (value === undefined) throw new Error(`No value for ${e.name}`);
      return value;
    }
    case 'add': {
      let total = 0;
      for (const term of e.terms) total = (total + evalExpr(term, env, p)) % p;
      return total;
    }
    case 'mul': {
      let total = 1;
      for (const factor of e.factors) total = (total * evalExpr(factor, env, p)) % p;
      return total;
    }
    case 'neg':
      return (p - evalExpr(e.arg, env, p)) % p;
    case 'pow':
      return fpow(evalExpr(e.base, env, p), e.exp, p);
    case 'det':
      return detMod(e.rows.map((row) => row.map((entry) => evalExpr(entry, env, p))), p);
  }
}

/** How many additions, multiplications and negations one evaluation of the expression performs. */
export function operationCount(e: Expr): number {
  const below = children(e).reduce((total, child) => total + operationCount(child), 0);
  switch (e.kind) {
    case 'const':
    case 'var':
      return 0;
    case 'add':
      return below + e.terms.length - 1;
    case 'mul':
      return below + e.factors.length - 1;
    case 'neg':
      return below + 1;
    case 'pow': {
      // Repeated squaring: one squaring per binary digit after the first, one more product per 1 digit after the first.
      const bits = e.exp.toString(2);
      return below + Math.max(0, bits.length - 1 + bits.split('1').length - 2);
    }
    case 'det':
      return below + eliminationOperations(e.rows.length);
  }
}

/**
 * An upper bound on the total degree of the polynomial an expression denotes,
 * read off the tree without expanding it.
 */
export function degreeBound(e: Expr): number {
  switch (e.kind) {
    case 'const':
      return 0;
    case 'var':
      return 1;
    case 'add':
      return Math.max(...e.terms.map(degreeBound));
    case 'mul':
      return e.factors.reduce((total, factor) => total + degreeBound(factor), 0);
    case 'neg':
      return degreeBound(e.arg);
    case 'pow':
      return degreeBound(e.base) * e.exp;
    case 'det':
      return e.rows.reduce((total, row) => total + Math.max(...row.map(degreeBound)), 0);
  }
}

/**
 * How many terms multiplying the expression out would write down before any
 * are collected: the cost of the obvious deterministic test. Sums add, products
 * multiply, and an n × n determinant sums over all n! permutations.
 */
export function expansionTerms(e: Expr): number {
  switch (e.kind) {
    case 'const':
    case 'var':
      return 1;
    case 'add':
      return e.terms.reduce((total, term) => total + expansionTerms(term), 0);
    case 'mul':
      return e.factors.reduce((total, factor) => total * expansionTerms(factor), 1);
    case 'neg':
      return expansionTerms(e.arg);
    case 'pow':
      return expansionTerms(e.base) ** e.exp;
    case 'det': {
      // The permanent of the matrix of term counts, by dynamic programming over column subsets.
      const n = e.rows.length;
      const counts = e.rows.map((row) => row.map(expansionTerms));
      let ways = new Map<number, number>([[0, 1]]);
      for (let row = 0; row < n; row++) {
        const next = new Map<number, number>();
        for (const [used, total] of ways) {
          for (let col = 0; col < n; col++) {
            if (used & (1 << col)) continue;
            const key = used | (1 << col);
            next.set(key, (next.get(key) ?? 0) + total * counts[row][col]);
          }
        }
        ways = next;
      }
      return ways.get((1 << n) - 1) ?? 0;
    }
  }
}

/** A node of an evaluated expression tree, for showing values flowing up from the leaves. */
export interface EvalNode {
  expr: Expr;
  value: number;
  children: EvalNode[];
}

/** Evaluate bottom-up and keep every intermediate value. The root's value equals evalExpr. */
export function evaluateTree(e: Expr, env: Env, p: number): EvalNode {
  const kids = children(e).map((child) => evaluateTree(child, env, p));
  const values = kids.map((kid) => kid.value);
  let value: number;
  switch (e.kind) {
    case 'const':
    case 'var':
      value = evalExpr(e, env, p);
      break;
    case 'add':
      value = values.reduce((total, v) => (total + v) % p, 0);
      break;
    case 'mul':
      value = values.reduce((total, v) => (total * v) % p, 1);
      break;
    case 'neg':
      value = (p - values[0]) % p;
      break;
    case 'pow':
      value = fpow(values[0], e.exp, p);
      break;
    case 'det': {
      const n = e.rows.length;
      value = detMod(Array.from({ length: n }, (_, r) => values.slice(r * n, (r + 1) * n)), p);
      break;
    }
  }
  return { expr: e, value, children: kids };
}

// ---- Exact expansion ------------------------------------------------------

/** A polynomial with integer coefficients: monomial key → coefficient. The key lists "name^exp" sorted by name. */
export type Expansion = Map<string, bigint>;

function monomialTimes(a: string, b: string): string {
  if (a === '') return b;
  if (b === '') return a;
  const powers = new Map<string, number>();
  for (const part of `${a} ${b}`.split(' ')) {
    const [name, exp] = part.split('^');
    powers.set(name, (powers.get(name) ?? 0) + Number(exp));
  }
  return [...powers.entries()]
    .sort(([x], [y]) => (x < y ? -1 : 1))
    .map(([name, exp]) => `${name}^${exp}`)
    .join(' ');
}

function plus(a: Expansion, b: Expansion, sign = BigInt(1)): Expansion {
  const out = new Map(a);
  for (const [key, c] of b) {
    const total = (out.get(key) ?? BigInt(0)) + sign * c;
    if (total === BigInt(0)) out.delete(key);
    else out.set(key, total);
  }
  return out;
}

function times(a: Expansion, b: Expansion, limit: number): Expansion | null {
  const out: Expansion = new Map();
  for (const [ka, ca] of a) {
    for (const [kb, cb] of b) {
      const key = monomialTimes(ka, kb);
      const total = (out.get(key) ?? BigInt(0)) + ca * cb;
      if (total === BigInt(0)) out.delete(key);
      else out.set(key, total);
    }
    if (out.size > limit) return null;
  }
  return out;
}

/**
 * Multiply an expression out completely, collecting like terms. Returns null
 * when more than `limit` terms would be needed along the way (or for a
 * determinant larger than 5 × 5): the honest "too big to expand".
 */
export function expand(e: Expr, limit = 4096): Expansion | null {
  switch (e.kind) {
    case 'const':
      return e.value === 0 ? new Map() : new Map([['', BigInt(e.value)]]);
    case 'var':
      return new Map([[`${e.name}^1`, BigInt(1)]]);
    case 'add': {
      let total: Expansion = new Map();
      for (const term of e.terms) {
        const part = expand(term, limit);
        if (!part) return null;
        total = plus(total, part);
        if (total.size > limit) return null;
      }
      return total;
    }
    case 'mul': {
      let total: Expansion | null = new Map([['', BigInt(1)]]);
      for (const factor of e.factors) {
        const part = expand(factor, limit);
        if (!part) return null;
        total = times(total, part, limit);
        if (!total) return null;
      }
      return total;
    }
    case 'neg': {
      const inner = expand(e.arg, limit);
      return inner && plus(new Map(), inner, -BigInt(1));
    }
    case 'pow': {
      const base = expand(e.base, limit);
      if (!base) return null;
      let total: Expansion | null = new Map([['', BigInt(1)]]);
      for (let k = 0; k < e.exp; k++) {
        total = times(total, base, limit);
        if (!total) return null;
      }
      return total;
    }
    case 'det': {
      const n = e.rows.length;
      if (n > 5) return null;
      const entries: Expansion[][] = [];
      for (const row of e.rows) {
        const parts = row.map((entry) => expand(entry, limit));
        if (parts.some((part) => part === null)) return null;
        entries.push(parts as Expansion[]);
      }
      // Laplace expansion along the top row of each minor.
      const minor = (row: number, cols: number[]): Expansion | null => {
        if (row === n) return new Map([['', BigInt(1)]]);
        let total: Expansion = new Map();
        for (let k = 0; k < cols.length; k++) {
          const rest = minor(row + 1, cols.filter((_, j) => j !== k));
          const term = rest && times(entries[row][cols[k]], rest, limit);
          if (!term) return null;
          total = plus(total, term, k % 2 === 0 ? BigInt(1) : -BigInt(1));
          if (total.size > limit) return null;
        }
        return total;
      };
      return minor(0, Array.from({ length: n }, (_, c) => c));
    }
  }
}

/** Evaluate an expanded polynomial at a point, modulo p. */
export function expansionEval(poly: Expansion, env: Env, p: number): number {
  const P = BigInt(p);
  let total = 0;
  for (const [key, c] of poly) {
    let term = Number(((c % P) + P) % P);
    if (key !== '') {
      for (const part of key.split(' ')) {
        const [name, exp] = part.split('^');
        term = (term * fpow(env[name], Number(exp), p)) % p;
      }
    }
    total = (total + term) % p;
  }
  return total;
}

/**
 * Are the two expressions the same polynomial? Decided by expanding both, so
 * the answer is certain; null when either is too big to expand.
 */
export function sameExpansion(left: Expr, right: Expr, limit = 4096): boolean | null {
  const a = expand(left, limit);
  const b = a && expand(right, limit);
  if (!a || !b) return null;
  return plus(a, b, -BigInt(1)).size === 0;
}

// ---- The identity test ------------------------------------------------------

/** A uniformly random value in {0, …, size − 1} for each variable. */
export function randomPoint(names: readonly string[], size: number, rng: () => number): Env {
  const env: Env = {};
  for (const name of names) env[name] = Math.floor(rng() * size);
  return env;
}

/** Evaluate both sides at one point and compare. Disagreement proves the polynomials differ. */
export function identityTest(left: Expr, right: Expr, env: Env, p: number): { left: number; right: number; agree: boolean } {
  const l = evalExpr(left, env, p);
  const r = evalExpr(right, env, p);
  return { left: l, right: r, agree: l === r };
}

/** In how many of `trials` uniformly random points of F_p the two sides agree. */
export function countAgreements(left: Expr, right: Expr, p: number, trials: number, rng: () => number): number {
  const names = variablesOf(left, right);
  let agreements = 0;
  for (let t = 0; t < trials; t++) if (identityTest(left, right, randomPoint(names, p, rng), p).agree) agreements++;
  return agreements;
}

/** Schwartz–Zippel: a non-zero polynomial of total degree d vanishes at a random point of Sⁿ with probability at most d/|S|. */
export function schwartzZippelBound(degree: number, size: number): number {
  return Math.min(1, degree / size);
}

export interface IdentityPreset {
  id: string;
  name: string;
  leftLabel: string;
  rightLabel: string;
  left: Expr;
  right: Expr;
  /** Whether the two sides are the same polynomial. */
  identical: boolean;
  note: string;
}

const indexed = (letter: string, i: number) => variable(`${letter}${i}`);

function product20(flipped: number | null): Expr {
  return mul(
    ...Array.from({ length: 20 }, (_, k) =>
      k + 1 === flipped ? sub(indexed('x', k + 1), indexed('y', k + 1)) : add(indexed('x', k + 1), indexed('y', k + 1)),
    ),
  );
}

const [A, B, C, D, E, F, G, H] = 'abcdefgh'.split('').map(variable);

export const IDENTITY_PRESETS: readonly IdentityPreset[] = [
  {
    id: 'square',
    name: 'A binomial square',
    leftLabel: '(x + y)²',
    rightLabel: 'x² + 2xy + y²',
    left: parseExpr('(x+y)^2'),
    right: parseExpr('x^2+2xy+y^2'),
    identical: true,
    note: 'The same polynomial written two ways. Every point agrees, in every field.',
  },
  {
    id: 'product',
    name: 'Twenty factors, one sign flipped',
    leftLabel: '(x₁ + y₁)(x₂ + y₂) ⋯ (x₂₀ + y₂₀)',
    rightLabel: 'the same product, with factor 13 changed to (x₁₃ − y₁₃)',
    left: product20(null),
    right: product20(13),
    identical: false,
    note: 'Multiplied out, each side has 2²⁰ terms, and half of them differ in sign. The two agree only where some factor is zero.',
  },
  {
    id: 'vanishing',
    name: 'A term that hides on small numbers',
    leftLabel: '(x + y)(x − y)',
    rightLabel: 'x² − y² + x(x − 1)(x − 2)(x − 3)(x − 4)y',
    left: parseExpr('(x+y)(x-y)'),
    right: parseExpr('x^2-y^2+x(x-1)(x-2)(x-3)(x-4)y'),
    identical: false,
    note: 'The extra term is zero whenever x is 0, 1, 2, 3 or 4. Modulo 5 those are all the numbers there are, so the test can never see it.',
  },
  {
    id: 'vandermonde',
    name: 'Vandermonde determinant',
    leftLabel: 'det of the 4 × 4 matrix with rows (1, xᵢ, xᵢ², xᵢ³)',
    rightLabel: '(x₂ − x₁)(x₃ − x₁)(x₄ − x₁)(x₃ − x₂)(x₄ − x₂)(x₄ − x₃)',
    left: det([1, 2, 3, 4].map((i) => [num(1), indexed('x', i), pow(indexed('x', i), 2), pow(indexed('x', i), 3)])),
    right: mul(
      ...[1, 2, 3].flatMap((i) => [2, 3, 4].filter((j) => j > i).map((j) => sub(indexed('x', j), indexed('x', i)))),
    ),
    identical: true,
    note: 'A classical identity. The determinant is evaluated numerically by elimination; nobody expands its 24 products.',
  },
  {
    id: 'det-product',
    name: 'det(AB) = det(A) det(B)',
    leftLabel: 'det(AB), for 2 × 2 matrices A = [a, b; c, d] and B = [e, f; g, h]',
    rightLabel: '(ad − bc)(eh − fg)',
    left: det([
      [add(mul(A, E), mul(B, G)), add(mul(A, F), mul(B, H))],
      [add(mul(C, E), mul(D, G)), add(mul(C, F), mul(D, H))],
    ]),
    right: mul(sub(mul(A, D), mul(B, C)), sub(mul(E, H), mul(F, G))),
    identical: true,
    note: 'Eight unknowns. The determinant of a product is the product of the determinants.',
  },
];

// ---------------------------------------------------------------------------
// Perfect matchings and the Edmonds matrix
// ---------------------------------------------------------------------------

/** adj[i][j] says whether left vertex i is joined to right vertex j. */
export type Bipartite = boolean[][];

export function randomBipartite(n: number, density: number, rng: () => number): Bipartite {
  return Array.from({ length: n }, () => Array.from({ length: n }, () => rng() < density));
}

/**
 * The Edmonds matrix with a random number substituted for each edge's
 * variable: entry (i, j) is a random element of {1, …, p − 1} when i–j is an
 * edge and 0 otherwise.
 */
export function edmondsSubstitution(adj: Bipartite, p: number, rng: () => number): number[][] {
  return adj.map((row) => row.map((edge) => (edge ? 1 + Math.floor(rng() * (p - 1)) : 0)));
}

/**
 * A perfect matching by exhaustive search, with the number of partial
 * assignments the search looked at. match[i] is the right vertex given to
 * left vertex i.
 */
export function findPerfectMatching(adj: Bipartite): { matching: number[] | null; visited: number } {
  const n = adj.length;
  const match: number[] = [];
  let visited = 0;
  const place = (row: number, used: number): boolean => {
    if (row === n) return true;
    for (let col = 0; col < n; col++) {
      if (!adj[row][col] || used & (1 << col)) continue;
      visited++;
      match[row] = col;
      if (place(row + 1, used | (1 << col))) return true;
    }
    return false;
  };
  const found = place(0, 0);
  return { matching: found ? match.slice(0, n) : null, visited };
}

// ---------------------------------------------------------------------------
// Primality: Fermat and Miller–Rabin
// ---------------------------------------------------------------------------

const SMALL = 1 << 26;

export function modPowBig(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = BigInt(1) % mod;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > BigInt(0)) {
    if (e & BigInt(1)) result = (result * b) % mod;
    b = (b * b) % mod;
    e >>= BigInt(1);
  }
  return result;
}

export function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < BigInt(0) ? -a : a;
  let y = b < BigInt(0) ? -b : b;
  while (y > BigInt(0)) [x, y] = [y, x % y];
  return x;
}

/** Write n − 1 = 2^s · d with d odd. */
export function decompose(n: bigint): { d: bigint; s: number } {
  let d = n - BigInt(1);
  let s = 0;
  while (d > BigInt(0) && (d & BigInt(1)) === BigInt(0)) {
    d >>= BigInt(1);
    s++;
  }
  return { d, s };
}

export type ChainReason =
  /** a^d ≡ 1: nothing to see. */
  | 'starts-at-one'
  /** Some a^(2^i d) ≡ −1 before the end: consistent with a prime. */
  | 'reaches-minus-one'
  /** A value that is not ±1 squares to 1: only possible when n is composite. */
  | 'hidden-root'
  /** The chain never reaches 1, so a^(n−1) ≢ 1 and the Fermat test fails too. */
  | 'never-one';

export interface MillerRabinRun {
  d: bigint;
  s: number;
  /** a^d, a^(2d), …, a^(2^s d) = a^(n−1), all modulo n. */
  chain: bigint[];
  /** True when the base says "probably prime". */
  passes: boolean;
  reason: ChainReason;
  /** Where the chain shows its hand: the −1, or the square root of 1 that is not ±1. */
  index: number;
  /** For a hidden root x: gcd(x − 1, n), a proper factor of n. */
  factor: bigint | null;
}

/** The Miller–Rabin computation for odd n > 2 and base a, kept in full. */
export function millerRabinRun(n: bigint, a: bigint): MillerRabinRun {
  const { d, s } = decompose(n);
  const chain = [modPowBig(a, d, n)];
  for (let i = 0; i < s; i++) chain.push((chain[i] * chain[i]) % n);
  const base = { d, s, chain };
  if (chain[0] === BigInt(1)) return { ...base, passes: true, reason: 'starts-at-one', index: 0, factor: null };
  for (let i = 0; i < s; i++) {
    if (chain[i] === n - BigInt(1)) return { ...base, passes: true, reason: 'reaches-minus-one', index: i, factor: null };
    if (chain[i + 1] === BigInt(1)) {
      return { ...base, passes: false, reason: 'hidden-root', index: i, factor: gcdBig(chain[i] - BigInt(1), n) };
    }
  }
  return { ...base, passes: false, reason: 'never-one', index: s, factor: null };
}

function powSmall(base: number, exp: number, mod: number): number {
  let result = 1;
  let b = base % mod;
  let e = exp;
  while (e > 0) {
    if (e & 1) result = (result * b) % mod;
    b = (b * b) % mod;
    e = Math.floor(e / 2);
  }
  return result;
}

/** Bit 1: the Fermat test passes. Bit 2: the Miller–Rabin test passes. For odd n below 2^26. */
function verdictSmall(n: number, a: number): number {
  let d = n - 1;
  let s = 0;
  while (d % 2 === 0) {
    d /= 2;
    s++;
  }
  let x = powSmall(a, d, n);
  let strong = x === 1 || x === n - 1;
  for (let i = 1; i < s; i++) {
    x = (x * x) % n;
    if (x === n - 1) strong = true;
  }
  if (s > 0) x = (x * x) % n;
  return (x === 1 ? 1 : 0) | (strong ? 2 : 0);
}

export const FERMAT_PASSES = 1;
export const MILLER_RABIN_PASSES = 2;

/** What one base says about odd n > 2 under both tests, as a pair of flag bits. */
export function baseVerdict(n: bigint, a: bigint): number {
  if (n < BigInt(SMALL)) return verdictSmall(Number(n), Number(a % n));
  const run = millerRabinRun(n, a);
  return (run.chain[run.s] === BigInt(1) ? FERMAT_PASSES : 0) | (run.passes ? MILLER_RABIN_PASSES : 0);
}

export interface WitnessCensus {
  /** Bases examined. */
  bases: number;
  /** Bases under which the Fermat test says "probably prime". */
  fermatPasses: number;
  /** Bases under which the Miller–Rabin test says "probably prime". */
  millerRabinPasses: number;
}

/** Count what the bases from ≤ a < to say about odd n below 2^26. Call it in slices to cover a long range. */
export function witnessCensus(n: number, from: number, to: number): WitnessCensus {
  const census = { bases: 0, fermatPasses: 0, millerRabinPasses: 0 };
  for (let a = from; a < to; a++) {
    const verdict = verdictSmall(n, a);
    census.bases++;
    if (verdict & FERMAT_PASSES) census.fermatPasses++;
    if (verdict & MILLER_RABIN_PASSES) census.millerRabinPasses++;
  }
  return census;
}

/** A uniformly random base in {2, …, n − 2}, by rejection sampling on 24-bit chunks. Needs n ≥ 5. */
export function randomBase(n: bigint, rng: () => number): bigint {
  const span = n - BigInt(3);
  const bits = span.toString(2).length;
  for (;;) {
    let value = BigInt(0);
    for (let got = 0; got < bits; got += 24) value = (value << BigInt(24)) | BigInt(Math.floor(rng() * (1 << 24)));
    value >>= BigInt((24 - (bits % 24)) % 24);
    if (value < span) return value + BigInt(2);
  }
}

export type PrimalityTest = 'fermat' | 'miller-rabin';

/**
 * The randomised algorithm: try k random bases and say "probably prime" only
 * if none is a witness. Never wrong about a prime; for an odd composite the
 * Miller–Rabin version is wrong with probability at most 4^(−k).
 */
export function probablyPrime(n: bigint, k: number, rng: () => number, test: PrimalityTest = 'miller-rabin'): boolean {
  const flag = test === 'fermat' ? FERMAT_PASSES : MILLER_RABIN_PASSES;
  for (let round = 0; round < k; round++) if (!(baseVerdict(n, randomBase(n, rng)) & flag)) return false;
  return true;
}

/** How many of `trials` independent runs of the k-base test call n "probably prime". */
export function countProbablyPrime(n: bigint, k: number, trials: number, rng: () => number, test: PrimalityTest): number {
  let count = 0;
  for (let t = 0; t < trials; t++) if (probablyPrime(n, k, rng, test)) count++;
  return count;
}

/** Rabin's bound on the chance that k random bases all miss an odd composite. */
export function millerRabinErrorBound(k: number): number {
  return 4 ** -k;
}

// ---------------------------------------------------------------------------
// Amplification
// ---------------------------------------------------------------------------

/**
 * log₁₀ of the probability that a majority vote over k independent runs is
 * wrong, when each run is right with probability p: the chance of at most k/2
 * correct runs (a tie counts as wrong). Exact binomial tail, summed in logs.
 */
export function majorityErrorLog10(p: number, k: number): number {
  const most = Math.floor(k / 2);
  const logP = Math.log(p);
  const logQ = Math.log(1 - p);
  let logChoose = 0;
  let best = -Infinity;
  const logs: number[] = [];
  for (let j = 0; j <= most; j++) {
    if (j > 0) logChoose += Math.log(k - j + 1) - Math.log(j);
    const term = logChoose + j * logP + (k - j) * logQ;
    logs.push(term);
    best = Math.max(best, term);
  }
  const total = logs.reduce((sum, term) => sum + Math.exp(term - best), 0);
  return (best + Math.log(total)) / Math.LN10;
}

/** log₁₀ of the Chernoff–Hoeffding bound exp(−2k(p − ½)²) on the same probability. */
export function chernoffBoundLog10(p: number, k: number): number {
  return (-2 * k * (p - 0.5) ** 2) / Math.LN10;
}

/** Simulate `trials` majority votes of k runs each and count the wrong ones. */
export function countMajorityErrors(p: number, k: number, trials: number, rng: () => number): number {
  let wrong = 0;
  for (let t = 0; t < trials; t++) {
    let correct = 0;
    for (let run = 0; run < k; run++) if (rng() < p) correct++;
    if (2 * correct <= k) wrong++;
  }
  return wrong;
}

/**
 * The smallest odd number of runs whose majority errs with probability at most
 * 10^log10Target, for p above ½. Over odd k the error only falls as k grows,
 * so the answer is found by doubling and then bisection.
 */
export function runsForError(p: number, log10Target: number): number {
  const reaches = (m: number) => majorityErrorLog10(p, 2 * m + 1) <= log10Target;
  if (reaches(0)) return 1;
  let high = 1;
  while (!reaches(high) && high < 1 << 20) high *= 2;
  let low = high / 2; // 2·low + 1 runs are too few (low = ½ stands for a single run)
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (reaches(middle)) high = middle;
    else low = middle;
  }
  return 2 * high + 1;
}

// ---------------------------------------------------------------------------
// Toy pseudorandom generators, and derandomisation by enumeration
// ---------------------------------------------------------------------------

/**
 * Two generators that stretch an 8-bit seed into a stream of bytes.
 *  - 'lcg-low': the low byte of the 16-bit linear congruential generator
 *    s → 25173·s + 13849 (mod 65536), started at the seed.
 *  - 'xorshift': the high byte of a 16-bit xorshift (shifts 7, 9, 8), whose
 *    starting state is the seed after one step of the generator above.
 * Neither is a pseudorandom generator in the sense of complexity theory.
 */
export type GeneratorId = 'lcg-low' | 'xorshift';

export const SEED_COUNT = 256;
/** The identity test in the derandomisation demo draws each variable from {0, …, 255}. */
export const SAMPLE_SIZE = 256;
/** …and does its arithmetic modulo this prime. */
export const DERANDOMISATION_PRIME = 1_000_003;

function lcgStep(state: number): number {
  return (25173 * state + 13849) & 0xffff;
}

function xorshiftStep(state: number): number {
  let s = state;
  s ^= (s << 7) & 0xffff;
  s ^= s >> 9;
  s ^= (s << 8) & 0xffff;
  return s;
}

/** The first `count` bytes the generator produces from a seed in 0…255. */
export function generatorBytes(id: GeneratorId, seed: number, count: number): number[] {
  const out: number[] = [];
  if (id === 'lcg-low') {
    let state = seed & 0xff;
    for (let i = 0; i < count; i++) {
      state = lcgStep(state);
      out.push(state & 0xff);
    }
  } else {
    let state = lcgStep(seed & 0xff) || 1;
    for (let i = 0; i < count; i++) {
      state = xorshiftStep(state);
      out.push(state >> 8);
    }
  }
  return out;
}

/** The two bytes the identity test reads as x and y. */
export function generatorPoint(id: GeneratorId, seed: number): [number, number] {
  const [x, y] = generatorBytes(id, seed, 2);
  return [x, y];
}

function bitsOf(bytes: readonly number[]): number[] {
  const bits: number[] = [];
  for (const byte of bytes) for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1);
  return bits;
}

/** Frequency test: how many standard deviations the count of 1 bits lies from half. */
function frequencyZ(bytes: readonly number[]): number {
  const bits = bitsOf(bytes);
  const ones = bits.reduce((total, bit) => total + bit, 0);
  return (ones - bits.length / 2) / Math.sqrt(bits.length / 4);
}

/** Runs test (Wald–Wolfowitz) on the lowest bit of each byte: standard deviations from the expected number of runs. */
function lowBitRunsZ(bytes: readonly number[]): number {
  const bits = bytes.map((byte) => byte & 1);
  const n = bits.length;
  const ones = bits.reduce((total, bit) => total + bit, 0);
  const zeros = n - ones;
  if (ones === 0 || zeros === 0) return -Infinity;
  let runs = 1;
  for (let i = 1; i < n; i++) if (bits[i] !== bits[i - 1]) runs++;
  const mean = (2 * ones * zeros) / n + 1;
  const variance = (2 * ones * zeros * (2 * ones * zeros - n)) / (n * n * (n - 1));
  return (runs - mean) / Math.sqrt(variance);
}

/**
 * Serial test: sort successive non-overlapping pairs of bytes into a 16 × 16
 * table by their top four bits and compare with a flat table by chi-square
 * (255 degrees of freedom). Returned in standard deviations above the mean.
 */
function serialZ(bytes: readonly number[]): number {
  const cells = new Array<number>(256).fill(0);
  const pairs = Math.floor(bytes.length / 2);
  for (let i = 0; i < pairs; i++) cells[(bytes[2 * i] >> 4) * 16 + (bytes[2 * i + 1] >> 4)]++;
  const expected = pairs / 256;
  const chi = cells.reduce((total, count) => total + (count - expected) ** 2 / expected, 0);
  return (chi - 255) / Math.sqrt(2 * 255);
}

/** A generator fails a test when its statistic is more than this many standard deviations out. */
export const TEST_THRESHOLD = 4;
/** Bytes of output the statistical tests read, starting from seed 1. */
export const TEST_STREAM_LENGTH = 5120;

export interface GeneratorReport {
  frequency: number;
  runs: number;
  serial: number;
  fails: boolean;
}

export function generatorReport(id: GeneratorId, seed = 1): GeneratorReport {
  const bytes = generatorBytes(id, seed, TEST_STREAM_LENGTH);
  const frequency = frequencyZ(bytes);
  const runs = lowBitRunsZ(bytes);
  const serial = serialZ(bytes);
  return { frequency, runs, serial, fails: [frequency, runs, serial].some((z) => Math.abs(z) > TEST_THRESHOLD) };
}

/** An input to the two-variable identity test: are these the same polynomial in x and y? */
export interface IdentityInput {
  id: string;
  name: string;
  leftLabel: string;
  rightLabel: string;
  left: Expr;
  right: Expr;
  identical: boolean;
  /** Total degree of the difference of the two sides (0 when they are identical). */
  degree: number;
}

/**
 * Successive low bytes x, y of the linear congruential generator always
 * satisfy x + 3y ≡ 75 (mod 256), because 3 · 25173 ≡ −1 and 3 · 13849 ≡ 75.
 * As whole numbers that puts every (x, y) on one of four straight lines, and
 * the product of the four lines is a polynomial of degree 4 that vanishes on
 * every output of the generator.
 */
function fourLines(): Expr {
  return mul(...[0, 1, 2, 3].map((t) => parseExpr(`x + 3y - ${75 + 256 * t}`)));
}

export const DERANDOMISATION_INPUTS: readonly IdentityInput[] = [
  {
    id: 'square',
    name: 'A true identity',
    leftLabel: '(x + y)²',
    rightLabel: 'x² + 2xy + y²',
    left: parseExpr('(x+y)^2'),
    right: parseExpr('x^2+2xy+y^2'),
    identical: true,
    degree: 0,
  },
  {
    id: 'vanishing',
    name: 'A hidden extra term',
    leftLabel: '(x + y)(x − y)',
    rightLabel: 'x² − y² + x(x − 1)(x − 2)(x − 3)(x − 4)y',
    left: parseExpr('(x+y)(x-y)'),
    right: parseExpr('x^2-y^2+x(x-1)(x-2)(x-3)(x-4)y'),
    identical: false,
    degree: 6,
  },
  {
    id: 'star',
    name: 'Four lines through the square',
    leftLabel: 'xy',
    rightLabel: 'xy + (x − y)(x + y − 255)(2x − y)(x − 2y)',
    left: parseExpr('xy'),
    right: parseExpr('xy+(x-y)(x+y-255)(2x-y)(x-2y)'),
    identical: false,
    degree: 4,
  },
  {
    id: 'against-lcg',
    name: 'Built against the low byte',
    leftLabel: 'x + y',
    rightLabel: 'x + y + (x + 3y − 75)(x + 3y − 331)(x + 3y − 587)(x + 3y − 843)',
    left: parseExpr('x+y'),
    right: add(parseExpr('x+y'), fourLines()),
    identical: false,
    degree: 4,
  },
];

/** Does the identity test give the wrong answer on this input when it draws the point (x, y)? Its only possible error is "identical" for a pair that is not. */
export function isFooled(input: IdentityInput, x: number, y: number): boolean {
  return !input.identical && identityTest(input.left, input.right, { x, y }, DERANDOMISATION_PRIME).agree;
}

/** Run the test once per seed: outcome[seed] is 1 where the answer is wrong. */
export function seedOutcomes(input: IdentityInput, id: GeneratorId): Uint8Array {
  const out = new Uint8Array(SEED_COUNT);
  for (let seed = 0; seed < SEED_COUNT; seed++) {
    const [x, y] = generatorPoint(id, seed);
    out[seed] = isFooled(input, x, y) ? 1 : 0;
  }
  return out;
}

/** One row of the full enumeration over all 65,536 coin sequences: outcome[x] is 1 where the point (x, y) fools the test. */
export function coinRowOutcomes(input: IdentityInput, y: number): Uint8Array {
  const out = new Uint8Array(SAMPLE_SIZE);
  for (let x = 0; x < SAMPLE_SIZE; x++) out[x] = isFooled(input, x, y) ? 1 : 0;
  return out;
}

/** The majority answer is wrong when more than half the runs are. */
export function majorityIsWrong(outcomes: Uint8Array): boolean {
  let wrong = 0;
  for (const outcome of outcomes) wrong += outcome;
  return 2 * wrong > outcomes.length;
}

// ---- A curve through every output of a generator ---------------------------

/** Degree of the curve fitted through 256 points: polynomials of degree ≤ 22 in x and y have 276 coefficients, more than 256. */
export const CURVE_DEGREE = 22;

/**
 * Finds a non-zero polynomial of degree at most CURVE_DEGREE that vanishes at
 * every given point, by solving one linear equation per point modulo p. The
 * elimination is resumable so that a page can run it in slices.
 */
export interface CurveSolver {
  points: ReadonlyArray<readonly [number, number]>;
  p: number;
  /** Exponent pairs (i, j) of the monomials x^i y^j, in the order of the unknowns. */
  monomials: Array<[number, number]>;
  /** Reduced rows so far, each scaled to have 1 at its pivot. */
  rows: number[][];
  pivots: number[];
  /** Points absorbed so far. */
  done: number;
}

export function createCurveSolver(points: ReadonlyArray<readonly [number, number]>, p = DERANDOMISATION_PRIME): CurveSolver {
  const monomials: Array<[number, number]> = [];
  for (let total = 0; total <= CURVE_DEGREE; total++) for (let i = 0; i <= total; i++) monomials.push([i, total - i]);
  return { points, p, monomials, rows: [], pivots: [], done: 0 };
}

/** Absorb up to `count` more points. Returns false once every point is in. */
export function advanceCurveSolver(solver: CurveSolver, count: number): boolean {
  const { p, monomials } = solver;
  const end = Math.min(solver.points.length, solver.done + count);
  for (; solver.done < end; solver.done++) {
    const [x, y] = solver.points[solver.done];
    const xs = [1];
    const ys = [1];
    for (let k = 1; k <= CURVE_DEGREE; k++) {
      xs.push((xs[k - 1] * x) % p);
      ys.push((ys[k - 1] * y) % p);
    }
    const row = monomials.map(([i, j]) => (xs[i] * ys[j]) % p);
    for (let r = 0; r < solver.rows.length; r++) {
      const factor = row[solver.pivots[r]];
      if (factor === 0) continue;
      const pivotRow = solver.rows[r];
      for (let c = 0; c < row.length; c++) row[c] = fmod(row[c] - factor * pivotRow[c], p);
    }
    const pivot = row.findIndex((value) => value !== 0);
    if (pivot < 0) continue; // this point's equation follows from the earlier ones
    const inverse = finv(row[pivot], p);
    solver.rows.push(row.map((value) => (value * inverse) % p));
    solver.pivots.push(pivot);
  }
  return solver.done < solver.points.length;
}

/** The coefficients of a vanishing polynomial, one per monomial, once every point is absorbed. */
export function curveCoefficients(solver: CurveSolver): number[] {
  const { p, monomials, rows, pivots } = solver;
  const isPivot = new Set(pivots);
  const free = monomials.findIndex((_, c) => !isPivot.has(c));
  const v = new Array<number>(monomials.length).fill(0);
  v[free] = 1;
  // Each stored row is zero at the pivots of the rows before it, so solve from the last row back.
  for (let r = rows.length - 1; r >= 0; r--) {
    let total = 0;
    for (let c = 0; c < v.length; c++) if (c !== pivots[r] && v[c] !== 0) total = (total + rows[r][c] * v[c]) % p;
    v[pivots[r]] = (p - total) % p;
  }
  return v;
}

/** The polynomial with the given coefficients as an expression in x and y, in Horner form. */
export function curveExpr(solver: CurveSolver, coefficients: readonly number[]): Expr {
  const table: number[][] = Array.from({ length: CURVE_DEGREE + 1 }, () => []);
  solver.monomials.forEach(([i, j], c) => {
    table[i][j] = coefficients[c];
  });
  const x = variable('x');
  const y = variable('y');
  const horner = (parts: Expr[], v: Expr): Expr =>
    parts.reduceRight((inner, part, k) => (k === parts.length - 1 ? part : add(part, mul(v, inner))), num(0));
  return horner(
    table.map((row) => horner(row.map(num), y)),
    x,
  );
}

/** The identity-test input whose two sides differ by a curve through all the generator's outputs. */
export function curveInput(curve: Expr): IdentityInput {
  const base = parseExpr('x+y');
  return {
    id: 'against-xorshift',
    name: 'Built against the xorshift',
    leftLabel: 'x + y',
    rightLabel: `x + y + C(x, y), where C has degree at most ${CURVE_DEGREE} and passes through every output of the generator`,
    left: base,
    right: add(base, curve),
    identical: false,
    degree: CURVE_DEGREE,
  };
}
