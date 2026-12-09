/**
 * Certificates that a list of zeros is complete, built a piece at a time.
 *
 * `skolemCertificate` in padic.ts runs the whole search in one call. The demos need to stay
 * responsive and to draw the certificate as it grows, so `CertificateSearch` runs the same search
 * resumably: `step(budgetMs)` does as much as fits in the budget and returns. The leaves it produces
 * are the same as skolemCertificate’s for the same options (the tests compare them).
 *
 * A leaf is a progression n ≡ r (mod D), D = T·pʲ, over all integers n (the residues mod q repeat in
 * both directions, and Strassmann’s theorem counts zeros in all of ℤ_p, which contains the negative
 * integers). Each leaf is
 *  - closed: Strassmann’s bound equals the number of zeros found in it, so there are no others;
 *  - excluded: u(n) ≢ 0 (mod q) all along it, for some modulus q;
 *  - vanishing: u is identically zero on it (k consecutive zeros, checked exactly);
 *  - open: none of these, within the limits.
 * When no leaf is open, the zeros found are all the zeros of u on ℤ, and each leaf can be checked
 * on its own: a Strassmann bound from finitely many terms mod a power of p, or one period mod q.
 *
 * Also here: the smallest modulus witnessing that a sequence has no zeros (the local side of the
 * Skolem conjecture), and a summary of the plain Strassmann count for one prime.
 */
import { ZERO, gcd, mod } from './bigint';
import { type CertificateLeaf, type LeafStatus, classSeries, periodModP, periodModQ, primeUsable, strassmann, termsMod } from './padic';
import { type Recurrence, makeRecurrence, negativeZeros, nthTerm, order, terms, zerosOf } from './recurrence';

export interface CertificateOptions {
  /** Moduli 2…moduliUpTo are tried for ruling leaves out. */
  moduliUpTo?: number;
  /** How many times a class may be split by p. */
  maxDepth?: number;
  searchTo?: number;
  negativeDepth?: number;
  maxD?: number;
  maxLeaves?: number;
  maxJ?: number;
}

export interface Leaf extends CertificateLeaf {
  /** Number of splits by p from a class mod T. */
  depth: number;
}

interface ModulusTable {
  q: number;
  period: number;
  residues: bigint[];
}

export type SearchState = 'running' | 'done' | 'unusable' | 'too-long';

const gcdN = (a: number, b: number): number => (b === 0 ? a : gcdN(b, a % b));
const modN = (n: number, m: number): number => ((n % m) + m) % m;
const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Moduli 2…upTo, as skolemCertificate’s default (upTo = 60). */
export const moduliTo = (upTo: number): number[] => Array.from({ length: Math.max(0, Math.floor(upTo) - 1) }, (_, i) => i + 2);

/**
 * The certificate search of skolemCertificate (padic.ts), resumable. Construct, then call
 * `step(budgetMs)` until it returns false.
 */
export class CertificateSearch {
  readonly p: number;
  readonly T: number | null;
  state: SearchState;
  readonly leaves: Leaf[] = [];
  readonly zerosFound: number[] = [];
  readonly searchedTo: number = 0;
  readonly moduli: number[] = [];
  /** Strassmann’s bound on each class mod T (null if not certified or the class vanishes). */
  readonly rootBounds: (number | null)[] = [];
  /** Classes mod T on which u vanishes identically. */
  readonly rootVanishing: boolean[] = [];
  /** Nodes processed so far. */
  nodes = 0;

  private readonly rec: Recurrence;
  private readonly k: number;
  private readonly maxDepth: number;
  private readonly maxD: number;
  private readonly maxLeaves: number;
  private readonly maxJ: number;
  private readonly modulus: bigint;
  private readonly exact: bigint[] = [];
  private readonly tables: ModulusTable[] = [];
  private readonly stack: { r: number; D: number; depth: number }[] = [];
  private residues: bigint[] = [];
  private window: bigint[] = [];
  private readonly coeffsMod: bigint[];
  private tablesBuilt = false;
  private readonly moduliCandidates: number[];

  constructor(rec: Recurrence, p: number, opts: CertificateOptions = {}) {
    const { moduliUpTo = 60, maxDepth = 4, searchTo = 600, negativeDepth = 200, maxD = 60000, maxLeaves = 400, maxJ = 24 } = opts;
    this.rec = rec;
    this.p = p;
    this.k = order(rec);
    this.maxDepth = maxDepth;
    this.maxD = maxD;
    this.maxLeaves = maxLeaves;
    this.maxJ = maxJ;
    this.modulus = BigInt(p) ** BigInt(maxJ + 1);
    this.coeffsMod = rec.coeffs.map((c) => mod(c, this.modulus));
    this.moduliCandidates = moduliTo(moduliUpTo);
    // Stop looking for the period just past maxD: a longer one is reported as too long, not unusable.
    const T = periodModP(rec, p, maxD + 1);
    this.T = T;
    if (T === null) {
      this.state = primeUsable(rec, p) ? 'too-long' : 'unusable';
      return;
    }
    if (T > maxD) {
      this.state = 'too-long';
      return;
    }
    this.state = 'running';
    const exact = terms(rec, searchTo, 20000).values;
    this.exact = exact;
    this.searchedTo = exact.length;
    this.zerosFound = [...negativeZeros(rec, negativeDepth).reverse(), ...zerosOf(exact)];
    for (let r = T - 1; r >= 0; r--) this.stack.push({ r, D: T, depth: 0 });
    this.rootBounds = new Array(T).fill(null);
    this.rootVanishing = new Array(T).fill(false);
    this.residues = rec.init.map((c) => mod(c, this.modulus));
    this.window = this.residues.slice();
  }

  get certified(): boolean {
    return this.state === 'done' && this.leaves.every((l) => l.status !== 'open');
  }

  /** Leaves in the order skolemCertificate reports them. */
  sortedLeaves(): Leaf[] {
    return [...this.leaves].sort((a, b) => a.r / a.D - b.r / b.D || a.r - b.r);
  }

  /** Extend the residues mod p^(maxJ+1) to at least n + 1 terms, stopping at the deadline. */
  private extend(n: number, deadline: number): boolean {
    const k = this.k;
    const a = this.coeffsMod;
    const m = this.modulus;
    while (this.residues.length <= n) {
      for (let s = 0; s < 512 && this.residues.length <= n; s++) {
        let next = ZERO;
        const w = this.window;
        for (let i = 0; i < k; i++) next += a[i] * w[k - 1 - i];
        next %= m;
        this.residues.push(next);
        w.shift();
        w.push(next);
      }
      if (now() > deadline && this.residues.length <= n) return false;
    }
    return true;
  }

  private buildTables(deadline: number): boolean {
    while (this.moduliCandidates.length) {
      const q = this.moduliCandidates.shift() as number;
      const period = periodModQ(this.rec, q, 20000);
      if (period !== null) {
        this.tables.push({ q, period, residues: termsMod(this.rec, period, BigInt(q)) });
        this.moduli.push(q);
      }
      if (now() > deadline && this.moduliCandidates.length) return false;
    }
    this.tablesBuilt = true;
    return true;
  }

  private exactAt(n: number): bigint {
    return n < this.exact.length ? this.exact[n] : nthTerm(this.rec, n);
  }

  /** Run for about `budgetMs`. Returns true while there is more to do. */
  step(budgetMs = 8): boolean {
    if (this.state !== 'running') return false;
    const deadline = now() + budgetMs;
    if (!this.tablesBuilt && !this.buildTables(deadline)) return true;
    const { k, p, maxJ } = this;
    while (this.stack.length) {
      if (this.leaves.length > this.maxLeaves) {
        for (const node of this.stack.splice(0)) this.leaves.push({ r: node.r, D: node.D, depth: node.depth, status: 'open', zeros: [], bound: null, q: null });
        break;
      }
      const node = this.stack[this.stack.length - 1];
      // Every residue this node can need, before taking it off the stack.
      if (!this.extend(node.r + node.D * (maxJ + 1), deadline)) return true;
      this.stack.pop();
      this.nodes++;
      const { r, D, depth } = node;
      const zeros = this.zerosFound.filter((n) => modN(n, D) === r);
      let vanishing = true;
      for (let i = 0; i < k && vanishing; i++) {
        const n = r + D * i;
        if (this.residues[n] !== ZERO || this.exactAt(n) !== ZERO) vanishing = false;
      }
      if (vanishing) {
        if (depth === 0) this.rootVanishing[r] = true;
        this.leaves.push({ r, D, depth, status: 'vanishing', zeros, bound: null, q: null });
        continue;
      }
      let J = Math.min(maxJ, Math.max(10, 2 * k + 4));
      let s = strassmann(classSeries(this.residues, p, D, r, J));
      while (!s.certified && J < maxJ) {
        J = Math.min(maxJ, J + 6);
        s = strassmann(classSeries(this.residues, p, D, r, J));
      }
      if (depth === 0) this.rootBounds[r] = s.certified ? s.bound : null;
      if (s.certified && s.bound === zeros.length) {
        this.leaves.push({ r, D, depth, status: 'closed', zeros, bound: s.bound, q: null });
      } else {
        const t = zeros.length === 0 ? this.tables.find((tab) => avoidsZero(tab, r, D)) : undefined;
        if (t) {
          this.leaves.push({ r, D, depth, status: 'excluded', zeros, bound: s.bound, q: t.q });
        } else if (depth < this.maxDepth && D * p <= this.maxD) {
          for (let j = p - 1; j >= 0; j--) this.stack.push({ r: r + D * j, D: D * p, depth: depth + 1 });
        } else {
          this.leaves.push({ r, D, depth, status: 'open', zeros, bound: s.bound, q: null });
        }
      }
      if (now() > deadline) return this.stack.length > 0 || this.finish();
    }
    return this.finish();
  }

  private finish(): boolean {
    this.state = 'done';
    return false;
  }

  /** Run to the end (for tests and small cases). */
  runToEnd(): this {
    while (this.step(1e9));
    return this;
  }
}

/** Does u(n) ≢ 0 (mod q) for every n ≡ r (mod D)? Those n cover the residues ≡ r mod gcd(D, period). */
function avoidsZero(tab: ModulusTable, r: number, D: number): boolean {
  const g = gcdN(D, tab.period);
  for (let x = r % g; x < tab.period; x += g) if (tab.residues[x] === ZERO) return false;
  return true;
}

/**
 * Where a leaf sits in the p-adic tree, as a sub-interval of [0, 1): class r₀ = r mod T takes
 * [r₀/T, (r₀+1)/T), and each split by p takes the next base-p digit of (r − r₀)/T.
 */
export function leafInterval(leaf: { r: number; D: number }, T: number, p: number): { x0: number; x1: number; depth: number } {
  const r0 = leaf.r % T;
  let rest = Math.round((leaf.r - r0) / T);
  let depth = 0;
  let D = leaf.D / T;
  let x = r0 / T;
  let w = 1 / T;
  while (D > 1) {
    const digit = rest % p;
    rest = Math.floor(rest / p);
    w /= p;
    x += digit * w;
    D = Math.round(D / p);
    depth++;
  }
  return { x0: x, x1: x + w, depth };
}

/** Counts of leaves by status. */
export function leafCounts(leaves: readonly { status: LeafStatus }[]): Record<LeafStatus, number> {
  const out: Record<LeafStatus, number> = { closed: 0, excluded: 0, vanishing: 0, open: 0 };
  for (const l of leaves) out[l.status]++;
  return out;
}

/**
 * The plain Strassmann count for one prime, from the classes mod T: total bound over the classes
 * that do not vanish, against the zeros found in them. The excess is p-adic zeros that are not
 * integers, or slack in the bound.
 */
export function strassmannSummary(search: CertificateSearch): { total: number | null; found: number; excess: number | null; vanishingClasses: number } | null {
  if (search.T === null || search.state === 'unusable' || search.state === 'too-long') return null;
  const T = search.T;
  let total: number | null = 0;
  let found = 0;
  let vanishingClasses = 0;
  for (let r = 0; r < T; r++) {
    if (search.rootVanishing[r]) {
      vanishingClasses++;
      continue;
    }
    const b = search.rootBounds[r];
    if (b === null) total = null;
    else if (total !== null) total += b;
    found += search.zerosFound.filter((n) => modN(n, T) === r).length;
  }
  return { total, found, excess: total === null ? null : total - found, vanishingClasses };
}

/* ------------------------------------------------------------------ */
/* The local side: a modulus that never sees a zero                    */
/* ------------------------------------------------------------------ */

type ModulusVerdict = 'witness' | 'zero' | 'not-coprime' | 'too-long';

export interface ModulusTrial {
  m: number;
  verdict: ModulusVerdict;
  /** The period of u mod m (purely periodic since gcd(m, a_k) = 1). */
  period: number | null;
  /** A zero residue at this index (0 ≤ n < period), when there is one. */
  zeroAt: number | null;
}

/**
 * Try one modulus. Only moduli coprime to a_k count: then the recurrence runs backwards mod m too,
 * the residues are purely periodic, and one period covers every integer n, negative ones included.
 */
export function tryModulus(rec: Recurrence, m: number, cap = 20000): ModulusTrial {
  const ak = rec.coeffs[order(rec) - 1];
  if (gcd(ak, BigInt(m)) !== BigInt(1)) return { m, verdict: 'not-coprime', period: null, zeroAt: null };
  const period = periodModQ(rec, m, cap);
  if (period === null) return { m, verdict: 'too-long', period: null, zeroAt: null };
  const res = termsMod(rec, period, BigInt(m));
  const z = res.findIndex((v) => v === ZERO);
  return { m, verdict: z < 0 ? 'witness' : 'zero', period, zeroAt: z < 0 ? null : z };
}

/** Moduli 2…upTo in order, stopping at the first witness. */
export function findWitness(rec: Recurrence, upTo: number, cap = 20000): { trials: ModulusTrial[]; witness: ModulusTrial | null } {
  const trials: ModulusTrial[] = [];
  for (let m = 2; m <= upTo; m++) {
    const t = tryModulus(rec, m, cap);
    trials.push(t);
    if (t.verdict === 'witness') return { trials, witness: t };
  }
  return { trials, witness: null };
}

/** u(0), …, u(count − 1) mod m as numbers, for drawing one period. */
export function residuesMod(rec: Recurrence, m: number, count: number): number[] {
  return termsMod(rec, Math.max(0, Math.min(count, 5000)), BigInt(m)).map((v) => Number(v));
}

export interface LocalExample {
  id: string;
  label: string;
  rec: Recurrence;
  formula: string;
  note: string;
}

/**
 * Sequences for the local side of the Skolem conjecture. The claims in the notes are checked in
 * the tests: which have zeros on ℤ, and the smallest witnessing modulus where there is one.
 */
export const LOCAL_EXAMPLES: readonly LocalExample[] = [
  {
    id: 'lucas',
    label: 'Lucas numbers',
    rec: makeRecurrence([1, 1], [2, 1]),
    formula: 'L(n) = φⁿ + ψⁿ',
    note: 'Never divisible by 5, and L(−n) = ±L(n), so no zero anywhere on ℤ.',
  },
  {
    id: 'two-three',
    label: '2ⁿ + 3ⁿ',
    rec: makeRecurrence([5, -6], [2, 5]),
    formula: 'u(n) = 2ⁿ + 3ⁿ',
    note: 'Positive for every integer n. A witness must be coprime to 6, and must keep (2/3)ⁿ away from −1.',
  },
  {
    id: 'fib-plus-two',
    label: 'F(n) + 2',
    rec: makeRecurrence([2, 0, -1], [2, 3, 3]),
    formula: 'u(n) = F(n) + 2',
    note: 'Order 3, roots φ, ψ and 1. No Fibonacci number, even at negative index, equals −2.',
  },
  {
    id: 'fib-shifted',
    label: 'F(n + 3)',
    rec: makeRecurrence([1, 1], [2, 3]),
    formula: 'u(n) = F(n + 3)',
    note: 'No zero for n ≥ 0, but u(−3) = F(0) = 0. Every modulus sees that zero.',
  },
  {
    id: 'repeated-root',
    label: '(2n + 1)·2ⁿ',
    rec: makeRecurrence([4, -4], [1, 6]),
    formula: 'u(n) = (2n + 1)·2ⁿ',
    note: 'A repeated root, so not simple. Never zero, yet no admissible modulus works: the example of Lipton, Luca, Nieuwveld, Ouaknine, Purser and Worrell (2022).',
  },
];
