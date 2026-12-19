/** Quadratics ax² + bx + c and the flight of a thrown ball. */
export interface Quadratic {
  a: number;
  b: number;
  c: number;
}

/** ax² + bx + c = a(x − h)² + k. Needs a ≠ 0. */
export const completeSquare = ({ a, b, c }: Quadratic) => {
  const h = -b / (2 * a) + 0;
  return { h, k: c - a * h * h };
};

export const fromVertex = (a: number, h: number, k: number): Quadratic => ({ a, b: -2 * a * h, c: a * h * h + k });

export const discriminant = ({ a, b, c }: Quadratic) => b * b - 4 * a * c;

export type QuadraticRoots =
  | { kind: 'two'; roots: [number, number] }
  | { kind: 'one'; roots: [number] }
  /** Complex roots re ± im·i. */
  | { kind: 'none'; roots: []; re: number; im: number }
  /** a = 0: a straight line. */
  | { kind: 'line'; roots: number[] };

/**
 * The quadratic formula, arranged so that −b and the square root are never subtracted when they are
 * nearly equal: that would throw away the accuracy of the smaller root.
 */
export function solveQuadratic(q: Quadratic): QuadraticRoots {
  const { a, b, c } = q;
  if (a === 0) return { kind: 'line', roots: b === 0 ? [] : [-c / b + 0] };
  const d = discriminant(q);
  if (d === 0) return { kind: 'one', roots: [-b / (2 * a) + 0] };
  if (d < 0) return { kind: 'none', roots: [], re: -b / (2 * a) + 0, im: Math.sqrt(-d) / Math.abs(2 * a) };
  const s = Math.sqrt(d);
  const u = b >= 0 ? -(b + s) / 2 : (s - b) / 2;
  const r1 = u / a + 0;
  const r2 = c / u + 0;
  return { kind: 'two', roots: r1 < r2 ? [r1, r2] : [r2, r1] };
}

/**
 * The same equation for numbers typed to three decimals, worked in whole thousandths so that
 * b² − 4ac is exact: 0.3x² + 0.6x + 0.3 = 0 has one solution, not two that differ by rounding.
 */
export function solveTyped({ a, b, c }: Quadratic): { discriminant: number; solution: QuadraticRoots } {
  const whole = { a: Math.round(a * 1000), b: Math.round(b * 1000), c: Math.round(c * 1000) };
  return { discriminant: discriminant(whole) / 1e6, solution: solveQuadratic(whole) };
}

/** Standard gravity on Earth and surface gravity elsewhere, m/s² (NASA Planetary Fact Sheet). */
export const GRAVITY = { Earth: 9.8, Moon: 1.6, Mars: 3.7 } as const;

/** A throw from height `h0` (m) at `speed` (m/s) and `angle` (degrees above level), without air resistance. */
export function throwBall(h0: number, speed: number, angle: number, g: number) {
  const rad = (angle * Math.PI) / 180;
  const vx = speed * Math.cos(rad);
  const vy = speed * Math.sin(rad);
  /** Height as a quadratic in time. */
  const byTime: Quadratic = { a: -g / 2, b: vy, c: h0 };
  const landing = solveQuadratic(byTime);
  const flight = landing.roots.length ? Math.max(0, ...landing.roots) : 0;
  const top = completeSquare(byTime);
  return { vx, vy, byTime, flight, range: vx * flight, topTime: Math.max(0, top.h), topHeight: top.h > 0 ? top.k : h0 };
}
