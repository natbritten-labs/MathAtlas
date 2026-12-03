/**
 * Elliptic Curve Arithmetic
 *
 * Weierstrass form: y² = x³ + ax + b
 * Discriminant: Δ = -16(4a³ + 27b²)
 * j-invariant: j = -1728(4a)³/Δ
 */

export interface EllipticCurve {
  a: number;
  b: number;
}

export interface ECPoint {
  x: number;
  y: number;
  isInfinity?: boolean;
}

const INFINITY: ECPoint = { x: 0, y: 0, isInfinity: true };

/**
 * Compute the discriminant Δ = -16(4a³ + 27b²)
 */
export function discriminant(curve: EllipticCurve): number {
  return -16 * (4 * curve.a * curve.a * curve.a + 27 * curve.b * curve.b);
}

/**
 * Check if a curve is non-singular (Δ ≠ 0)
 */
export function isSmooth(curve: EllipticCurve): boolean {
  return Math.abs(discriminant(curve)) > 1e-10;
}

/**
 * j-invariant: j = -1728 * (4a)³ / Δ
 */
export function jInvariant(curve: EllipticCurve): number {
  const delta = discriminant(curve);
  if (Math.abs(delta) < 1e-10) return Infinity;
  return -1728 * Math.pow(4 * curve.a, 3) / delta;
}

/**
 * Evaluate y² = x³ + ax + b at a given x.
 * Returns the y² value (positive means two real points, negative means none).
 */
export function rhsAtX(curve: EllipticCurve, x: number): number {
  return x * x * x + curve.a * x + curve.b;
}

/**
 * Compute the slope of the line through P and Q.
 * For doubling (P === Q), uses the tangent line.
 */
function slope(curve: EllipticCurve, p: ECPoint, q: ECPoint): number {
  if (Math.abs(p.x - q.x) < 1e-10 && Math.abs(p.y - q.y) < 1e-10) {
    // Tangent line (doubling)
    if (Math.abs(p.y) < 1e-10) return Infinity;
    return (3 * p.x * p.x + curve.a) / (2 * p.y);
  }
  if (Math.abs(p.x - q.x) < 1e-10) return Infinity; // vertical line
  return (q.y - p.y) / (q.x - p.x);
}

/**
 * Add two points on the curve using the chord-tangent construction.
 * Returns P + Q.
 */
export function addPoints(curve: EllipticCurve, p: ECPoint, q: ECPoint): ECPoint {
  if (p.isInfinity) return q;
  if (q.isInfinity) return p;

  // P + (-P) = O
  if (Math.abs(p.x - q.x) < 1e-10 && Math.abs(p.y + q.y) < 1e-10) {
    return INFINITY;
  }

  const m = slope(curve, p, q);
  if (!isFinite(m)) return INFINITY;

  const x3 = m * m - p.x - q.x;
  const y3 = m * (p.x - x3) - p.y;

  return { x: x3, y: y3 };
}

/**
 * Negate a point: -(x, y) = (x, -y)
 */
export function negatePoint(p: ECPoint): ECPoint {
  if (p.isInfinity) return INFINITY;
  return { x: p.x, y: -p.y };
}

/**
 * Sample points on the curve for rendering.
 * Returns an array of {x, y} points tracing the curve.
 */
export function sampleCurve(
  curve: EllipticCurve,
  xMin: number = -4,
  xMax: number = 4,
  numPoints: number = 500
): { upper: ECPoint[]; lower: ECPoint[] } {
  const upper: ECPoint[] = [];
  const lower: ECPoint[] = [];

  for (let i = 0; i < numPoints; i++) {
    const x = xMin + (i / (numPoints - 1)) * (xMax - xMin);
    const rhs = rhsAtX(curve, x);
    if (rhs >= 0) {
      const y = Math.sqrt(rhs);
      upper.push({ x, y });
      lower.push({ x, y: -y });
    }
  }

  return { upper, lower };
}

/**
 * Enumerate points on E(𝔽_p) — the elliptic curve over a finite field.
 */
export function enumerateFiniteField(a: number, b: number, p: number): ECPoint[] {
  const points: ECPoint[] = [];

  // Compute quadratic residues mod p
  const residues = new Set<number>();
  for (let i = 0; i < p; i++) {
    residues.add((i * i) % p);
  }

  for (let x = 0; x < p; x++) {
    const rhs = (((x * x * x + a * x + b) % p) + p) % p;
    if (residues.has(rhs)) {
      // Find the y values
      for (let y = 0; y < p; y++) {
        if ((y * y) % p === rhs) {
          points.push({ x, y });
        }
      }
    }
  }

  return points;
}

/**
 * Some famous elliptic curves.
 */
export const PRESET_CURVES: { name: string; a: number; b: number; description: string }[] = [
  { name: 'y² = x³ - x', a: -1, b: 0, description: 'Two components — an oval and an infinite branch' },
  { name: 'y² = x³ - x + 1', a: -1, b: 1, description: 'Single connected component' },
  { name: 'y² = x³ + 1', a: 0, b: 1, description: 'j = 0 — extra automorphisms (Z/6Z)' },
  { name: 'y² = x³ - 1', a: 0, b: -1, description: 'j = 0 — quadratic twist of y² = x³ + 1' },
  { name: 'y² = x³ - 4x', a: -4, b: 0, description: 'j = 1728 — extra automorphisms (Z/4Z)' },
  { name: 'y² = x³ - x + 0.3', a: -1, b: 0.3, description: 'Generic curve with two components (4a³ + 27b² < 0)' },
];
