/**
 * Real Plane Algebraic Curves
 *
 * The zoo specimens (named classical curves), Harnack-style perturbation
 * families for building many-ovaled curves, and a connected-component counter
 * so oval counts shown on the page are measured rather than asserted.
 *
 * The marching-squares sampler is shared with the Hesse lesson.
 */

import { sampleImplicitCurve } from './hesse';

export { sampleImplicitCurve };

type ImplicitFn = (x: number, y: number) => number;

export interface ZooSpecimen {
  id: string;
  name: string;
  /** Display form of the implicit equation */
  equation: string;
  degree: number;
  /** Half-width of the square viewport to draw in */
  extent: number;
  /** One-line story */
  story: string;
  /** Optional single parameter with a slider */
  param?: { label: string; min: number; max: number; step: number; initial: number };
  /** Implicit function; `a` is the parameter value when the specimen has one */
  f: (a: number) => ImplicitFn;
}

export const ZOO: ZooSpecimen[] = [
  {
    id: 'lemniscate',
    name: 'Lemniscate of Bernoulli',
    equation: '(x² + y²)² = 2a²(x² − y²)',
    degree: 4,
    extent: 2.2,
    story:
      'The figure-eight Jacob Bernoulli published in 1694, describing it as a ribbon; the points where the product of the distances to two fixed foci equals the square of half the distance between them.',
    param: { label: 'a', min: 0.4, max: 1.4, step: 0.02, initial: 1 },
    f: (a) => (x, y) => {
      const r2 = x * x + y * y;
      return r2 * r2 - 2 * a * a * (x * x - y * y);
    },
  },
  {
    id: 'cassini',
    name: 'Cassini oval',
    equation: '((x² + y²) + a²)² − 4a²x² = b⁴',
    degree: 4,
    extent: 2.4,
    story:
      'The locus where the product of distances to two foci is constant. Slide b through a and watch two separate ovals fuse into one — at exactly b = a the curve is the lemniscate.',
    param: { label: 'b', min: 0.55, max: 1.5, step: 0.01, initial: 1.15 },
    f: (b) => (x, y) => {
      const a = 1;
      const s = x * x + y * y + a * a;
      return s * s - 4 * a * a * x * x - Math.pow(b, 4);
    },
  },
  {
    id: 'trifolium',
    name: 'Trifolium',
    equation: '(x² + y²)² = x(x² − 3y²) · a',
    degree: 4,
    extent: 1.4,
    story: 'A three-petalled rose that happens to be algebraic — the real quartic with a triple point at the origin.',
    param: { label: 'a', min: 0.6, max: 2, step: 0.02, initial: 1 },
    f: (a) => (x, y) => {
      const r2 = x * x + y * y;
      return r2 * r2 - a * x * (x * x - 3 * y * y);
    },
  },
  {
    id: 'quadrifolium',
    name: 'Quadrifolium',
    equation: '(x² + y²)³ = 4a²x²y²',
    degree: 6,
    extent: 1.3,
    story: 'The four-petalled rose r = a·sin(2θ), cleared of trigonometry into a sextic.',
    param: { label: 'a', min: 0.5, max: 1.5, step: 0.02, initial: 1 },
    f: (a) => (x, y) => {
      const r2 = x * x + y * y;
      return r2 * r2 * r2 - 4 * a * a * x * x * y * y;
    },
  },
  {
    id: 'cardioid',
    name: 'Cardioid',
    equation: '(x² + y² − ax)² = a²(x² + y²)',
    degree: 4,
    extent: 2.6,
    story:
      'The heart traced by a point on a circle rolling around an equal circle — and the shape of the bright caustic in a coffee cup.',
    param: { label: 'a', min: 0.5, max: 1.5, step: 0.02, initial: 1 },
    f: (a) => (x, y) => {
      const r2 = x * x + y * y;
      const s = r2 - a * x;
      return s * s - a * a * r2;
    },
  },
  {
    id: 'deltoid',
    name: 'Deltoid (Steiner)',
    equation: '(x² + y²)² + 18a²(x² + y²) − 27a⁴ = 8a(x³ − 3xy²)',
    degree: 4,
    extent: 3.4,
    story:
      'A three-cusped hypocycloid, and the shape swept by the Simson line of a triangle. Steiner studied it in 1856.',
    param: { label: 'a', min: 0.5, max: 1.3, step: 0.02, initial: 1 },
    f: (a) => (x, y) => {
      const r2 = x * x + y * y;
      return (
        r2 * r2 + 18 * a * a * r2 - 27 * Math.pow(a, 4) - 8 * a * (x * x * x - 3 * x * y * y)
      );
    },
  },
  {
    id: 'astroid',
    name: 'Astroid',
    equation: '(x² + y² − a²)³ + 27a²x²y² = 0',
    degree: 6,
    extent: 1.4,
    story:
      'The four-cusped star traced by a point on a small circle rolling inside a larger one. Its cusps are the reason it is a sextic rather than a quartic.',
    param: { label: 'a', min: 0.6, max: 1.3, step: 0.02, initial: 1 },
    f: (a) => (x, y) => {
      const s = x * x + y * y - a * a;
      return s * s * s + 27 * a * a * x * x * y * y;
    },
  },
  {
    id: 'folium',
    name: 'Folium of Descartes',
    equation: 'x³ + y³ = 3axy',
    degree: 3,
    extent: 3.2,
    story:
      'Descartes proposed it to Fermat in 1638 as a challenge for finding tangents. It has a loop, a node at the origin, and an asymptote — a cubic with only one real branch escaping.',
    param: { label: 'a', min: 0.4, max: 1.6, step: 0.02, initial: 1 },
    f: (a) => (x, y) => x * x * x + y * y * y - 3 * a * x * y,
  },
];

// ---------------------------------------------------------------------------
// Harnack bound and oval-building perturbations
// ---------------------------------------------------------------------------

/** Harnack's bound (1876): a smooth real curve of degree d has at most
 *  (d−1)(d−2)/2 + 1 connected components, and the bound is attained. */
export function harnackBound(d: number): number {
  return ((d - 1) * (d - 2)) / 2 + 1;
}

/** An ellipse in general position as an implicit function. */
function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  theta = 0
): ImplicitFn {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const u = c * dx + s * dy;
    const v = -s * dx + c * dy;
    return (u * u) / (rx * rx) + (v * v) / (ry * ry) - 1;
  };
}

/**
 * Harnack's small-perturbation trick. Take a product of conics — a singular
 * curve, since it is a union — and nudge it by ±ε. Each intersection point of
 * the factors is a node, and the perturbation resolves every node into a small
 * arc, splitting the union into ovals. The sign of ε decides which way each
 * node opens, so the two signs give genuinely different oval arrangements.
 */
export interface PerturbationFamily {
  degree: number;
  extent: number;
  /** Number of conic factors multiplied together */
  factors: ImplicitFn[];
  description: string;
}

export const QUARTIC_FAMILY: PerturbationFamily = {
  degree: 4,
  extent: 2.6,
  factors: [ellipse(0, 0, 1.85, 0.85, 0), ellipse(0, 0, 0.85, 1.85, 0)],
  description: 'Two crossed ellipses meeting in 4 points.',
};

/**
 * Three conics chosen by search to maximise the oval count of the perturbed
 * product. It reaches 9 of Harnack's 11 — perturbing by a *constant* epsilon
 * cannot do better here; attaining 11 needs Harnack's finer construction,
 * where the perturbing term is itself a polynomial. The demo counts ovals
 * programmatically, so the number shown is always the measured truth.
 */
export const SEXTIC_FAMILY: PerturbationFamily = {
  degree: 6,
  extent: 2.9,
  factors: [
    ellipse(0, 0, 1.8, 1.08, 0),
    ellipse(0, 0, 2.4, 0.3, 0.35),
    ellipse(0, 0, 2.4, 0.3, -0.35 + Math.PI / 2),
  ],
  description: 'A round ellipse crossed by two long thin ones — 12 nodes in all.',
};

/** The perturbed curve: (product of factors) − ε. */
export function perturbed(family: PerturbationFamily, eps: number): ImplicitFn {
  return (x, y) => {
    let p = 1;
    for (const f of family.factors) p *= f(x, y);
    return p - eps;
  };
}

// ---------------------------------------------------------------------------
// Component counting (so displayed oval counts are measured, not asserted)
// ---------------------------------------------------------------------------

/**
 * Count the connected components of {f = 0} inside the viewport by flood-fill
 * on the sign field: label each connected region of {f > 0} and {f < 0}, then
 * apply Euler's relation for a plane graph. Counting the curve directly is
 * fiddly, but the regions are easy — for a smooth curve whose ovals all lie
 * inside the viewport, the number of ovals is (number of regions) − 1.
 */
export function countOvals(
  f: ImplicitFn,
  extent: number,
  resolution = 380
): number {
  const n = resolution;
  const step = (2 * extent) / n;
  const sign = new Int8Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) {
    const y = -extent + j * step;
    for (let i = 0; i <= n; i++) {
      const v = f(-extent + i * step, y);
      sign[j * (n + 1) + i] = v > 0 ? 1 : -1;
    }
  }

  const labels = new Int32Array((n + 1) * (n + 1)).fill(0);
  let regions = 0;
  const stack: number[] = [];

  for (let start = 0; start < sign.length; start++) {
    if (labels[start] !== 0) continue;
    regions++;
    const s = sign[start];
    labels[start] = regions;
    stack.length = 0;
    stack.push(start);

    while (stack.length > 0) {
      const idx = stack.pop() as number;
      const i = idx % (n + 1);
      const j = Math.floor(idx / (n + 1));
      // 4-neighbourhood
      if (i > 0) {
        const k = idx - 1;
        if (labels[k] === 0 && sign[k] === s) {
          labels[k] = regions;
          stack.push(k);
        }
      }
      if (i < n) {
        const k = idx + 1;
        if (labels[k] === 0 && sign[k] === s) {
          labels[k] = regions;
          stack.push(k);
        }
      }
      if (j > 0) {
        const k = idx - (n + 1);
        if (labels[k] === 0 && sign[k] === s) {
          labels[k] = regions;
          stack.push(k);
        }
      }
      if (j < n) {
        const k = idx + (n + 1);
        if (labels[k] === 0 && sign[k] === s) {
          labels[k] = regions;
          stack.push(k);
        }
      }
    }
  }

  // Each closed oval separates one extra region from the rest.
  return Math.max(0, regions - 1);
}

// ---------------------------------------------------------------------------
// Hilbert's 16th problem: the M-sextic nesting schemes
// ---------------------------------------------------------------------------

export interface NestingScheme {
  id: string;
  name: string;
  discoverer: string;
  year: number;
  /** Free ovals not containing anything */
  freeOvals: number;
  /** Ovals sitting inside one distinguished oval */
  nestedOvals: number;
  /** Notation used in the literature, e.g. "⟨9 ⊔ 1⟨1⟩⟩" */
  notation: string;
  story: string;
}

/**
 * The three maximal ("M-") arrangements of a smooth real sextic: each has
 * 11 ovals — Harnack's bound for degree 6 — but they nest differently. Hilbert
 * believed only two were possible; Gudkov found the third and proved the list
 * complete in 1969.
 */
export const M_SEXTIC_SCHEMES: NestingScheme[] = [
  {
    id: 'harnack',
    name: "Harnack's scheme",
    discoverer: 'Axel Harnack',
    year: 1876,
    freeOvals: 9,
    nestedOvals: 1,
    notation: '⟨9 ⊔ 1⟨1⟩⟩',
    story:
      'Harnack proved the bound of 11 ovals for a sextic and built a curve attaining it, with nine ovals lying free and one more tucked inside an eleventh.',
  },
  {
    id: 'hilbert',
    name: "Hilbert's scheme",
    discoverer: 'David Hilbert',
    year: 1891,
    freeOvals: 1,
    nestedOvals: 9,
    notation: '⟨1 ⊔ 1⟨9⟩⟩',
    story:
      'Hilbert constructed a different 11-oval sextic with nine ovals inside one and a single oval outside, and conjectured these two were the only possibilities.',
  },
  {
    id: 'gudkov',
    name: "Gudkov's scheme",
    discoverer: 'Dmitrii Gudkov',
    year: 1969,
    freeOvals: 5,
    nestedOvals: 5,
    notation: '⟨5 ⊔ 1⟨5⟩⟩',
    story:
      'Gudkov found the missing third scheme — five ovals nested inside one, with five more outside — and proved the list of three is complete. It took seventy-eight years to close the case Hilbert had opened.',
  },
];
