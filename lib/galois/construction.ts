/**
 * Ruler-and-compass construction utilities for Galois Theory demos.
 * Geometric primitives, constructibility checking, and challenge data.
 */

import { isConstructible, eulerTotient, primeFactors, isPowerOf2 } from './fields';

/** Known Fermat primes: 2^{2^k} + 1 that are prime, for k = 0..4 */
const FERMAT_PRIMES = [3, 5, 17, 257, 65537] as const;

// ---------------------------------------------------------------------------
// Point / Line / Circle geometric primitives
// ---------------------------------------------------------------------------

export interface Point {
  x: number;
  y: number;
}

export interface Line {
  /** A point on the line */
  p1: Point;
  /** Another point on the line */
  p2: Point;
}

export interface Circle {
  center: Point;
  radius: number;
}

const EPS = 1e-9;

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function pointsEqual(a: Point, b: Point): boolean {
  return dist(a, b) < EPS;
}

/**
 * Intersection of two lines. Returns null if parallel.
 */
function lineLineIntersection(l1: Line, l2: Line): Point | null {
  const dx1 = l1.p2.x - l1.p1.x;
  const dy1 = l1.p2.y - l1.p1.y;
  const dx2 = l2.p2.x - l2.p1.x;
  const dy2 = l2.p2.y - l2.p1.y;

  const denom = dx1 * dy2 - dy1 * dx2;
  if (Math.abs(denom) < EPS) return null;

  const t = ((l2.p1.x - l1.p1.x) * dy2 - (l2.p1.y - l1.p1.y) * dx2) / denom;

  return {
    x: l1.p1.x + t * dx1,
    y: l1.p1.y + t * dy1,
  };
}

/**
 * Intersection of a line and a circle. Returns 0, 1, or 2 points.
 */
function lineCircleIntersection(line: Line, circle: Circle): Point[] {
  const dx = line.p2.x - line.p1.x;
  const dy = line.p2.y - line.p1.y;
  const fx = line.p1.x - circle.center.x;
  const fy = line.p1.y - circle.center.y;

  const a = dx * dx + dy * dy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - circle.radius * circle.radius;

  let discriminant = b * b - 4 * a * c;
  if (discriminant < -EPS) return [];

  discriminant = Math.max(0, discriminant);
  const results: Point[] = [];

  if (discriminant < EPS) {
    const t = -b / (2 * a);
    results.push({ x: line.p1.x + t * dx, y: line.p1.y + t * dy });
  } else {
    const sqrtD = Math.sqrt(discriminant);
    const t1 = (-b - sqrtD) / (2 * a);
    const t2 = (-b + sqrtD) / (2 * a);
    results.push({ x: line.p1.x + t1 * dx, y: line.p1.y + t1 * dy });
    results.push({ x: line.p1.x + t2 * dx, y: line.p1.y + t2 * dy });
  }

  return results;
}

/**
 * Intersection of two circles. Returns 0, 1, or 2 points.
 */
function circleCircleIntersection(c1: Circle, c2: Circle): Point[] {
  const d = dist(c1.center, c2.center);
  if (d < EPS) return []; // concentric
  if (d > c1.radius + c2.radius + EPS) return []; // too far apart
  if (d < Math.abs(c1.radius - c2.radius) - EPS) return []; // one inside the other

  const a =
    (c1.radius * c1.radius - c2.radius * c2.radius + d * d) / (2 * d);
  const h2 = c1.radius * c1.radius - a * a;
  if (h2 < -EPS) return [];
  const h = Math.sqrt(Math.max(0, h2));

  const mx = c1.center.x + (a * (c2.center.x - c1.center.x)) / d;
  const my = c1.center.y + (a * (c2.center.y - c1.center.y)) / d;

  if (h < EPS) {
    return [{ x: mx, y: my }];
  }

  const rx = (-(c2.center.y - c1.center.y) * h) / d;
  const ry = ((c2.center.x - c1.center.x) * h) / d;

  return [
    { x: mx + rx, y: my + ry },
    { x: mx - rx, y: my - ry },
  ];
}

/**
 * Find all new intersection points between the given lines and circles,
 * filtering out points that already exist in `existingPoints`.
 */
export function findAllIntersections(
  lines: Line[],
  circles: Circle[],
  existingPoints: Point[]
): Point[] {
  const results: Point[] = [];

  function addIfNew(p: Point) {
    for (const ep of existingPoints) {
      if (pointsEqual(p, ep)) return;
    }
    for (const rp of results) {
      if (pointsEqual(p, rp)) return;
    }
    results.push(p);
  }

  // Line-line
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const p = lineLineIntersection(lines[i], lines[j]);
      if (p) addIfNew(p);
    }
  }

  // Line-circle
  for (const line of lines) {
    for (const circle of circles) {
      for (const p of lineCircleIntersection(line, circle)) {
        addIfNew(p);
      }
    }
  }

  // Circle-circle
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      for (const p of circleCircleIntersection(circles[i], circles[j])) {
        addIfNew(p);
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Construction challenge data
// ---------------------------------------------------------------------------

export interface ConstructionChallenge {
  id: string;
  name: string;
  description: string;
  constructible: boolean;
  /** Target points to construct (approximate coordinates) */
  targetPoints: Point[];
  /** Field extension reached when solved */
  fieldExtension: string;
  /** Hint steps */
  hints: string[];
}

export const CONSTRUCTION_CHALLENGES: ConstructionChallenge[] = [
  {
    id: 'sqrt2',
    name: 'Construct √2',
    description:
      'Starting from (0,0) and (1,0), construct a point at distance √2 from the origin.',
    constructible: true,
    targetPoints: [{ x: Math.SQRT2, y: 0 }],
    fieldExtension: 'Q(√2)',
    hints: [
      'Draw a circle of radius 1 centered at (0,0).',
      'Construct a perpendicular line at (1,0).',
      'Use the Pythagorean theorem: the hypotenuse of a 1-1 right triangle is √2.',
    ],
  },
  {
    id: 'pentagon',
    name: 'Regular Pentagon',
    description:
      'Construct the vertices of a regular pentagon inscribed in the unit circle.',
    constructible: true,
    targetPoints: [0, 1, 2, 3, 4].map((k) => ({
      x: Math.cos((2 * Math.PI * k) / 5),
      y: Math.sin((2 * Math.PI * k) / 5),
    })),
    fieldExtension: 'Q(ζ₅) = Q(√5, i*...)',
    hints: [
      'The golden ratio φ = (1 + √5) / 2 appears in the construction.',
      'Locate the midpoint of the radius, then use it to find phi.',
      'cos(2π/5) = (√5 - 1) / 4, which lives in Q(√5).',
    ],
  },
  {
    id: 'trisection',
    name: 'Angle Trisection (60 deg)',
    description:
      'Attempt to trisect a 60-degree angle. This is impossible in general!',
    constructible: false,
    targetPoints: [{ x: Math.cos(Math.PI / 9), y: Math.sin(Math.PI / 9) }],
    fieldExtension: 'Requires degree-3 extension (not a power of 2)',
    hints: [
      'cos(20 deg) satisfies the cubic 8x³ - 6x - 1 = 0.',
      'This polynomial is irreducible over Q, so [Q(cos(20 deg)):Q] = 3.',
      'Since 3 is not a power of 2, this construction is impossible.',
    ],
  },
];

// ---------------------------------------------------------------------------
// Constructibility analysis for regular n-gons
// ---------------------------------------------------------------------------

export interface PolygonAnalysis {
  n: number;
  constructible: boolean;
  totient: number;
  totientFactors: Map<number, number>;
  totientIsPowerOf2: boolean;
  fermatPrimesUsed: number[];
  powerOf2Part: number;
}

/**
 * Full constructibility analysis for a regular n-gon.
 */
export function analyzePolygon(n: number): PolygonAnalysis {
  const totient = eulerTotient(n);
  const totientFactors = primeFactors(totient);
  const totientIsPow2 = isPowerOf2(totient);

  // Extract which Fermat primes divide the odd part of n
  let odd = n;
  let pow2 = 0;
  while (odd % 2 === 0) {
    odd /= 2;
    pow2++;
  }
  const fermatUsed: number[] = [];
  let remaining = odd;
  for (const fp of FERMAT_PRIMES) {
    if (remaining % fp === 0) {
      fermatUsed.push(fp);
      remaining /= fp;
    }
  }

  return {
    n,
    constructible: isConstructible(n),
    totient,
    totientFactors,
    totientIsPowerOf2: totientIsPow2,
    fermatPrimesUsed: fermatUsed,
    powerOf2Part: Math.pow(2, pow2),
  };
}

/**
 * Format the factorization of phi(n) as a readable string.
 */
export function totientFactorizationString(n: number): string {
  const phi = eulerTotient(n);
  const factors = primeFactors(phi);
  if (factors.size === 0) return '1';
  const parts: string[] = [];
  for (const [p, e] of factors) {
    parts.push(e === 1 ? String(p) : `${p}^{${e}}`);
  }
  return `${phi} = ${parts.join(' * ')}`;
}
