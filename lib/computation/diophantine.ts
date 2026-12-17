/**
 * Hilbert's tenth problem (1900): find a process that decides, for any polynomial equation with
 * integer coefficients, whether it has a solution in integers. Building on Martin Davis, Hilary
 * Putnam and Julia Robinson ("The decision problem for exponential Diophantine equations", Annals
 * of Mathematics 74, 1961), Yuri Matiyasevich showed in 1970 that every computably enumerable set
 * is Diophantine (the MRDP theorem), so no such process exists.
 *
 * What a program can do is search. This module parses an equation, expands it into a polynomial
 * with exact (BigInt) coefficients, and runs two searches in chunks:
 *  - `DiophantineSearch` tries integer points in growing boxes |x| ≤ r, shell by shell, so any
 *    solution is found eventually, but no amount of searching proves there is none;
 *  - `ModularSearch` looks for a modulus m with no solution mod m, which does prove there is none.
 * Some equations defeat both, and MRDP says that has to happen.
 */

export class PolyError extends Error {
  constructor(
    message: string,
    readonly position: number,
  ) {
    super(message);
  }
}

/** A polynomial: monomial key (exponents joined by commas, in `vars` order) → coefficient. */
export interface Poly {
  vars: string[];
  terms: Map<string, bigint>;
}

const ZERO = BigInt(0);
const ONE = BigInt(1);
const MAX_VARS = 4;
const MAX_DEGREE = 12;
const MAX_TERMS = 120;
const MAX_COEFF = BigInt('1000000000000000000000000000000');

type Raw = Map<string, bigint>; // keys over a fixed 26-letter exponent vector

function rawKey(e: number[]): string {
  return e.join(',');
}
function rawConst(c: bigint): Raw {
  const m: Raw = new Map();
  if (c !== ZERO) m.set(rawKey(new Array(26).fill(0)), c);
  return m;
}
function rawVar(i: number): Raw {
  const e = new Array(26).fill(0);
  e[i] = 1;
  return new Map([[rawKey(e), ONE]]);
}
function rawAdd(a: Raw, b: Raw, sign = ONE): Raw {
  const out: Raw = new Map(a);
  for (const [k, c] of b) {
    const v = (out.get(k) ?? ZERO) + sign * c;
    if (v === ZERO) out.delete(k);
    else out.set(k, v);
  }
  return out;
}
function rawMul(a: Raw, b: Raw, pos: number): Raw {
  const out: Raw = new Map();
  for (const [ka, ca] of a)
    for (const [kb, cb] of b) {
      const ea = ka.split(',').map(Number);
      const eb = kb.split(',').map(Number);
      const e = ea.map((x, i) => x + eb[i]);
      if (e.reduce((s, x) => s + x, 0) > MAX_DEGREE) throw new PolyError(`keep the degree to ${MAX_DEGREE} or less`, pos);
      const k = rawKey(e);
      const v = (out.get(k) ?? ZERO) + ca * cb;
      if (v === ZERO) out.delete(k);
      else out.set(k, v);
    }
  if (out.size > MAX_TERMS) throw new PolyError(`that expands to more than ${MAX_TERMS} terms`, pos);
  for (const c of out.values()) if (c > MAX_COEFF || c < -MAX_COEFF) throw new PolyError('the coefficients get too large', pos);
  return out;
}

/**
 * Parse an equation such as "x^2 - 2y^2 = 1" (or an expression, meaning "= 0"). Variables are
 * single letters; numbers are integers; ^ takes a small whole exponent; juxtaposition multiplies.
 * Throws PolyError with the position of the problem.
 */
export function parseEquation(text: string): Poly {
  const src = text.replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4');
  if (src.length > 200) throw new PolyError('keep the equation to 200 characters', 200);
  let i = 0;
  const skip = () => {
    while (i < src.length && /\s/.test(src[i])) i++;
  };
  const peek = () => {
    skip();
    return src[i] ?? '';
  };
  const expr = (): Raw => {
    let sign = ONE;
    if (peek() === '-' || peek() === '+') {
      sign = src[i] === '-' ? -ONE : ONE;
      i++;
    }
    let acc = rawAdd(new Map(), term(), sign);
    for (;;) {
      const c = peek();
      if (c !== '+' && c !== '-') return acc;
      i++;
      acc = rawAdd(acc, term(), c === '-' ? -ONE : ONE);
      if (acc.size > MAX_TERMS) throw new PolyError(`more than ${MAX_TERMS} terms`, i);
    }
  };
  const term = (): Raw => {
    let acc = power();
    for (;;) {
      const c = peek();
      if (c === '*') {
        i++;
        acc = rawMul(acc, power(), i);
      } else if (/[a-z0-9(]/i.test(c)) acc = rawMul(acc, power(), i);
      else return acc;
    }
  };
  const power = (): Raw => {
    const base = atom();
    if (peek() !== '^') return base;
    i++;
    skip();
    const m = /^\d+/.exec(src.slice(i));
    if (!m) throw new PolyError('an exponent must be a whole number', i);
    i += m[0].length;
    const n = Number(m[0]);
    if (n > MAX_DEGREE) throw new PolyError(`keep exponents to ${MAX_DEGREE} or less`, i);
    let acc = rawConst(ONE);
    for (let k = 0; k < n; k++) acc = rawMul(acc, base, i);
    return acc;
  };
  const atom = (): Raw => {
    const c = peek();
    if (c === '(') {
      i++;
      const e = expr();
      if (peek() !== ')') throw new PolyError('missing )', i);
      i++;
      return e;
    }
    if (c === '-') {
      i++;
      return rawAdd(new Map(), power(), -ONE);
    }
    const num = /^\d+/.exec(src.slice(i));
    if (num) {
      if (num[0].length > 30) throw new PolyError('numbers up to 30 digits', i);
      i += num[0].length;
      return rawConst(BigInt(num[0]));
    }
    if (/[a-z]/i.test(c)) {
      i++;
      return rawVar(c.toLowerCase().charCodeAt(0) - 97);
    }
    throw new PolyError(c ? `unexpected “${c}”` : 'the equation ends too soon', i);
  };

  if (!src.trim()) throw new PolyError('type an equation, like x^2 - 2y^2 = 1', 0);
  const lhs = expr();
  let poly = lhs;
  if (peek() === '=') {
    i++;
    poly = rawAdd(lhs, expr(), -ONE);
  }
  if (peek() !== '') throw new PolyError(`unexpected “${peek()}”`, i);

  // Keep only the variables that occur, in alphabetical order.
  const used = new Set<number>();
  for (const k of poly.keys()) k.split(',').forEach((e, j) => Number(e) > 0 && used.add(j));
  const idx = [...used].sort((a, b) => a - b);
  if (idx.length > MAX_VARS) throw new PolyError(`use at most ${MAX_VARS} variables`, 0);
  if (idx.length === 0) throw new PolyError('the equation needs a variable', 0);
  const terms = new Map<string, bigint>();
  for (const [k, c] of poly) {
    const e = k.split(',').map(Number);
    terms.set(idx.map((j) => e[j]).join(','), c);
  }
  return { vars: idx.map((j) => String.fromCharCode(97 + j)), terms };
}

interface Compiled {
  exps: number[][];
  coeffs: bigint[];
  /** Coefficients as numbers (exact when |c| < 2⁵³). */
  approx: number[];
  degree: number[];
}

function compile(p: Poly): Compiled {
  const exps: number[][] = [];
  const coeffs: bigint[] = [];
  for (const [k, c] of p.terms) {
    exps.push(k.split(',').map(Number));
    coeffs.push(c);
  }
  return { exps, coeffs, approx: coeffs.map(Number), degree: exps.map((e) => e.reduce((s, x) => s + x, 0)) };
}

/** The polynomial's value at an integer point, exactly. */
export function evaluate(p: Poly, point: readonly bigint[]): bigint {
  let sum = ZERO;
  for (const [k, c] of p.terms) {
    let t = c;
    k.split(',').forEach((e, j) => {
      t *= point[j] ** BigInt(e);
    });
    sum += t;
  }
  return sum;
}

/** Print a polynomial as "x^2 - 2y^2 - 1 = 0". */
export function polyToString(p: Poly): string {
  const parts: string[] = [];
  const entries = [...p.terms].sort((a, b) => {
    const da = a[0].split(',').reduce((s, x) => s + Number(x), 0);
    const db = b[0].split(',').reduce((s, x) => s + Number(x), 0);
    return db - da || (a[0] < b[0] ? 1 : -1);
  });
  for (const [k, c] of entries) {
    const mono = k
      .split(',')
      .map((e, j) => (e === '0' ? '' : e === '1' ? p.vars[j] : `${p.vars[j]}^${e}`))
      .join('');
    const abs = c < ZERO ? -c : c;
    const body = mono ? (abs === ONE ? mono : `${abs}${mono}`) : `${abs}`;
    parts.push(parts.length === 0 ? (c < ZERO ? `-${body}` : body) : c < ZERO ? ` - ${body}` : ` + ${body}`);
  }
  return `${parts.join('') || '0'} = 0`;
}

/**
 * Every integer point with max |coordinate| exactly r, in a fixed order: the first coordinate
 * with |x| = r is j; the ones before it are in (−r, r) and the ones after in [−r, r].
 */
export function* shell(dim: number, r: number): Generator<number[]> {
  if (r === 0) {
    yield new Array(dim).fill(0);
    return;
  }
  for (let j = 0; j < dim; j++) {
    for (const edge of [r, -r]) {
      const p = new Array(dim).fill(0);
      p[j] = edge;
      const lo = p.map((_, i) => (i < j ? -(r - 1) : -r));
      const hi = p.map((_, i) => (i < j ? r - 1 : r));
      for (let i = 0; i < dim; i++) if (i !== j) p[i] = lo[i];
      for (;;) {
        yield [...p];
        let i = dim - 1;
        while (i >= 0) {
          if (i === j) {
            i--;
            continue;
          }
          if (p[i] < hi[i]) {
            p[i]++;
            break;
          }
          p[i] = lo[i];
          i--;
        }
        if (i < 0) break;
      }
    }
  }
}

export interface DiophantineProgress {
  status: 'searching' | 'gave-up';
  /** The box searched completely: every point with max |x| ≤ radius. */
  radius: number;
  /** Points tried. */
  tried: number;
  /** Solutions found, in the order found (at most `maxSolutions`). */
  solutions: number[][];
}

/** Search growing boxes for integer solutions, in chunks. */
export class DiophantineSearch {
  private readonly c: Compiled;
  private r = 0;
  private gen: Generator<number[]>;
  private tried = 0;
  private readonly solutions: number[][] = [];
  private done = false;

  constructor(
    readonly poly: Poly,
    readonly maxRadius = 200,
    readonly maxSolutions = 12,
  ) {
    this.c = compile(poly);
    this.gen = shell(poly.vars.length, 0);
  }

  private isRoot(p: number[], r: number): boolean {
    const { exps, approx, coeffs, degree } = this.c;
    // Exact in floating point if every term is below 2^53 in size.
    let bound = 0;
    for (let t = 0; t < exps.length; t++) bound += Math.abs(approx[t]) * r ** degree[t];
    if (bound < 2 ** 53) {
      let sum = 0;
      for (let t = 0; t < exps.length; t++) {
        let v = approx[t];
        const e = exps[t];
        for (let j = 0; j < e.length; j++) for (let k = 0; k < e[j]; k++) v *= p[j];
        sum += v;
      }
      return sum === 0;
    }
    let sum = ZERO;
    for (let t = 0; t < exps.length; t++) {
      let v = coeffs[t];
      const e = exps[t];
      for (let j = 0; j < e.length; j++) if (e[j]) v *= BigInt(p[j]) ** BigInt(e[j]);
      sum += v;
    }
    return sum === ZERO;
  }

  advance(budget = 20_000): DiophantineProgress {
    let work = 0;
    while (!this.done && work < budget) {
      const n = this.gen.next();
      if (n.done) {
        if (this.r >= this.maxRadius) {
          this.done = true;
          break;
        }
        this.r++;
        this.gen = shell(this.poly.vars.length, this.r);
        continue;
      }
      work++;
      this.tried++;
      if (this.isRoot(n.value, this.r) && this.solutions.length < this.maxSolutions) this.solutions.push(n.value);
    }
    return this.progress();
  }

  progress(): DiophantineProgress {
    return { status: this.done ? 'gave-up' : 'searching', radius: this.done ? this.r : this.r - 1, tried: this.tried, solutions: this.solutions.map((s) => [...s]) };
  }
}

export interface ModularProgress {
  status: 'searching' | 'obstruction' | 'gave-up';
  /** The modulus being checked now, or the one with no solutions. */
  modulus: number;
  /** Residue tuples tried in all. */
  tried: number;
  /** For each modulus finished, a solution mod m (so it is no obstruction). */
  witnesses: { modulus: number; point: number[] }[];
}

/**
 * Look for a modulus m (2 ≤ m ≤ maxModulus) such that the equation has no solution mod m. If one
 * is found, the equation has no integer solutions at all.
 */
export class ModularSearch {
  private readonly exps: number[][];
  private readonly coeffs: bigint[];
  private m = 2;
  private point: number[];
  private tried = 0;
  private status: ModularProgress['status'] = 'searching';
  private readonly witnesses: { modulus: number; point: number[] }[] = [];
  private cm: number[] = [];

  constructor(
    readonly poly: Poly,
    readonly maxModulus = 40,
    readonly maxTuples = 2_000_000,
  ) {
    const c = compile(poly);
    this.exps = c.exps;
    this.coeffs = c.coeffs;
    this.point = new Array(poly.vars.length).fill(0);
    this.setModulus(2);
  }

  private setModulus(m: number) {
    this.m = m;
    this.point.fill(0);
    this.cm = this.coeffs.map((c) => Number(((c % BigInt(m)) + BigInt(m)) % BigInt(m)));
  }

  private rootMod(): boolean {
    const m = this.m;
    let sum = 0;
    for (let t = 0; t < this.exps.length; t++) {
      let v = this.cm[t];
      const e = this.exps[t];
      for (let j = 0; j < e.length; j++) for (let k = 0; k < e[j]; k++) v = (v * this.point[j]) % m;
      sum = (sum + v) % m;
    }
    return sum === 0;
  }

  advance(budget = 20_000): ModularProgress {
    let work = 0;
    const dim = this.point.length;
    while (this.status === 'searching' && work < budget) {
      if (this.tried >= this.maxTuples) {
        this.status = 'gave-up';
        break;
      }
      work++;
      this.tried++;
      if (this.rootMod()) {
        this.witnesses.push({ modulus: this.m, point: [...this.point] });
        if (this.m >= this.maxModulus) this.status = 'gave-up';
        else this.setModulus(this.m + 1);
        continue;
      }
      // Next residue tuple.
      let i = dim - 1;
      while (i >= 0 && this.point[i] === this.m - 1) {
        this.point[i] = 0;
        i--;
      }
      if (i < 0) {
        this.status = 'obstruction';
        break;
      }
      this.point[i]++;
    }
    return this.progress();
  }

  progress(): ModularProgress {
    return { status: this.status, modulus: this.m, tried: this.tried, witnesses: this.witnesses.slice() };
  }
}

export interface DiophantinePreset {
  id: string;
  label: string;
  equation: string;
  note: string;
}

export const DIOPHANTINE_PRESETS: DiophantinePreset[] = [
  { id: 'pell', label: 'Pell', equation: 'x^2 - 2y^2 = 1', note: 'Pell’s equation for 2: infinitely many solutions, (3, 2), (17, 12), (99, 70), …' },
  { id: 'two-squares', label: 'x² + y² = 3', equation: 'x^2 + y^2 = 3', note: 'Squares are 0 or 1 mod 4, so a sum of two is never 3 mod 4.' },
  { id: 'cubes-29', label: 'three cubes = 29', equation: 'x^3 + y^3 + z^3 = 29', note: '29 = 3³ + 1³ + 1³.' },
  { id: 'cubes-4', label: 'three cubes = 4', equation: 'x^3 + y^3 + z^3 = 4', note: 'Cubes are 0, 1 or 8 mod 9, so three of them never add to 4 mod 9.' },
  {
    id: 'cubes-33',
    label: 'three cubes = 33',
    equation: 'x^3 + y^3 + z^3 = 33',
    note: 'Andrew Booker found the first solution in 2019, with numbers of 16 digits.',
  },
  { id: 'three-squares', label: 'x² + y² + z² = 7', equation: 'x^2 + y^2 + z^2 = 7', note: 'Legendre: n is a sum of three squares unless n = 4ᵃ(8b + 7).' },
];

/**
 * Andrew Booker, "Cracking the problem with 33", Research in Number Theory 5 (2019), article 26:
 * 33 = 8866128975287528³ + (−8778405442862239)³ + (−2736111468807040)³ (checked in the tests).
 */
export const BOOKER_33 = [BigInt('8866128975287528'), BigInt('-8778405442862239'), BigInt('-2736111468807040')] as const;
