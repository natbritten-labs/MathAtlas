/**
 * The examples behind the Valuative Criterion Theatre, with the algebra that
 * decides each property: a two-variable polynomial type for the Jacobian
 * criterion, and the limit computation that the valuative criteria are about.
 */

export type Property = 'reduced' | 'irreducible' | 'integral' | 'separated' | 'proper' | 'smooth';

export const PROPERTIES: Property[] = ['reduced', 'irreducible', 'integral', 'separated', 'proper', 'smooth'];

export type ExampleId = 'fat-point' | 'crossing-lines' | 'doubled-origin' | 'affine-line' | 'projective-line' | 'cusp';

export interface SchemeExample {
  id: ExampleId;
  name: string;
  formula: string;
  /** The property this example exists to break (or, for P¹, to satisfy). */
  focus: Property;
  has: Record<Property, boolean>;
  /** One sentence per property: why it holds or fails here. */
  why: Record<Property, string>;
  /**
   * Number of ways a punctured disc Spec K → X extends over the closed point
   * (for the canonical curve the demo animates): 0 means a missing limit, so
   * not proper; 2 means a doubled limit, so not separated.
   */
  limits: 0 | 1 | 2;
}

export const EXAMPLES: SchemeExample[] = [
  {
    id: 'fat-point',
    name: 'Fat point',
    formula: 'Spec k[x]/(x²)',
    focus: 'reduced',
    has: { reduced: false, irreducible: true, integral: false, separated: true, proper: true, smooth: false },
    why: {
      reduced: 'x is a non-zero nilpotent: x ≠ 0 but x² = 0.',
      irreducible: 'There is only one point, the prime (x), so it cannot split into two closed pieces.',
      integral: 'Integral means reduced and irreducible, and reducedness fails.',
      separated: 'Every affine scheme is separated.',
      proper: 'k[x]/(x²) is a finite k-algebra, and finite morphisms are proper.',
      smooth: 'A smooth k-scheme is reduced; here the tangent space is 1-dimensional at a 0-dimensional point.',
    },
    limits: 1,
  },
  {
    id: 'crossing-lines',
    name: 'Crossing lines',
    formula: 'Spec k[x,y]/(xy)',
    focus: 'irreducible',
    has: { reduced: true, irreducible: false, integral: false, separated: true, proper: false, smooth: false },
    why: {
      reduced: '(xy) is a radical ideal: if a power of g is divisible by xy, so is g.',
      irreducible: 'It is the union of the closed sets V(x) and V(y), neither of which is everything.',
      integral: 'xy = 0 with x, y ≠ 0: the ring has zero divisors.',
      separated: 'Every affine scheme is separated.',
      proper: 'A curve running out along either line has no limit point.',
      smooth: 'At the origin ∂(xy)/∂x = y and ∂(xy)/∂y = x both vanish: a node.',
    },
    limits: 0,
  },
  {
    id: 'doubled-origin',
    name: 'Line with doubled origin',
    formula: 'A¹ ∪ A¹ glued along A¹ ∖ {0}',
    focus: 'separated',
    has: { reduced: true, irreducible: true, integral: true, separated: false, proper: false, smooth: true },
    why: {
      reduced: 'Each chart is Spec k[t], a domain.',
      irreducible: 'Two irreducible open sets that overlap make an irreducible space.',
      integral: 'Reduced and irreducible.',
      separated: 'A punctured disc t ↦ t has two limits, 0₁ and 0₂, so the diagonal is not closed.',
      proper: 'Proper includes separated, which fails.',
      smooth: 'Locally it is just A¹.',
    },
    limits: 2,
  },
  {
    id: 'affine-line',
    name: 'Affine line',
    formula: 'A¹ = Spec k[t]',
    focus: 'proper',
    has: { reduced: true, irreducible: true, integral: true, separated: true, proper: false, smooth: true },
    why: {
      reduced: 'k[t] is a domain.',
      irreducible: 'k[t] is a domain, so (0) is a generic point.',
      integral: 'k[t] is a domain.',
      separated: 'Every affine scheme is separated.',
      proper: 'The punctured disc t ↦ 1/t runs off to infinity and has no limit in A¹.',
      smooth: 'One variable, no equations: the Jacobian criterion holds everywhere.',
    },
    limits: 0,
  },
  {
    id: 'projective-line',
    name: 'Projective line',
    formula: 'P¹ = Proj k[x₀, x₁]',
    focus: 'proper',
    has: { reduced: true, irreducible: true, integral: true, separated: true, proper: true, smooth: true },
    why: {
      reduced: 'Both charts are Spec of a polynomial ring.',
      irreducible: 'The two charts overlap and each is irreducible.',
      integral: 'Reduced and irreducible.',
      separated: 'Every punctured disc has at most one limit.',
      proper: 'Every punctured disc has exactly one limit: t ↦ [1 : 1/t] = [t : 1] lands on [0 : 1].',
      smooth: 'Both charts are A¹.',
    },
    limits: 1,
  },
  {
    id: 'cusp',
    name: 'Cusp',
    formula: 'Spec k[x,y]/(y² − x³)',
    focus: 'smooth',
    has: { reduced: true, irreducible: true, integral: true, separated: true, proper: false, smooth: false },
    why: {
      reduced: 'y² − x³ is irreducible, so the ideal is prime.',
      irreducible: 'k[x,y]/(y² − x³) ≅ k[t², t³], a domain.',
      integral: 'k[t², t³] is a domain.',
      separated: 'Every affine scheme is separated.',
      proper: 'The punctured disc t ↦ (1/t², 1/t³) runs off to infinity.',
      smooth: 'At the origin ∂/∂x = −3x² and ∂/∂y = 2y both vanish.',
    },
    limits: 0,
  },
];

/* ------------------------------------------------------------------ */
/* Jacobian criterion for plane curves                                 */
/* ------------------------------------------------------------------ */

/** A polynomial in x and y as a list of terms c·x^i·y^j. */
export type Poly2 = { c: number; i: number; j: number }[];

function eval2(f: Poly2, x: number, y: number): number {
  return f.reduce((s, t) => s + t.c * x ** t.i * y ** t.j, 0);
}

function dx(f: Poly2): Poly2 {
  return f.filter((t) => t.i > 0).map((t) => ({ c: t.c * t.i, i: t.i - 1, j: t.j }));
}

function dy(f: Poly2): Poly2 {
  return f.filter((t) => t.j > 0).map((t) => ({ c: t.c * t.j, i: t.i, j: t.j - 1 }));
}

/** A point of V(f) where both partials vanish is singular (not smooth). */
function isSingularPoint(f: Poly2, x: number, y: number): boolean {
  return eval2(f, x, y) === 0 && eval2(dx(f), x, y) === 0 && eval2(dy(f), x, y) === 0;
}

/** Integer singular points of V(f) in the box [−r, r]². */
export function singularPointsInBox(f: Poly2, r = 4): [number, number][] {
  const out: [number, number][] = [];
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (isSingularPoint(f, x, y)) out.push([x, y]);
  return out;
}

export const CUSP: Poly2 = [
  { c: 1, i: 0, j: 2 },
  { c: -1, i: 3, j: 0 },
];
export const NODE_XY: Poly2 = [{ c: 1, i: 1, j: 1 }];
export const PARABOLA: Poly2 = [
  { c: 1, i: 0, j: 1 },
  { c: -1, i: 2, j: 0 },
];

/* ------------------------------------------------------------------ */
/* Limits of punctured discs                                            */
/* ------------------------------------------------------------------ */

/** A Laurent monomial c·t^k, the leading term of a coordinate as t → 0. */
export interface LaurentTerm {
  c: number;
  k: number;
}

/**
 * The valuative criterion for P¹ in miniature. A map from the punctured disc
 * is t ↦ [a(t) : b(t)]; rescale by t^(−min(ord a, ord b)) so both coordinates
 * are regular at t = 0 and not both zero, then set t = 0. Returns the limit
 * [x₀ : x₁] normalised so the last non-zero coordinate is 1.
 */
export function projectiveLimit(a: LaurentTerm | null, b: LaurentTerm | null): [number, number] {
  if (!a && !b) throw new Error('[0 : 0] is not a point');
  const ka = a ? a.k : Infinity;
  const kb = b ? b.k : Infinity;
  const m = Math.min(ka, kb);
  const x0 = a && a.k === m ? a.c : 0;
  const x1 = b && b.k === m ? b.c : 0;
  return x1 !== 0 ? [x0 / x1, 1] : [1, 0];
}

/**
 * The same curve in A¹: t ↦ c·t^k has a limit iff k ≥ 0 (and then it is 0 if
 * k > 0, c if k = 0). Returns null when it escapes to infinity.
 */
export function affineLimit(term: LaurentTerm): number | null {
  if (term.k < 0) return null;
  return term.k === 0 ? term.c : 0;
}
