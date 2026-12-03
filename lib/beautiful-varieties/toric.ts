/**
 * Toric variety utilities
 *
 * Pure math helpers for the "Polygons That Are Spaces" lesson:
 * - preset lattice polygons and the varieties they encode
 * - inward-normal fan computation from a (counterclockwise) polygon
 * - lattice-point counting (dimension of the space of sections)
 * - lattice length of edges
 * - edge self-intersection numbers via the smooth-fan relation
 *     u_{i-1} + u_{i+1} = -a_i · u_i
 * - the corner-chop operation (toric blow-up at a torus-fixed point)
 */

/** A point of the lattice Z² (or of R², for animation-interpolated polygons). */
export interface LatticePoint {
  x: number;
  y: number;
}

/** A convex lattice polygon, vertices in counterclockwise order. */
export type LatticePolygon = LatticePoint[];

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b > 0) {
    [a, b] = [b, a % b];
  }
  return a;
}

/** Primitive integer vector in the direction of v (v must be a nonzero integer vector). */
function primitive(v: LatticePoint): LatticePoint {
  const g = gcd(v.x, v.y);
  return g > 0 ? { x: v.x / g, y: v.y / g } : { x: 0, y: 0 };
}

/** Lattice length of the segment from p to q: the number of lattice steps along it. */
export function edgeLatticeLength(p: LatticePoint, q: LatticePoint): number {
  return gcd(q.x - p.x, q.y - p.y);
}

/**
 * The normal fan's rays: the inward-pointing primitive normal of each edge.
 * Edge i runs from vertex i to vertex i+1; for a counterclockwise polygon the
 * inward normal of the direction (dx, dy) is (-dy, dx).
 */
export function normalFan(polygon: LatticePolygon): LatticePoint[] {
  const n = polygon.length;
  return polygon.map((v, i) => {
    const w = polygon[(i + 1) % n];
    return primitive({ x: -(w.y - v.y), y: w.x - v.x });
  });
}

/** All lattice points inside or on the boundary of a convex lattice polygon. */
export function latticePoints(polygon: LatticePolygon): LatticePoint[] {
  const xs = polygon.map((p) => p.x);
  const ys = polygon.map((p) => p.y);
  const xMin = Math.ceil(Math.min(...xs));
  const xMax = Math.floor(Math.max(...xs));
  const yMin = Math.ceil(Math.min(...ys));
  const yMax = Math.floor(Math.max(...ys));
  const normals = normalFan(polygon);
  const points: LatticePoint[] = [];
  for (let x = xMin; x <= xMax; x++) {
    for (let y = yMin; y <= yMax; y++) {
      const inside = polygon.every((v, i) => {
        const u = normals[i];
        return u.x * (x - v.x) + u.y * (y - v.y) >= 0;
      });
      if (inside) points.push({ x, y });
    }
  }
  return points;
}

/**
 * Self-intersection number of the invariant curve attached to each edge.
 *
 * For a smooth complete toric surface with normal-fan rays u_i in
 * counterclockwise order, the boundary divisor D_i of ray u_i satisfies
 *   u_{i-1} + u_{i+1} = -a_i · u_i,   a_i = D_i².
 * Edge i of the polygon corresponds to the ray u_i (its inward normal), so
 * the returned array is indexed by edge. Requires a smooth (Delzant) polygon;
 * all presets and every chop of the standard triangle are smooth.
 */
export function edgeSelfIntersections(polygon: LatticePolygon): number[] {
  const u = normalFan(polygon);
  const n = u.length;
  return u.map((ui, i) => {
    const prev = u[(i - 1 + n) % n];
    const next = u[(i + 1) % n];
    const sx = prev.x + next.x;
    const sy = prev.y + next.y;
    // Solve (sx, sy) = -a (ui.x, ui.y) on a nonzero component of ui.
    return ui.x !== 0 ? -sx / ui.x : -sy / ui.y;
  });
}

/**
 * Chop the corner at vertex index i: replace the vertex v by the two points
 * at lattice distance `depth` along the two edges leaving it. For depth 1 at
 * a smooth corner this is exactly the toric blow-up of the corresponding
 * torus-fixed point; the new edge is the exceptional curve E with E² = -1.
 * Fractional depth is allowed for animation in-between frames.
 */
export function chopCorner(
  polygon: LatticePolygon,
  vertexIndex: number,
  depth = 1
): LatticePolygon {
  const n = polygon.length;
  const v = polygon[vertexIndex];
  const prev = polygon[(vertexIndex - 1 + n) % n];
  const next = polygon[(vertexIndex + 1) % n];
  const dIn = primitive({ x: prev.x - v.x, y: prev.y - v.y }); // toward previous vertex
  const dOut = primitive({ x: next.x - v.x, y: next.y - v.y }); // toward next vertex
  const a = { x: v.x + dIn.x * depth, y: v.y + dIn.y * depth };
  const b = { x: v.x + dOut.x * depth, y: v.y + dOut.y * depth };
  const result: LatticePolygon = [];
  for (let i = 0; i < n; i++) {
    if (i === vertexIndex) {
      // Counterclockwise order: the point on the incoming edge comes first.
      result.push(a, b);
    } else {
      result.push(polygon[i]);
    }
  }
  return result;
}

/** Signed Euclidean distance from p to each edge line (positive inside). */
export function distancesToEdges(polygon: LatticePolygon, p: LatticePoint): number[] {
  const n = polygon.length;
  return polygon.map((v, i) => {
    const w = polygon[(i + 1) % n];
    const nx = -(w.y - v.y);
    const ny = w.x - v.x;
    const len = Math.hypot(nx, ny);
    return (nx * (p.x - v.x) + ny * (p.y - v.y)) / len;
  });
}

/** A preset polygon with the variety it encodes. */
interface ToricPreset {
  id: string;
  polygonName: string;
  varietyName: string;
  polygon: LatticePolygon;
  wowFact: string;
}

export const TORIC_PRESETS: ToricPreset[] = [
  {
    id: 'triangle',
    polygonName: 'Unit triangle Δ',
    varietyName: 'the projective plane P²',
    polygon: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ],
    wowFact:
      '3 lattice points ↔ the 3 monomials 1, x, y — the linear forms on P². The three edges are the three coordinate lines X=0, Y=0, Z=0.',
  },
  {
    id: 'square',
    polygonName: 'Unit square',
    varietyName: 'P¹ × P¹ (a product of two lines)',
    polygon: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ],
    wowFact:
      '4 lattice points ↔ the 4 bilinear monomials 1, x, y, xy. Opposite edges of the square are the two rulings — every edge is a fiber P¹ with self-intersection 0.',
  },
  {
    id: 'double-triangle',
    polygonName: 'Dilated triangle 2Δ',
    varietyName: 'P² again — now wearing its degree-2 (Veronese) coat',
    polygon: [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 2 },
    ],
    wowFact:
      '6 lattice points ↔ the 6 monomials of degree ≤ 2 (1, x, y, x², xy, y²) ↔ the space of conics! Same fan as Δ, same variety — dilating the polygon changes the embedding, not the space.',
  },
  {
    id: 'trapezoid',
    polygonName: 'Trapezoid',
    varietyName: 'the Hirzebruch surface F₁ = P² blown up at a point',
    polygon: [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ],
    wowFact:
      'The triangle with one corner chopped off. The new top edge is the exceptional curve E with E² = −1 — the fingerprint of a blow-up. 5 lattice points ↔ a 5-dimensional space of sections.',
  },
  {
    id: 'hexagon',
    polygonName: 'Hexagon',
    varietyName: 'the del Pezzo surface of degree 6 = P² blown up at 3 points',
    polygon: [
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 1, y: 2 },
      { x: 0, y: 2 },
      { x: 0, y: 1 },
    ],
    wowFact:
      'All three corners of the triangle chopped: all 6 edges are (−1)-curves. Its 7 lattice points embed the surface in P⁶ as a degree-6 surface — the most symmetric del Pezzo of all.',
  },
];
