/**
 * Milnor's surfaces, for the room that opens the module. Space, with one point added, is the unit
 * sphere |z|² + |w|² = 1 of pairs of complex numbers. The knot is where f = zᵖ + w^q vanishes, and for
 * each angle θ the points where f points in the direction θ form a surface with the knot as its edge.
 * The shader works out the same f.
 */
export interface TorusKnot {
  p: number;
  q: number;
  /** Whole numbers with u·q + v·p = 1, which turn the two angles on the torus into one along the knot */
  u: number;
  v: number;
}

export const KNOTS: readonly TorusKnot[] = [
  { p: 3, q: 2, u: -1, v: 1 },
  { p: 5, q: 2, u: -2, v: 1 },
  { p: 4, q: 3, u: -1, v: 1 },
];

type Complex = [number, number];
const power = ([x, y]: Complex, n: number): Complex => {
  const r = Math.hypot(x, y) ** n;
  const a = n * Math.atan2(y, x);
  return [r * Math.cos(a), r * Math.sin(a)];
};

/** f at a point of space */
export function milnor({ p, q }: TorusKnot, [x, y, z]: readonly [number, number, number]): Complex {
  const r2 = x * x + y * y + z * z;
  const a = power([(2 * x) / (1 + r2), (2 * y) / (1 + r2)], p);
  const b = power([(2 * z) / (1 + r2), (r2 - 1) / (1 + r2)], q);
  return [a[0] + b[0], a[1] + b[1]];
}

/** The radius |z| of the torus the knot lies on: |z|ᵖ = |w|^q */
function torusRadius({ p, q }: TorusKnot): number {
  let [low, high] = [0, 1];
  for (let i = 0; i < 60; i++) {
    const m = (low + high) / 2;
    if (m ** p < Math.sqrt(1 - m * m) ** q) low = m; else high = m;
  }
  return low;
}

/** A point of the knot, for s from 0 to 2π */
export function onKnot(knot: TorusKnot, s: number): [number, number, number] {
  const a = torusRadius(knot);
  const b = Math.sqrt(1 - a * a);
  const alpha = knot.q * s + Math.PI / knot.p;
  const beta = knot.p * s;
  const down = 1 - b * Math.sin(beta);
  return [(a * Math.cos(alpha)) / down, (a * Math.sin(alpha)) / down, (b * Math.cos(beta)) / down];
}
