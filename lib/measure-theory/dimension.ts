/** Covers priced by (diameter)^s, and the dimension at which the price jumps from infinity to zero. */

export interface Shape {
  id: 'cantor' | 'koch' | 'triangle' | 'square' | 'segment';
  name: string;
  /** Copies in each round, and the factor by which each is smaller. */
  copies: number;
  ratio: number;
  /** Diameter of the whole. */
  size: number;
}
export const SHAPES: readonly Shape[] = [
  { id: 'cantor', name: 'Cantor set', copies: 2, ratio: 1 / 3, size: 1 },
  { id: 'segment', name: 'Line segment', copies: 2, ratio: 1 / 2, size: 1 },
  { id: 'koch', name: 'Koch curve', copies: 4, ratio: 1 / 3, size: 1 },
  { id: 'triangle', name: 'Sierpiński triangle', copies: 3, ratio: 1 / 2, size: 1 },
  { id: 'square', name: 'Square', copies: 4, ratio: 1 / 2, size: Math.SQRT2 },
];
export const dimensionOf = ({ copies, ratio }: Pick<Shape, 'copies' | 'ratio'>) => Math.log(copies) / -Math.log(ratio);
/** Natural logarithm of the price of covering by the pieces of round k. */
export const logPrice = (o: Shape, k: number, s: number) => k * Math.log(o.copies) + s * (Math.log(o.size) + k * Math.log(o.ratio));

/** A black and white picture of side 2^levels, as nested squares: count[k][i] ink cells in square i of level k. */
export interface Quad {
  levels: number;
  ink: Uint32Array[];
}
export function quad(mask: ArrayLike<number>, levels: number): Quad {
  const ink: Uint32Array[] = [];
  let side = 2 ** levels;
  let at = Uint32Array.from({ length: side * side }, (_, i) => (mask[i] ? 1 : 0));
  ink[levels] = at;
  for (let k = levels - 1; k >= 0; k--) {
    side /= 2;
    const up = new Uint32Array(side * side);
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      const [i, w] = [2 * y * 2 * side + 2 * x, 2 * side];
      up[y * side + x] = at[i] + at[i + 1] + at[i + w] + at[i + w + 1];
    }
    ink[k] = up;
    at = up;
  }
  return { levels, ink };
}
/**
 * The cheapest cover of the ink by dyadic squares no larger than those of level `from`, a square of side
 * h costing h^s. Decided square by square from the bottom: keep it whole, or pay for its four quarters.
 */
export function cheapestCover({ levels, ink }: Quad, s: number, from = 0): { cost: number; boxes: [number, number, number][] } {
  const cost: Float64Array[] = [];
  cost[levels] = Float64Array.from(ink[levels], (v) => (v ? 2 ** (-levels * s) : 0));
  for (let k = levels - 1; k >= 0; k--) {
    const side = 2 ** k;
    const own = 2 ** (-k * s);
    cost[k] = Float64Array.from(ink[k], (v, i) => {
      if (!v) return 0;
      const [x, y] = [i % side, Math.floor(i / side)];
      const j = 2 * y * 2 * side + 2 * x;
      const below = cost[k + 1];
      const split = below[j] + below[j + 1] + below[j + 2 * side] + below[j + 2 * side + 1];
      return k >= from ? Math.min(own, split) : split;
    });
  }
  const boxes: [number, number, number][] = [];
  const walk = (k: number, x: number, y: number) => {
    const i = y * 2 ** k + x;
    if (!ink[k][i]) return;
    if (k === levels || (k >= from && cost[k][i] >= 2 ** (-k * s) * (1 - 1e-12))) {
      boxes.push([x / 2 ** k, y / 2 ** k, 2 ** -k]);
      return;
    }
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) walk(k + 1, 2 * x + dx, 2 * y + dy);
  };
  walk(0, 0, 0);
  return { cost: cost[0][0], boxes };
}

/** The s with p^s + q^s = 1, for two copies of ratios p and q with p + q ≤ 1. */
export function twoCopyDimension(p: number, q: number): number {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (p ** m + q ** m > 1) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
/** Mass of [a, b] when a Cantor set with copies of ratios p (at 0) and q (at 1) carries mass shared p^s : q^s. */
export function cantorMass(p: number, q: number, a: number, b: number): number {
  const u = p ** twoCopyDimension(p, q);
  const below = (x: number): number => {
    let [sum, m, y] = [0, 1, x];
    for (let k = 0; k < 80; k++) {
      if (y <= 0) return sum;
      if (y >= 1) return sum + m;
      if (y <= p) {
        m *= u;
        y /= p;
      } else {
        sum += m * u;
        if (y < 1 - q) return sum;
        m *= 1 - u;
        y = (y - 1 + q) / q;
      }
    }
    return sum;
  };
  return Math.max(0, below(b) - below(a));
}
