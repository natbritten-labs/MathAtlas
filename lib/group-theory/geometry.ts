/**
 * Geometric utilities for polygon symmetry visualizations
 */

export interface Point {
  x: number;
  y: number;
}

interface Transform {
  vertices: Point[];
  label: string;
  permutation: number[];
}

/**
 * Compute vertices of a regular n-gon centered at origin with given radius
 * Vertex 0 is at the top (angle -PI/2)
 */
export function regularPolygonVertices(n: number, radius: number = 1): Point[] {
  const vertices: Point[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    vertices.push({
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
    });
  }
  return vertices;
}

/**
 * Apply rotation by k steps (k * 2pi/n) to vertex indices
 */
export function applyRotation(n: number, k: number): number[] {
  return Array.from({ length: n }, (_, i) => (i + k) % n);
}

/**
 * Apply reflection across axis through vertex 0 and center
 */
export function applyReflection(n: number): number[] {
  return Array.from({ length: n }, (_, i) => (n - i) % n);
}

/**
 * Apply a permutation to a set of points, returning new positions
 */
function applyPermutationToPoints(points: Point[], perm: number[]): Point[] {
  const result = new Array(points.length);
  for (let i = 0; i < perm.length; i++) {
    result[perm[i]] = points[i];
  }
  return result;
}

/**
 * Interpolate between two sets of points for animation
 * t ranges from 0 to 1
 */
export function interpolatePoints(from: Point[], to: Point[], t: number): Point[] {
  const eased = cubicEaseOut(t);
  return from.map((p, i) => ({
    x: p.x + (to[i].x - p.x) * eased,
    y: p.y + (to[i].y - p.y) * eased,
  }));
}

function cubicEaseOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Get all symmetries of a regular n-gon as labeled transforms
 */
export function getAllSymmetries(n: number, radius: number = 1): Transform[] {
  const baseVertices = regularPolygonVertices(n, radius);
  const symmetries: Transform[] = [];

  // Identity
  symmetries.push({
    vertices: baseVertices,
    label: 'e',
    permutation: Array.from({ length: n }, (_, i) => i),
  });

  // Rotations r, r^2, ..., r^{n-1}
  for (let k = 1; k < n; k++) {
    const perm = applyRotation(n, k);
    symmetries.push({
      vertices: applyPermutationToPoints(baseVertices, perm),
      label: k === 1 ? 'r' : `r${superscript(k)}`,
      permutation: perm,
    });
  }

  // Reflections sr^k. Products in this module read right to left (a * b
  // applies b first), so sr^k = s ∘ r^k: rotate by k steps, then reflect.
  const refBase = applyReflection(n);
  for (let k = 0; k < n; k++) {
    const rot = applyRotation(n, k);
    const perm = new Array(n);
    for (let i = 0; i < n; i++) {
      perm[i] = refBase[rot[i]];
    }
    symmetries.push({
      vertices: applyPermutationToPoints(baseVertices, perm),
      label: k === 0 ? 's' : `sr${superscript(k)}`,
      permutation: perm,
    });
  }

  return symmetries;
}

function superscript(n: number): string {
  const sups: Record<string, string> = {
    '0': '\u2070', '1': '\u00B9', '2': '\u00B2', '3': '\u00B3',
    '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077',
    '8': '\u2078', '9': '\u2079',
  };
  return String(n).split('').map(c => sups[c] || c).join('');
}
