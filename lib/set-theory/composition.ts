/**
 * Composition and inverses of functions between finite sets, for the Set Theory lesson
 * "Composition and Inverses". Builds on lib/set-theory/functions.ts (same conventions: a function
 * from {0, …, n − 1} to {0, …, m − 1} is an array f with f[i] the target of i, and null marks an
 * arrow not drawn yet).
 *
 *  - Composites of diagrams in progress, and which inheritance facts hold on a given pair f, g.
 *  - A counterexample finder for the converses that fail (g ∘ f injective though g is not, …).
 *  - How many left and right inverses a function has.
 *  - Images and inverse images of subsets (as bitmasks, as in finite.ts) and the laws they obey.
 *  - Permutations: powers, order (the lcm of the cycle lengths), sign, cycle notation, editing.
 */
import { allFunctions, classify, cycles, type Classification, type FiniteFunction, type PartialFunction } from './functions';

// ─── Composition ────────────────────────────────────────────────────────────────────────────────

/** g ∘ f for diagrams in progress: input i has no composite arrow if f(i) or g(f(i)) is undrawn. */
export function composePartial(g: PartialFunction, f: PartialFunction): (number | null)[] {
  return f.map((y) => {
    if (y === null || y < 0 || y >= g.length) return null;
    return g[y] ?? null;
  });
}

/** The three properties of f : A → B, g : B → C and g ∘ f, read off `classify`. */
export interface PairProperties {
  f: Classification;
  g: Classification;
  gf: Classification;
}

export function pairProperties(f: PartialFunction, g: PartialFunction, mB: number, mC: number): PairProperties {
  const pf = classify(f, mB);
  const pg = classify(g, mC);
  const gf = classify(composePartial(g, f), mC);
  // While f or g is unfinished, g ∘ f is not a function yet either, even if every arrow of f happens
  // to land on an input of g that has an arrow; otherwise the facts would draw conclusions about an
  // unfinished g (for example "g ∘ f surjective, so g is surjective").
  if (!pf.total || !pg.total) return { f: pf, g: pg, gf: { ...gf, total: false, injective: false, surjective: false, bijective: false } };
  return { f: pf, g: pg, gf };
}

/** A fact about composites that is always true: whenever `hypothesis` holds, so does `conclusion`. */
export interface CompositionTheorem {
  id: 'inj' | 'surj' | 'bij' | 'gf-inj' | 'gf-surj';
  hypothesis: (p: PairProperties) => boolean;
  conclusion: (p: PairProperties) => boolean;
}

export const THEOREMS: readonly CompositionTheorem[] = [
  { id: 'inj', hypothesis: (p) => p.f.injective && p.g.injective, conclusion: (p) => p.gf.injective },
  { id: 'surj', hypothesis: (p) => p.f.surjective && p.g.surjective, conclusion: (p) => p.gf.surjective },
  { id: 'bij', hypothesis: (p) => p.f.bijective && p.g.bijective, conclusion: (p) => p.gf.bijective },
  { id: 'gf-inj', hypothesis: (p) => p.gf.injective, conclusion: (p) => p.f.injective },
  { id: 'gf-surj', hypothesis: (p) => p.gf.surjective, conclusion: (p) => p.g.surjective },
];

/** A converse that fails: `situation` is a pair f, g that shows it failing. */
export interface FailedConverse {
  id: 'g-not-inj' | 'f-not-surj' | 'bij-neither';
  situation: (p: PairProperties) => boolean;
}

export const CONVERSES: readonly FailedConverse[] = [
  // g ∘ f injective does not make g injective.
  { id: 'g-not-inj', situation: (p) => p.gf.injective && p.g.total && !p.g.injective },
  // g ∘ f surjective does not make f surjective.
  { id: 'f-not-surj', situation: (p) => p.gf.surjective && p.f.total && !p.f.surjective },
  // g ∘ f can be a bijection although neither f nor g is.
  { id: 'bij-neither', situation: (p) => p.gf.bijective && !p.f.bijective && !p.g.bijective },
];

export interface PairExample {
  /** Sizes of A, B and C. */
  n: number;
  m: number;
  p: number;
  f: number[];
  g: number[];
}

/**
 * The first pair f : A → B, g : B → C showing `id` failing and, where possible, none of the other
 * converses, so that each counterexample makes its own point. (A pair showing 'bij-neither' always
 * shows the other two as well: g ∘ f bijective forces f injective and g surjective, so f is not
 * surjective and g is not injective.) Searches sizes from `minSize` to `maxSize` (smallest
 * total size first) and functions in lexicographic order. Null if none exists in that range.
 */
export function findCounterexample(id: FailedConverse['id'], minSize = 2, maxSize = 4): PairExample | null {
  const converse = CONVERSES.find((c) => c.id === id);
  if (!converse) return null;
  const others = id === 'bij-neither' ? [] : CONVERSES.filter((c) => c.id !== id);
  const triples: [number, number, number][] = [];
  for (let n = minSize; n <= maxSize; n++)
    for (let m = minSize; m <= maxSize; m++) for (let p = minSize; p <= maxSize; p++) triples.push([n, m, p]);
  triples.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  for (const [n, m, p] of triples) {
    const fs = allFunctions(n, m);
    const gs = allFunctions(m, p);
    for (const f of fs)
      for (const g of gs) {
        const props = pairProperties(f, g, m, p);
        if (converse.situation(props) && !others.some((o) => o.situation(props))) return { n, m, p, f, g };
      }
  }
  return null;
}

/** True when h is the identity on its domain (h(i) = i for every i). */
export function isIdentity(h: PartialFunction): boolean {
  return h.every((y, i) => y === i);
}

// ─── Inverses ───────────────────────────────────────────────────────────────────────────────────

/**
 * The number of left inverses g : B → A of f (g ∘ f = id on A). Each target in the image has its
 * arrow back forced; each of the m − |f(A)| missed targets may go to any of the n inputs. So
 * n^(m − |f(A)|) when f is injective, and 0 otherwise (or when A is empty but B is not: there is
 * nowhere to send B).
 */
export function leftInverseCount(f: FiniteFunction, m: number): number {
  const c = classify(f, m);
  if (!c.injective) return 0;
  return Math.pow(f.length, c.missed.length);
}

/**
 * The number of right inverses h : B → A of f (f ∘ h = id on B): one input must be chosen from each
 * fibre, independently, so the product of the fibre sizes, which is 0 unless f is surjective.
 */
export function rightInverseCount(f: FiniteFunction, m: number): number {
  const sizes = new Array<number>(m).fill(0);
  for (const y of f) if (y >= 0 && y < m) sizes[y]++;
  return sizes.reduce((a, b) => a * b, 1);
}

// ─── Images and inverse images (subsets as bitmasks) ───────────────────────────────────────────

/** f(S): the targets of the inputs in S (bit i of S set when input i is in S). */
export function imageMask(f: PartialFunction, s: number): number {
  let out = 0;
  f.forEach((y, i) => {
    if (y !== null && (s >>> i) & 1) out |= 1 << y;
  });
  return out;
}

/** f⁻¹(V): the inputs whose targets lie in V. Defined for every function, invertible or not. */
export function preimageMask(f: PartialFunction, v: number): number {
  let out = 0;
  f.forEach((y, i) => {
    if (y !== null && (v >>> y) & 1) out |= 1 << i;
  });
  return out;
}

export interface IntersectionCheck {
  /** f(S ∩ T). */
  imageOfIntersection: number;
  /** f(S) ∩ f(T). */
  intersectionOfImages: number;
  /** f(S ∪ T) and f(S) ∪ f(T), which are always equal. */
  imageOfUnion: number;
  unionOfImages: number;
  equal: boolean;
  /**
   * When f(S ∩ T) is strictly smaller: a target in f(S) ∩ f(T) but not in f(S ∩ T), reached from
   * s ∈ S (not in T) and from t ∈ T (not in S), a collision s ≠ t with f(s) = f(t).
   */
  witness: { target: number; s: number; t: number } | null;
}

export function intersectionCheck(f: PartialFunction, s: number, t: number): IntersectionCheck {
  const imageOfIntersection = imageMask(f, s & t);
  const intersectionOfImages = imageMask(f, s) & imageMask(f, t);
  const extra = intersectionOfImages & ~imageOfIntersection;
  let witness: IntersectionCheck['witness'] = null;
  if (extra) {
    let target = 0;
    while (!((extra >>> target) & 1)) target++;
    const from = preimageMask(f, 1 << target);
    let si = -1;
    let ti = -1;
    f.forEach((_, i) => {
      if (!((from >>> i) & 1)) return;
      if (si < 0 && (s >>> i) & 1) si = i;
      if (ti < 0 && (t >>> i) & 1) ti = i;
    });
    witness = { target, s: si, t: ti };
  }
  return {
    imageOfIntersection,
    intersectionOfImages,
    imageOfUnion: imageMask(f, s | t),
    unionOfImages: imageMask(f, s) | imageMask(f, t),
    equal: extra === 0,
    witness,
  };
}

// ─── Permutations ───────────────────────────────────────────────────────────────────────────────

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/** p applied k times (p⁰ is the identity). Assumes p is a permutation. */
export function power(p: FiniteFunction, k: number): number[] {
  let out = p.map((_, i) => i);
  for (let j = 0; j < k; j++) out = out.map((x) => p[x]);
  return out;
}

/** The order of a permutation: the least k ≥ 1 with pᵏ = id, which is the lcm of its cycle lengths. */
export function order(p: FiniteFunction): number {
  const cs = cycles(p);
  if (!cs) return 0;
  return cs.reduce((acc, c) => (acc * c.length) / gcd(acc, c.length), 1);
}

/** The sign of a permutation: (−1)^(n − number of cycles), +1 for even and −1 for odd. */
export function sign(p: FiniteFunction): 1 | -1 {
  const cs = cycles(p);
  if (!cs) return 1;
  return (p.length - cs.length) % 2 === 0 ? 1 : -1;
}

/**
 * Cycle notation such as "(1 3 5)(2 4)", fixed points left out, each cycle starting at its smallest
 * element. The identity is "id". Names default to 1, 2, 3, ….
 */
export function cycleNotation(p: FiniteFunction, names?: readonly string[]): string {
  const cs = cycles(p);
  if (!cs) return '—';
  const nm = (i: number) => names?.[i] ?? String(i + 1);
  const parts = cs.filter((c) => c.length > 1).map((c) => `(${c.map(nm).join(' ')})`);
  return parts.length ? parts.join('') : 'id';
}

/**
 * Point input i at target t and keep the permutation a bijection: whichever input pointed at t
 * before now points where i used to. (Swaps two entries of the bottom row of the two-line notation.)
 */
export function retarget(p: FiniteFunction, i: number, t: number): number[] {
  const out = p.slice();
  // A stale selection (made before the permutation shrank) must not write past the end.
  if (!Number.isInteger(i) || i < 0 || i >= out.length) return out;
  const k = out.indexOf(t);
  if (k < 0 || k === i) return out;
  out[k] = out[i];
  out[i] = t;
  return out;
}
