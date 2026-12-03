/**
 * ADE (du Val) Singularity Data
 *
 * The simple surface singularities C²/Γ, classified by the simply-laced
 * Dynkin diagrams A_n, D_n, E₆, E₇, E₈. This file collects, for each type:
 *
 * - the standard complex equation (display string),
 * - a real-renderable sign variant of the equation (over C all sign variants
 *   are equivalent under coordinate scaling, but over R the standard all-plus
 *   forms can have nearly empty real locus — we pick variants with rich
 *   real pictures),
 * - Dynkin diagram node/edge data (the dual graph of the minimal resolution),
 * - the corresponding finite subgroup of SU(2) (McKay correspondence),
 * - Cartan / intersection matrix helpers.
 */

// ─── Dynkin diagrams ───────────────────────────────────────────────────────────

interface DynkinNode {
  /** Layout coordinates in abstract grid units (scaled by the SVG renderer) */
  x: number;
  y: number;
}

export interface DynkinDiagram {
  nodes: DynkinNode[];
  /** Undirected edges as pairs of node indices */
  edges: [number, number][];
}

/**
 * Build the simply-laced Dynkin diagram of the given family and rank.
 * - A_n: a chain of n nodes
 * - D_n (n ≥ 4): a chain of n−2 nodes with a fork of two nodes at one end
 * - E_n (n = 6, 7, 8): a chain of n−1 nodes with one node attached to the
 *   third node of the chain
 */
function makeDynkin(family: 'A' | 'D' | 'E', rank: number): DynkinDiagram {
  const nodes: DynkinNode[] = [];
  const edges: [number, number][] = [];

  if (family === 'A') {
    for (let i = 0; i < rank; i++) nodes.push({ x: i, y: 0 });
    for (let i = 0; i < rank - 1; i++) edges.push([i, i + 1]);
  } else if (family === 'D') {
    // Chain of n−2 nodes, fork of two at the right end
    for (let i = 0; i < rank - 2; i++) nodes.push({ x: i, y: 0 });
    nodes.push({ x: rank - 2, y: -0.6 });
    nodes.push({ x: rank - 2, y: 0.6 });
    for (let i = 0; i < rank - 3; i++) edges.push([i, i + 1]);
    edges.push([rank - 3, rank - 2]);
    edges.push([rank - 3, rank - 1]);
  } else {
    // E_n: chain of n−1 nodes, branch node above the third node
    for (let i = 0; i < rank - 1; i++) nodes.push({ x: i, y: 0 });
    nodes.push({ x: 2, y: 1 });
    for (let i = 0; i < rank - 2; i++) edges.push([i, i + 1]);
    edges.push([2, rank - 1]);
  }

  return { nodes, edges };
}

/**
 * Cartan matrix of a simply-laced diagram: 2 on the diagonal,
 * −1 for each edge, 0 otherwise.
 */
export function cartanMatrix(diagram: DynkinDiagram): number[][] {
  const n = diagram.nodes.length;
  const C: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 2 : 0))
  );
  for (const [a, b] of diagram.edges) {
    C[a][b] = -1;
    C[b][a] = -1;
  }
  return C;
}

/**
 * Intersection matrix of the exceptional curves in the minimal resolution:
 * each curve is a P¹ with self-intersection −2, and two curves meet
 * transversally in one point exactly when their nodes are joined.
 * This is precisely the NEGATIVE of the Cartan matrix.
 */
export function intersectionMatrix(diagram: DynkinDiagram): number[][] {
  return cartanMatrix(diagram).map((row) => row.map((v) => -v));
}

/**
 * The blow-up story for A_n: each blow-up of an A_k point (k ≥ 2) produces
 * two new exceptional curves and leaves an A_{k−2} point between them;
 * blowing up an A₁ point produces a single −2 curve. So the chain of n
 * curves fills in from the outside in, over ceil(n/2) blow-ups.
 *
 * Returns, for each blow-up step, the (0-indexed) chain positions of the
 * exceptional curves that appear at that step.
 */
export function aTypeBlowupSteps(n: number): number[][] {
  const steps: number[][] = [];
  for (let k = 1; k <= Math.ceil(n / 2); k++) {
    const left = k - 1;
    const right = n - k;
    steps.push(left === right ? [left] : [left, right]);
  }
  return steps;
}

// ─── The gallery entries ───────────────────────────────────────────────────────

export interface ADEEntry {
  /** Machine id, e.g. 'A2', 'E8' */
  id: string;
  family: 'A' | 'D' | 'E';
  /** Rank n = number of exceptional curves = number of Dynkin nodes */
  rank: number;
  /** Display name with subscript, e.g. 'A₂' */
  displayName: string;
  /** Standard complex normal form (display string) */
  complexEquation: string;
  /** The real sign variant actually rendered (display string) */
  realEquation: string;
  /** Why this real form was chosen / what to look for */
  realNote: string;
  /** Implicit function for marching cubes; the surface is f = 0 */
  implicit: (x: number, y: number, z: number) => number;
  /** Cube domain half-width for the isosurface extraction */
  bounds: { min: number; max: number };
  dynkin: DynkinDiagram;
  /** McKay correspondence: the finite subgroup Γ ⊂ SU(2) with C²/Γ ≅ this */
  group: { name: string; order: number };
  /** One-line gallery caption */
  blurb: string;
}

function aType(n: number, realEq: string, note: string, blurb: string): ADEEntry {
  return {
    id: `A${n}`,
    family: 'A',
    rank: n,
    displayName: `A${subscript(n)}`,
    complexEquation: `x² + y² + z${superscript(n + 1)} = 0`,
    realEquation: realEq,
    realNote: note,
    implicit: (x, y, z) => x * x + y * y - Math.pow(z, n + 1),
    bounds: { min: -1.3, max: 1.3 },
    dynkin: makeDynkin('A', n),
    group: { name: `cyclic ℤ/${n + 1}`, order: n + 1 },
    blurb,
  };
}

function subscript(n: number): string {
  const digits = '₀₁₂₃₄₅₆₇₈₉';
  return String(n)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}

function superscript(n: number): string {
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return String(n)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}

export const ADE_GALLERY: ADEEntry[] = [
  aType(
    1,
    'x² + y² = z²',
    'The ordinary double cone — the only du Val singularity whose real picture equals the textbook picture.',
    'The ordinary double point: two smooth sheets meeting at a single point. One blow-up resolves it.'
  ),
  aType(
    2,
    'x² + y² = z³',
    'A rotationally symmetric cusp: the horn only exists for z ≥ 0, sharpening to a point at the origin.',
    'The cusp of surfaces. Its resolution graph is a chain of two −2 curves.'
  ),
  aType(
    3,
    'x² + y² = z⁴',
    'z⁴ is positive on both sides, so two horns meet tangentially at the origin — a pinched hourglass.',
    'The tacnode analogue: two tangent horns kissing at one point.'
  ),
  aType(
    4,
    'x² + y² = z⁵',
    'A quintic horn, flatter and sharper than the cusp — the pinch at the origin is more degenerate.',
    'Higher A-type: the chain of exceptional curves grows one node per exponent.'
  ),
  {
    id: 'D4',
    family: 'D',
    rank: 4,
    displayName: 'D₄',
    complexEquation: 'x² + y²z + z³ = 0',
    realEquation: 'x² = z(y² − z²)',
    realNote:
      'The sign variant x² = z(y − z)(y + z) puts three crease lines through the origin — the classic threefold-symmetric pinch.',
    implicit: (x, y, z) => x * x - z * (y * y - z * z),
    bounds: { min: -1.3, max: 1.3 },
    dynkin: makeDynkin('D', 4),
    group: { name: 'binary dihedral 2D₂', order: 8 },
    blurb:
      'The most symmetric D-type: its Dynkin diagram has a threefold symmetry no other diagram enjoys.',
  },
  {
    id: 'D5',
    family: 'D',
    rank: 5,
    displayName: 'D₅',
    complexEquation: 'x² + y²z + z⁴ = 0',
    realEquation: 'x² = z(y² − z³)',
    realNote:
      'The whole y-axis lies on this surface as a sharp crease; the sheet blooms out on one side of it.',
    implicit: (x, y, z) => x * x - z * (y * y - z * z * z),
    bounds: { min: -1.3, max: 1.3 },
    dynkin: makeDynkin('D', 5),
    group: { name: 'binary dihedral 2D₃', order: 12 },
    blurb: 'A forked resolution graph: a chain of three curves with two prongs at the end.',
  },
  {
    id: 'E6',
    family: 'E',
    rank: 6,
    displayName: 'E₆',
    complexEquation: 'x² + y³ + z⁴ = 0',
    realEquation: 'x² = y³ − z⁴',
    realNote:
      'Flipping the sign of y³ opens a cusped horn along the +y axis, flattened by the z⁴ term.',
    implicit: (x, y, z) => x * x - y * y * y + z * z * z * z,
    bounds: { min: -1.4, max: 1.4 },
    dynkin: makeDynkin('E', 6),
    group: { name: 'binary tetrahedral 2T', order: 24 },
    blurb: 'The first exceptional singularity — the shadow of the tetrahedron inside C².',
  },
  {
    id: 'E7',
    family: 'E',
    rank: 7,
    displayName: 'E₇',
    complexEquation: 'x² + y³ + yz³ = 0',
    realEquation: 'x² = yz³ − y³',
    realNote:
      'This is the standard form with z ↦ −z. The z-axis is a crease on the surface, with a broad sheet on one side and a narrow fin on the other.',
    implicit: (x, y, z) => x * x - y * (z * z * z - y * y),
    bounds: { min: -1.4, max: 1.4 },
    dynkin: makeDynkin('E', 7),
    group: { name: 'binary octahedral 2O', order: 48 },
    blurb: 'The cube and octahedron share this singularity — dual solids, one symmetry group.',
  },
  {
    id: 'E8',
    family: 'E',
    rank: 8,
    displayName: 'E₈',
    complexEquation: 'x² + y³ + z⁵ = 0',
    realEquation: 'x² = z⁵ − y³',
    realNote:
      'The exponents 2, 3, 5 of the Platonic axes. The real slice is a folded sheet with a cusped crease through the origin.',
    implicit: (x, y, z) => x * x - Math.pow(z, 5) + y * y * y,
    bounds: { min: -1.4, max: 1.4 },
    dynkin: makeDynkin('E', 8),
    group: { name: 'binary icosahedral 2I', order: 120 },
    blurb: 'The deepest of them all: icosahedron, order 120, and the largest exceptional diagram.',
  },
];

export function getADEEntry(id: string): ADEEntry {
  return ADE_GALLERY.find((e) => e.id === id) ?? ADE_GALLERY[0];
}

// ─── The threefold correspondence (demo 3) ─────────────────────────────────────

export type PlatonicSolidKind =
  | 'pyramid' // cyclic symmetry — pentagonal pyramid
  | 'prism' // dihedral symmetry — pentagonal prism
  | 'tetrahedron'
  | 'octahedron'
  | 'icosahedron';

export interface ADECorrespondenceRow {
  id: string;
  /** Dynkin family label, e.g. 'Aₙ' or 'E₈' */
  dynkinLabel: string;
  /** Representative diagram to draw */
  diagram: DynkinDiagram;
  solid: PlatonicSolidKind;
  solidLabel: string;
  groupName: string;
  groupOrder: string;
  equation: string;
  fact: string;
}

export const ADE_CORRESPONDENCE: ADECorrespondenceRow[] = [
  {
    id: 'A',
    dynkinLabel: 'Aₙ',
    diagram: makeDynkin('A', 4),
    solid: 'pyramid',
    solidLabel: 'Cyclic rotations of an n+1-gon',
    groupName: 'cyclic ℤ/(n+1)',
    groupOrder: 'order n + 1',
    equation: 'x² + y² + zⁿ⁺¹ = 0',
    fact:
      'The tame infinite family. The cyclic group of rotations of a regular polygon, lifted to SU(2), quotients the plane into the Aₙ cone. Its resolution is a simple chain of n spheres — the Aₙ Dynkin diagram, which also indexes the Lie algebra su(n+1).',
  },
  {
    id: 'D',
    dynkinLabel: 'Dₙ',
    diagram: makeDynkin('D', 5),
    solid: 'prism',
    solidLabel: 'Dihedral symmetries of a prism',
    groupName: 'binary dihedral 2D(n−2)',
    groupOrder: 'order 4(n − 2)',
    equation: 'x² + y²z + zⁿ⁻¹ = 0',
    fact:
      'Add the flips of the polygon to the rotations and you get the dihedral group; its double cover in SU(2) is the binary dihedral group. The resolution graph forks: a chain with two prongs — exactly the Dₙ diagram of the Lie algebra so(2n).',
  },
  {
    id: 'E6',
    dynkinLabel: 'E₆',
    diagram: makeDynkin('E', 6),
    solid: 'tetrahedron',
    solidLabel: 'Tetrahedron',
    groupName: 'binary tetrahedral 2T',
    groupOrder: 'order 24',
    equation: 'x² + y³ + z⁴ = 0',
    fact:
      'The rotation group of the tetrahedron has order 12; its double cover in SU(2) has order 24. Quotient the plane by it and you get x² + y³ + z⁴ = 0, whose resolution graph is E₆ — the first exceptional Dynkin diagram.',
  },
  {
    id: 'E7',
    dynkinLabel: 'E₇',
    diagram: makeDynkin('E', 7),
    solid: 'octahedron',
    solidLabel: 'Octahedron / cube',
    groupName: 'binary octahedral 2O',
    groupOrder: 'order 48',
    equation: 'x² + y³ + yz³ = 0',
    fact:
      'The cube and the octahedron are dual, so they share one rotation group of order 24; its binary double cover has order 48 and produces the E₇ singularity. One row of the table for two Platonic solids.',
  },
  {
    id: 'E8',
    dynkinLabel: 'E₈',
    diagram: makeDynkin('E', 8),
    solid: 'icosahedron',
    solidLabel: 'Icosahedron / dodecahedron',
    groupName: 'binary icosahedral 2I',
    groupOrder: 'order 120',
    equation: 'x² + y³ + z⁵ = 0',
    fact:
      'The largest exceptional. The icosahedron (and its dual dodecahedron) has rotation group of order 60 — the alternating group A₅ — whose double cover in SU(2) has order 120. Klein showed in 1884 that its quotient is x² + y³ + z⁵ = 0, and its resolution graph is E₈, the biggest exceptional Dynkin diagram.',
  },
];
