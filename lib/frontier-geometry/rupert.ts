/**
 * Rupert's property: can a convex solid pass through a straight tunnel bored
 * through a copy of itself?
 *
 * Looking down the tunnel, that is a question about shadows. Orient the solid
 * twice, project both copies onto the plane perpendicular to the tunnel, and
 * ask whether the second shadow (possibly turned in the plane by α) fits
 * strictly inside the first. All the solids here are centrally symmetric, so
 * their shadows are too, and a translate fits if and only if the centred copy
 * fits (average the translate with its reflection). That leaves five angles,
 * exactly the parameters (θ₁, φ₁, θ₂, φ₂, α) of Steininger and Yurkevich.
 *
 * The measured quantity is the Nieuwland number of an orientation pair: the
 * largest s for which s·(inner shadow) fits in the outer shadow. The solid is
 * Rupert exactly when some orientation pair gives s > 1.
 */

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export interface Orientation {
  theta1: number;
  phi1: number;
  theta2: number;
  phi2: number;
  alpha: number;
}

// ---------------------------------------------------------------------------
// Solids
// ---------------------------------------------------------------------------

const PHI = (1 + Math.sqrt(5)) / 2;

function signs3(v: Vec3): Vec3[] {
  const out: Vec3[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        const p: Vec3 = [v[0] * sx, v[1] * sy, v[2] * sz];
        if (!out.some((q) => q[0] === p[0] && q[1] === p[1] && q[2] === p[2])) out.push(p);
      }
  return out;
}

function cyclic(v: Vec3): Vec3[] {
  return [v, [v[1], v[2], v[0]], [v[2], v[0], v[1]]];
}

const CUBE: Vec3[] = signs3([1, 1, 1]);

const OCTAHEDRON: Vec3[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const ICOSAHEDRON: Vec3[] = cyclic([0, 1, PHI]).flatMap(signs3);

const DODECAHEDRON: Vec3[] = [
  ...CUBE,
  ...cyclic([0, 1 / PHI, PHI]).flatMap(signs3),
];

/**
 * The three generating points of the Noperthedron, exactly as printed in
 * Steininger and Yurkevich, "A convex polyhedron without Rupert's property"
 * (arXiv:2508.18475, 2025). C₁ has norm exactly 1.
 */
export const NOPERTHEDRON_GENERATORS: Vec3[] = [
  [152024884 / 259375205, 0, 210152163 / 259375205],
  [0.6632738028, 0.6106948881, 0.3980949609],
  [0.8193990033, 0.5298215096, 0.1230614493],
];

/**
 * The group 𝒞₃₀: rotations about the z-axis by multiples of 2π/15, each with
 * or without the point reflection −Id.
 */
export function c30Element(k: number, reflect: boolean, p: Vec3): Vec3 {
  const a = (2 * Math.PI * k) / 15;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const q: Vec3 = [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]];
  return reflect ? [-q[0], -q[1], -q[2]] : q;
}

/** The 90 vertices, generator-major: index = 30·generator + 15·reflect + k. */
export function noperthedronVertices(): Vec3[] {
  const out: Vec3[] = [];
  for (const g of NOPERTHEDRON_GENERATORS)
    for (const reflect of [false, true])
      for (let k = 0; k < 15; k++) out.push(c30Element(k, reflect, g));
  return out;
}

export type SolidId = 'cube' | 'octahedron' | 'dodecahedron' | 'icosahedron' | 'noperthedron';

export interface Solid {
  id: SolidId;
  name: string;
  vertices: Vec3[];
}

function normalise(vertices: Vec3[]): Vec3[] {
  const r = Math.max(...vertices.map((v) => Math.hypot(v[0], v[1], v[2])));
  return vertices.map((v) => [v[0] / r, v[1] / r, v[2] / r]);
}

export const SOLIDS: Record<SolidId, Solid> = {
  cube: { id: 'cube', name: 'Cube', vertices: normalise(CUBE) },
  octahedron: { id: 'octahedron', name: 'Octahedron', vertices: normalise(OCTAHEDRON) },
  dodecahedron: { id: 'dodecahedron', name: 'Dodecahedron', vertices: normalise(DODECAHEDRON) },
  icosahedron: { id: 'icosahedron', name: 'Icosahedron', vertices: normalise(ICOSAHEDRON) },
  noperthedron: { id: 'noperthedron', name: 'Noperthedron', vertices: noperthedronVertices() },
};

// ---------------------------------------------------------------------------
// Shadows
// ---------------------------------------------------------------------------

/** Unit vector the solid is viewed along, in the paper's spherical coordinates. */
export function viewDirection(theta: number, phi: number): Vec3 {
  return [Math.cos(theta) * Math.sin(phi), Math.sin(theta) * Math.sin(phi), Math.cos(phi)];
}

/** Orthonormal basis (e₁, e₂) of the plane perpendicular to viewDirection(θ, φ). */
export function shadowBasis(theta: number, phi: number): [Vec3, Vec3] {
  return [
    [-Math.sin(theta), Math.cos(theta), 0],
    [-Math.cos(theta) * Math.cos(phi), -Math.sin(theta) * Math.cos(phi), Math.sin(phi)],
  ];
}

export function project(vertices: Vec3[], theta: number, phi: number, alpha = 0): Vec2[] {
  const [e1, e2] = shadowBasis(theta, phi);
  const c = Math.cos(alpha);
  const s = Math.sin(alpha);
  return vertices.map((v) => {
    const x = e1[0] * v[0] + e1[1] * v[1] + e1[2] * v[2];
    const y = e2[0] * v[0] + e2[1] * v[1] + e2[2] * v[2];
    return [c * x - s * y, s * x + c * y];
  });
}

/** Convex hull by Andrew's monotone chain, counter-clockwise, no repeated point. */
export function convexHull(points: Vec2[]): Vec2[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length <= 2) return pts;
  const cross = (o: Vec2, a: Vec2, b: Vec2) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Vec2[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 1e-14)
      lower.pop();
    lower.push(p);
  }
  const upper: Vec2[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 1e-14)
      upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/**
 * Largest s with s·inner ⊆ outer, for convex polygons containing the origin.
 * Each edge of `outer` is a half-plane n·x ≤ h; inner's support in direction n
 * must not exceed h / s.
 */
export function fitScale(outer: Vec2[], inner: Vec2[]): number {
  let best = Infinity;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i];
    const b = outer[(i + 1) % outer.length];
    const nx = b[1] - a[1];
    const ny = a[0] - b[0];
    const h = nx * a[0] + ny * a[1];
    if (h <= 0) return 0;
    let support = -Infinity;
    for (const p of inner) support = Math.max(support, nx * p[0] + ny * p[1]);
    if (support > 0) best = Math.min(best, h / support);
  }
  return best;
}

export interface Shadows {
  outer: Vec2[];
  inner: Vec2[];
  scale: number;
}

/** Both shadow hulls and the Nieuwland number of one orientation pair. */
export function shadows(vertices: Vec3[], o: Orientation): Shadows {
  const outer = convexHull(project(vertices, o.theta1, o.phi1));
  const inner = convexHull(project(vertices, o.theta2, o.phi2, o.alpha));
  return { outer, inner, scale: fitScale(outer, inner) };
}

export function nieuwland(vertices: Vec3[], o: Orientation): number {
  return shadows(vertices, o).scale;
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

/** Deterministic PRNG so searches and tests are reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomOrientation(rand: () => number): Orientation {
  return {
    theta1: rand() * 2 * Math.PI,
    phi1: Math.acos(1 - 2 * rand()),
    theta2: rand() * 2 * Math.PI,
    phi2: Math.acos(1 - 2 * rand()),
    alpha: rand() * 2 * Math.PI,
  };
}

const KEYS: (keyof Orientation)[] = ['theta1', 'phi1', 'theta2', 'phi2', 'alpha'];

/**
 * One round of a shrinking random hill climb. Returns the improved state; call
 * repeatedly (the demo does a few per animation frame).
 */
export interface SearchState {
  current: Orientation;
  score: number;
  step: number;
}

export function startSearch(vertices: Vec3[], rand: () => number): SearchState {
  const current = randomOrientation(rand);
  return { current, score: nieuwland(vertices, current), step: 0.4 };
}

export function searchStep(
  vertices: Vec3[],
  state: SearchState,
  rand: () => number,
  tries = 12
): SearchState {
  let { current, score, step } = state;
  let improved = false;
  for (let i = 0; i < tries; i++) {
    const candidate = { ...current };
    for (const key of KEYS) candidate[key] += (rand() * 2 - 1) * step;
    const s = nieuwland(vertices, candidate);
    if (s > score) {
      current = candidate;
      score = s;
      improved = true;
    }
  }
  step = improved ? Math.min(step * 1.2, 0.6) : Math.max(step * 0.7, 1e-6);
  return { current, score, step };
}

/** Multi-start search: the best Nieuwland number found in `restarts` climbs. */
export function bestNieuwland(
  vertices: Vec3[],
  seed: number,
  restarts: number,
  stepsPerClimb: number
): { orientation: Orientation; scale: number } {
  const rand = mulberry32(seed);
  let best: SearchState | null = null;
  for (let r = 0; r < restarts; r++) {
    let state = startSearch(vertices, rand);
    for (let i = 0; i < stepsPerClimb; i++) state = searchStep(vertices, state, rand);
    if (!best || state.score > best.score) best = state;
  }
  return { orientation: best!.current, scale: best!.score };
}

/** Nieuwland's constant: the largest cube that can pass through a unit cube. */
export const CUBE_NIEUWLAND = (3 * Math.SQRT2) / 4;
