/**
 * Functions between finite sets, for the Set Theory demos.
 *
 * A function f from A = {0, …, n − 1} to B = {0, …, m − 1} is an array `f` of length n with each
 * f[i] in 0…m − 1: the arrow from i lands on f[i]. A *partial* assignment (some arrows not drawn
 * yet) uses `null` for the missing arrows; `classify` reports which of the three properties hold
 * and why the others fail, which is what the arrow-diagram demos display.
 */

/** A total function from {0, …, n − 1} to {0, …, m − 1}. */
export type FiniteFunction = readonly number[];

/** An arrow diagram in progress: null where no arrow has been drawn. */
export type PartialFunction = readonly (number | null)[];

/** True when every entry is an integer in 0…m − 1. */
export function isFunctionInto(f: PartialFunction, m: number): f is FiniteFunction {
  return f.every((y) => y !== null && Number.isInteger(y) && y >= 0 && y < m);
}

/** The image f(A) as a sorted list of targets (null arrows ignored). */
export function image(f: PartialFunction): number[] {
  const seen = new Set<number>();
  for (const y of f) if (y !== null) seen.add(y);
  return [...seen].sort((a, b) => a - b);
}

/** The preimage f⁻¹(S) of a set of targets: the inputs landing in S, sorted. */
export function preimage(f: PartialFunction, targets: readonly number[]): number[] {
  const t = new Set(targets);
  const out: number[] = [];
  f.forEach((y, i) => {
    if (y !== null && t.has(y)) out.push(i);
  });
  return out;
}

/** The image f(S) of a set of inputs, sorted. */
export function imageOf(f: PartialFunction, inputs: readonly number[]): number[] {
  const seen = new Set<number>();
  for (const i of inputs) {
    const y = f[i];
    if (y !== null && y !== undefined) seen.add(y);
  }
  return [...seen].sort((a, b) => a - b);
}

export interface Classification {
  /** Every input has exactly one arrow (no nulls). */
  total: boolean;
  injective: boolean;
  surjective: boolean;
  bijective: boolean;
  /** A pair of inputs that collide (witness against injectivity), or null. */
  collision: [number, number] | null;
  /** Targets nothing lands on (witnesses against surjectivity). */
  missed: number[];
  /** Inputs without an arrow yet. */
  undrawn: number[];
}

/**
 * Which of injective / surjective / bijective hold for an arrow diagram from an n-set to an m-set,
 * with witnesses. An incomplete diagram is not a function, so none of the three hold, but the
 * collision and missed lists are still reported for the arrows drawn so far.
 */
export function classify(f: PartialFunction, m: number): Classification {
  const undrawn: number[] = [];
  const firstHit = new Map<number, number>();
  let collision: [number, number] | null = null;
  f.forEach((y, i) => {
    if (y === null) {
      undrawn.push(i);
      return;
    }
    const prev = firstHit.get(y);
    if (prev === undefined) firstHit.set(y, i);
    else if (!collision) collision = [prev, i];
  });
  const missed: number[] = [];
  for (let y = 0; y < m; y++) if (!firstHit.has(y)) missed.push(y);
  const total = undrawn.length === 0;
  const injective = total && collision === null;
  const surjective = total && missed.length === 0;
  return { total, injective, surjective, bijective: injective && surjective, collision, missed, undrawn };
}

/** g ∘ f (first f, then g): defined when f lands inside g's domain. */
export function compose(g: FiniteFunction, f: FiniteFunction): number[] | null {
  const out: number[] = [];
  for (const y of f) {
    if (y < 0 || y >= g.length) return null;
    out.push(g[y]);
  }
  return out;
}

/** The identity function on {0, …, n − 1}. */
export function identityFunction(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

/** The inverse of a bijection from an n-set onto an m-set (m = n), or null if f is not a bijection. */
export function inverse(f: FiniteFunction, m: number): number[] | null {
  if (f.length !== m || !classify(f, m).bijective) return null;
  const inv = new Array<number>(m);
  f.forEach((y, i) => {
    inv[y] = i;
  });
  return inv;
}

/**
 * A left inverse g of f (g ∘ f = identity on A), which exists exactly when f is injective and A is
 * not empty (or B is empty too). Targets outside the image are sent to `fallback` (default: input 0).
 * Returns null when f is not injective.
 */
export function leftInverse(f: FiniteFunction, m: number, fallback = 0): number[] | null {
  const n = f.length;
  if (!classify(f, m).injective) return null;
  if (n === 0) return m === 0 ? [] : null;
  const g = new Array<number>(m).fill(Math.min(Math.max(fallback, 0), n - 1));
  f.forEach((y, i) => {
    g[y] = i;
  });
  return g;
}

/**
 * A right inverse h of f (f ∘ h = identity on B), which exists exactly when f is surjective. For
 * each target, `choose` picks one of the inputs landing on it (default: the smallest), which is the
 * choice the axiom of choice makes for infinite sets. Returns null when f is not surjective.
 */
export function rightInverse(
  f: FiniteFunction,
  m: number,
  choose: (target: number, fibre: number[]) => number = (_, fibre) => fibre[0],
): number[] | null {
  if (!classify(f, m).surjective) return null;
  const h: number[] = [];
  for (let y = 0; y < m; y++) h.push(choose(y, preimage(f, [y])));
  return h;
}

/** The cycles of a permutation of {0, …, n − 1} (each cycle starts at its smallest element), or null if not a permutation. */
export function cycles(p: FiniteFunction): number[][] | null {
  const n = p.length;
  if (!classify(p, n).bijective) return null;
  const seen = new Array<boolean>(n).fill(false);
  const out: number[][] = [];
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    const c: number[] = [];
    let x = s;
    while (!seen[x]) {
      seen[x] = true;
      c.push(x);
      x = p[x];
    }
    out.push(c);
  }
  return out;
}

/**
 * Every function from an n-set to an m-set, in lexicographic order of the arrays (mⁿ of them).
 * Limited to mⁿ ≤ 100 000 so a demo cannot freeze the page.
 */
export function allFunctions(n: number, m: number): number[][] {
  const total = Math.pow(m, n);
  if (total > 100000) throw new RangeError('too many functions to list');
  if (n === 0) return [[]];
  if (m === 0) return [];
  const out: number[][] = [];
  const cur = new Array<number>(n).fill(0);
  for (;;) {
    out.push(cur.slice());
    let i = n - 1;
    while (i >= 0 && cur[i] === m - 1) cur[i--] = 0;
    if (i < 0) break;
    cur[i]++;
  }
  return out;
}

/**
 * The probability that a function from an n-set to an m-set chosen uniformly at random is injective:
 * m(m − 1)…(m − n + 1)/mⁿ. With m = 365 this is the chance that n people have different birthdays
 * (under equally likely birthdays).
 */
export function injectiveProbability(n: number, m: number): number {
  if (n > m) return 0;
  let p = 1;
  for (let i = 0; i < n; i++) p *= (m - i) / m;
  return p;
}

/**
 * The same probability when the m targets are hit with unequal probabilities `weights` (need not be
 * normalised): the chance that n independent draws are all different. Exact dynamic programming
 * over elementary symmetric polynomials: P = n!·e_n(p₁, …, p_m). Stable for n ≤ m ≤ a few hundred.
 */
export function injectiveProbabilityWeighted(n: number, weights: readonly number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  if (!(total > 0) || n > weights.length) return 0;
  // e[k] = e_k(p₁, …, p_j) scaled by k! as we go, to keep magnitudes near 1: store k!·e_k.
  const e = new Array<number>(n + 1).fill(0);
  e[0] = 1;
  for (const w of weights) {
    const p = w / total;
    for (let k = Math.min(n, e.length - 1); k >= 1; k--) e[k] += k * p * e[k - 1];
  }
  return e[n];
}
