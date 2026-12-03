/**
 * Extras for the Hodge diamond lesson: the varieties the pickers offer, each with its diamond (from
 * `hodge-numbers.ts`), a short description and independent closed forms to check the diamond against.
 *
 * Two routes, one answer:
 *  - the Euler characteristic Σ (−1)^k b_k from the diamond, against a closed form: 2 − 2g for a curve,
 *    n + 1 for Pⁿ, 0 for an abelian variety, and for a smooth hypersurface of degree d in P^{n+1}
 *    χ = ((1 − d)^{n+2} − 1)/d + n + 2 (from the Chern classes: c(X) = (1 + H)^{n+2}/(1 + dH));
 *  - for a surface, Noether's formula χ(𝒪) = (K² + e)/12, where χ(𝒪) = 1 − h^{0,1} + h^{0,2} is read off
 *    the diamond and the self-intersection K² of the canonical class comes from geometry: K = (d − 4)H
 *    on a degree-d surface in P³, so K² = d(d − 4)²; K² = 9 on P²; K² = 0 on abelian and K3 surfaces;
 *    and K² = 2(2g₁ − 2)(2g₂ − 2) = 8(1 − g₁)(1 − g₂) on a product of curves;
 *  - the Künneth formula, cell by cell (the steps an animation plays) and on Betti numbers alone.
 */
import {
  abelianDiamond,
  curveDiamond,
  dimension,
  eulerCharacteristicOf,
  hypersurfaceDiamond,
  NAMED_DIAMONDS,
  projectiveSpaceDiamond,
  type Diamond,
} from './hodge-numbers';

/** A variety the pickers can build. */
export type VarietySpec =
  | { kind: 'curve'; genus: number }
  | { kind: 'hypersurface'; dim: number; degree: number }
  | { kind: 'abelian'; dim: number }
  | { kind: 'projective'; dim: number }
  | { kind: 'named'; name: NamedVariety };

export type NamedVariety = 'k3' | 'cubicSurface' | 'quinticThreefold' | 'ellipticCurve';

export interface Variety {
  /** Short name for headings, with `^` and `_` scripts for MathText. */
  name: string;
  description: string;
  diamond: Diamond;
  /** The Euler characteristic from a closed form that does not look at the diamond. */
  eulerClosedForm: number;
  /** The self-intersection K² of the canonical class, for surfaces whose K² is offered; otherwise null. */
  kSquared: number | null;
}

/** The Euler characteristic of a smooth hypersurface of degree d ≥ 1 in P^{n+1}: ((1 − d)^{n+2} − 1)/d + n + 2. */
export function hypersurfaceEuler(n: number, d: number): number {
  return ((1 - d) ** (n + 2) - 1) / d + n + 2;
}

/** K² for a smooth surface of degree d in P³: K = (d − 4)H and H² = d. */
export function hypersurfaceKSquared(d: number): number {
  return d * (d - 4) ** 2;
}

/** K² for a product of curves of genus g₁ and g₂: 8(1 − g₁)(1 − g₂). */
export function productOfCurvesKSquared(g1: number, g2: number): number {
  return 8 * (1 - g1) * (1 - g2) + 0; // + 0 turns −0 into 0
}

/** The holomorphic Euler characteristic χ(𝒪) = Σ (−1)^q h^{0,q}, read off the diamond. */
export function holomorphicEuler(h: Diamond): number {
  return h[0].reduce((s, v, q) => s + (q % 2 === 0 ? v : -v), 0);
}

/**
 * Both sides of Noether's formula for a surface: χ(𝒪) from the diamond and (K² + e)/12 with e the
 * topological Euler characteristic. Null when the variety is not a surface or K² is unknown.
 */
export function noetherCheck(h: Diamond, kSquared: number | null): { fromDiamond: number; fromFormula: number; e: number } | null {
  if (dimension(h) !== 2 || kSquared === null || !Number.isFinite(kSquared)) return null;
  const e = eulerCharacteristicOf(h);
  return { fromDiamond: holomorphicEuler(h), fromFormula: (kSquared + e) / 12, e };
}

const HYPERSURFACE_NAMES: Record<number, Record<number, string>> = {
  1: { 1: 'a line', 2: 'a conic', 3: 'a plane cubic curve', 4: 'a plane quartic curve' },
  2: { 1: 'a plane', 2: 'a quadric surface', 3: 'a cubic surface', 4: 'a quartic surface (a K3 surface)' },
  3: { 5: 'the quintic threefold' },
};

function hypersurfaceDescription(n: number, d: number): string {
  const named = HYPERSURFACE_NAMES[n]?.[d];
  const what = named ?? `a smooth hypersurface of degree ${d} and dimension ${n}`;
  const intro = `${what[0].toUpperCase()}${what.slice(1)} in ℙ^${n + 1}, cut out by one equation of degree ${d}.`;
  if (d === 1) return `${intro} It is a copy of ℙ^${n}, so its diamond is just the diagonal.`;
  return `${intro} Off the middle row it looks like ℙ^${n} (the Lefschetz hyperplane theorem); the middle row is counted by monomials (Griffiths).`;
}

/** Build the variety a picker describes. */
export function buildVariety(spec: VarietySpec): Variety {
  switch (spec.kind) {
    case 'curve': {
      const g = spec.genus;
      const shape = g === 0 ? 'the Riemann sphere ℙ^1' : g === 1 ? 'an elliptic curve, a doughnut' : `a surface with ${g} holes`;
      return {
        name: g === 0 ? 'ℙ^1' : `curve of genus ${g}`,
        description: `A smooth curve of genus ${g}: as a real surface, ${shape}. Its ${g} holomorphic 1-forms fill h^{1,0}.`,
        diamond: curveDiamond(g),
        eulerClosedForm: 2 - 2 * g,
        kSquared: null,
      };
    }
    case 'hypersurface': {
      const { dim: n, degree: d } = spec;
      return {
        name: `degree ${d} in ℙ^${n + 1}`,
        description: hypersurfaceDescription(n, d),
        diamond: hypersurfaceDiamond(n, d),
        eulerClosedForm: hypersurfaceEuler(n, d),
        kSquared: n === 2 ? hypersurfaceKSquared(d) : null,
      };
    }
    case 'abelian': {
      const g = spec.dim;
      return {
        name: g === 1 ? 'elliptic curve' : `abelian ${g === 2 ? 'surface' : `variety of dimension ${g}`}`,
        description: `A complex torus ℂ^${g}/lattice that is also projective. Its forms are wedges of the ${g} constant forms dz_i and their conjugates, so h^{p,q} = C(${g}, p)·C(${g}, q).`,
        diamond: abelianDiamond(g),
        eulerClosedForm: 0,
        kSquared: g === 2 ? 0 : null,
      };
    }
    case 'projective': {
      const n = spec.dim;
      return {
        name: `ℙ^${n}`,
        description: `Projective space of dimension ${n}. Its only holes are the linear subspaces ℙ^0 ⊂ ℙ^1 ⊂ … ⊂ ℙ^${n}, one in every even degree, all of type (p, p).`,
        diamond: projectiveSpaceDiamond(n),
        eulerClosedForm: n + 1,
        kSquared: n === 2 ? 9 : null,
      };
    }
    case 'named':
      return NAMED_VARIETIES[spec.name];
  }
}

/** The named examples, with the diamonds `hodge-numbers.ts` gives them. */
export const NAMED_VARIETIES: Record<NamedVariety, Variety> = {
  k3: {
    name: 'K3 surface (quartic)',
    description:
      'A smooth quartic surface in ℙ^3, the classic K3 surface. It has one holomorphic 2-form and no 1-forms, and its middle row 1, 20, 1 leaves room for up to 20 independent curve classes.',
    diamond: NAMED_DIAMONDS.k3(),
    eulerClosedForm: hypersurfaceEuler(2, 4),
    kSquared: 0,
  },
  cubicSurface: {
    name: 'cubic surface',
    description:
      'A smooth cubic surface in ℙ^3, the surface with 27 lines: ℙ^2 blown up at six points. Every class in its H^2 is of type (1, 1), and all seven are classes of curves.',
    diamond: NAMED_DIAMONDS.cubicSurface(),
    eulerClosedForm: hypersurfaceEuler(2, 3),
    kSquared: hypersurfaceKSquared(3),
  },
  quinticThreefold: {
    name: 'quintic threefold',
    description:
      'A smooth quintic in ℙ^4, the Calabi–Yau threefold of string theory. Its h^{2,1} = 101 counts the ways to deform it; mirror symmetry swaps it with h^{1,1} = 1.',
    diamond: NAMED_DIAMONDS.quinticThreefold(),
    eulerClosedForm: hypersurfaceEuler(3, 5),
    kSquared: null,
  },
  ellipticCurve: {
    name: 'elliptic curve',
    description: 'A curve of genus 1, a doughnut ℂ/(ℤ + ℤτ), with one holomorphic 1-form dz.',
    diamond: NAMED_DIAMONDS.ellipticCurve(),
    eulerClosedForm: 0,
    kSquared: null,
  },
};

/** One contribution in the Künneth sum: h^{a,b}(X) · h^{c,d}(Y) adds to h^{a+c,b+d}(X × Y). */
export interface KunnethStep {
  a: number;
  b: number;
  c: number;
  d: number;
  p: number;
  q: number;
  value: number;
}

/**
 * The Künneth sum as a list of nonzero contributions, ordered by target degree p + q, then by p, so
 * an animation fills the product diamond from the top down.
 */
export function kunnethSteps(x: Diamond, y: Diamond): KunnethStep[] {
  const steps: KunnethStep[] = [];
  for (let a = 0; a < x.length; a++)
    for (let b = 0; b < x.length; b++)
      for (let c = 0; c < y.length; c++)
        for (let d = 0; d < y.length; d++) {
          const value = x[a][b] * y[c][d];
          if (value !== 0) steps.push({ a, b, c, d, p: a + c, q: b + d, value });
        }
  return steps.sort((s, t) => s.p + s.q - (t.p + t.q) || t.p - s.p || s.a - t.a || s.b - t.b);
}

/** Add up the first `count` steps into a diamond of the product's dimension. */
export function sumSteps(steps: KunnethStep[], n: number, count = steps.length): Diamond {
  const h: Diamond = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i < Math.min(count, steps.length); i++) h[steps[i].p][steps[i].q] += steps[i].value;
  return h;
}

/** The Künneth formula on Betti numbers alone: b_k(X × Y) = Σ b_i(X)·b_{k−i}(Y). */
export function kunnethBetti(bx: number[], by: number[]): number[] {
  if (bx.length === 0 || by.length === 0) return [];
  const b = new Array(bx.length + by.length - 1).fill(0);
  bx.forEach((u, i) => by.forEach((v, j) => (b[i + j] += u * v)));
  return b;
}

/** A factor the product picker offers. */
export type FactorSpec = { kind: 'curve'; genus: number } | { kind: 'p1' } | { kind: 'p2' } | { kind: 'k3' } | { kind: 'elliptic' };

export interface Factor {
  name: string;
  diamond: Diamond;
  /** Genus when the factor is a curve, for K² of a product of curves; otherwise null. */
  curveGenus: number | null;
}

export function buildFactor(spec: FactorSpec): Factor {
  switch (spec.kind) {
    case 'curve':
      return { name: `C_${spec.genus}`, diamond: curveDiamond(spec.genus), curveGenus: spec.genus };
    case 'p1':
      return { name: 'ℙ^1', diamond: projectiveSpaceDiamond(1), curveGenus: 0 };
    case 'p2':
      return { name: 'ℙ^2', diamond: projectiveSpaceDiamond(2), curveGenus: null };
    case 'k3':
      return { name: 'K3', diamond: NAMED_DIAMONDS.k3(), curveGenus: null };
    case 'elliptic':
      return { name: 'E', diamond: NAMED_DIAMONDS.ellipticCurve(), curveGenus: 1 };
  }
}

/** Picard numbers that are certain, for the K3 dial. */
export interface PicardFact {
  rho: number;
  name: string;
  note: string;
}

export const K3_PICARD_FACTS: PicardFact[] = [
  {
    rho: 1,
    name: 'a very general quartic surface',
    note: 'Only the hyperplane class: the Noether–Lefschetz theorem.',
  },
  {
    rho: 20,
    name: 'the Fermat quartic x⁴ + y⁴ + z⁴ + w⁴ = 0',
    note: 'The most a K3 surface can have: every slot of type (1, 1) is a curve class.',
  },
];

/** The Picard number is at most h^{1,1}: Hodge classes in H² lie inside H^{1,1}. */
export function picardBound(h: Diamond): number | null {
  return dimension(h) >= 1 ? h[1][1] : null;
}

/** For degree 2p: the dimension b_{2p} of H^{2p} and the room h^{p,p} for Hodge classes inside it. */
export function hodgeRoom(h: Diamond, p: number): { b: number; hpp: number; row: number[] } | null {
  const n = dimension(h);
  if (!Number.isInteger(p) || p < 0 || p > n) return null;
  const row: number[] = [];
  for (let a = Math.min(2 * p, n); a >= 0 && 2 * p - a <= n; a--) row.push(h[a][2 * p - a]);
  return { b: row.reduce((s, v) => s + v, 0), hpp: h[p][p], row };
}
