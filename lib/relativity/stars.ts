/** Matter and curvature: a uniform star, and what a cloud of dust does (G = c = 1). */

/** Schwarzschild's star of uniform density. `compact` is 2M/R, below 8/9; r is a fraction of the star's radius. */
export function uniformStar(compact: number, r: number) {
  const s = Math.sqrt(1 - compact);
  if (r >= 1) return { rate: Math.sqrt(1 - compact / r), pressure: 0 };
  const q = Math.sqrt(1 - compact * r * r);
  const rate = 1.5 * s - 0.5 * q;
  return { rate, pressure: (q - s) / (3 * s - q) };
}
/** Hans Buchdahl's limit of 1959: no star can have 2M/R as large as this. */
export const BUCHDAHL = 8 / 9;
/** Height of the surface that has the star's own geometry when drawn in flat space, at radius r (units of R). */
export function funnelHeight(compact: number, r: number): number {
  if (compact <= 0) return 0;
  if (r <= 1) return (1 - Math.sqrt(1 - compact * r * r)) / Math.sqrt(compact);
  const edge = (1 - Math.sqrt(1 - compact)) / Math.sqrt(compact);
  return edge + 2 * (Math.sqrt(compact * (r - compact)) - Math.sqrt(compact * (1 - compact)));
}
/** Radius measured by a tape from the centre, minus circumference/2π, as a share of R. Small stars: compact/12·… see tests. */
export function excessRadius(compact: number): number {
  if (compact <= 0) return 0;
  const k = Math.sqrt(compact);
  return Math.asin(k) / k - 1;
}

/** What fills the space where a small ball of dust is let go. */
export interface Filling {
  density: number;
  /** Pressure over density. */
  w: number;
  /** Tide from a distant mass along x: stretching rate 2T along it and squeezing T across it. */
  tide: number;
}
export interface Ball {
  axes: [number, number, number];
  rates: [number, number, number];
}
export const restBall = (): Ball => ({ axes: [1, 1, 1], rates: [0, 0, 0] });
/** Relative acceleration of each axis: the tide, plus the pull of what is inside, (4π/3)(ρ + 3p). */
export function ballPull({ density, w, tide }: Filling): [number, number, number] {
  const inside = (-4 * Math.PI * density * (1 + 3 * w)) / 3;
  return [inside + 2 * tide, inside - tide, inside - tide];
}
export function stepBall(b: Ball, f: Filling, dt: number): Ball {
  const k = ballPull(f);
  const rates = b.rates.map((v, i) => v + (dt / 2) * k[i] * b.axes[i]);
  const axes = b.axes.map((a, i) => a + dt * rates[i]) as Ball['axes'];
  return { axes, rates: rates.map((v, i) => v + (dt / 2) * k[i] * axes[i]) as Ball['rates'] };
}
export const volume = (b: Ball) => b.axes[0] * b.axes[1] * b.axes[2];
