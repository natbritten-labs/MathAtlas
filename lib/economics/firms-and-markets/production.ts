/**
 * Short-run production: a workshop with a fixed number of ovens hires
 * workers. Output follows the cubic
 *
 *   TP(L) = aL + bL² − cL³,
 *
 * so the first few workers make each other more productive (they can
 * specialise), and later ones crowd the fixed ovens: marginal product rises,
 * peaks, and falls — diminishing marginal returns. Workers are hired whole,
 * so the marginal product of the L-th worker is the discrete difference
 * TP(L) − TP(L − 1); the continuous derivative is used for smooth curves.
 */

export interface ProductionFunction {
  a: number;
  b: number;
  c: number;
}

/** The bakery used throughout the lesson: loaves per day from L bakers sharing two ovens. */
export const BAKERY: ProductionFunction = { a: 0, b: 6, c: 0.5 };

/** The number of ovens BAKERY is calibrated for. */
const BAKERY_OVENS = 2;

export function totalProduct(f: ProductionFunction, L: number): number {
  return f.a * L + f.b * L * L - f.c * L * L * L;
}

/** Extra output from the L-th worker (L ≥ 1): TP(L) − TP(L − 1). */
export function marginalProduct(f: ProductionFunction, L: number): number {
  return totalProduct(f, L) - totalProduct(f, L - 1);
}

/** The slope of the total product curve, dTP/dL = a + 2bL − 3cL². */
export function marginalProductRate(f: ProductionFunction, L: number): number {
  return f.a + 2 * f.b * L - 3 * f.c * L * L;
}

/** Output per worker, TP(L)/L; at L = 0 its limit a. */
export function averageProduct(f: ProductionFunction, L: number): number {
  return L === 0 ? f.a : totalProduct(f, L) / L;
}

/** Where the continuous marginal product peaks: diminishing returns begin at L = b/(3c). */
export function diminishingReturnsStart(f: ProductionFunction): number {
  return f.b / (3 * f.c);
}

/** Where average product peaks, L = b/(2c); marginal product crosses it there. */
export function peakAverageProduct(f: ProductionFunction): number {
  return f.b / (2 * f.c);
}

/** Where total product peaks (marginal product hits zero): L = (b + √(b² + 3ac)) / (3c). */
export function peakTotalProduct(f: ProductionFunction): number {
  return (f.b + Math.sqrt(f.b * f.b + 3 * f.a * f.c)) / (3 * f.c);
}

/**
 * The same workshop with K ovens instead of BAKERY_OVENS. Scaling labour and
 * ovens together scales output in proportion (constant returns to scale):
 * TP(L; K) = (K/K₀)·TP(L·K₀/K). In the short run K is fixed; in the long run
 * the firm can choose it.
 */
export function withOvens(f: ProductionFunction, ovens: number, baseOvens = BAKERY_OVENS): ProductionFunction {
  const s = ovens / baseOvens;
  // (s)·[a(L/s) + b(L/s)² − c(L/s)³] = aL + (b/s)L² − (c/s²)L³
  return { a: f.a, b: f.b / s, c: f.c / (s * s) };
}

/**
 * The classic three stages of production: average product still rising
 * (stage 1), average product falling while marginal product is positive
 * (stage 2, where a sensible firm operates), and marginal product negative
 * (stage 3, too many bakers in the kitchen).
 */
export type ProductionStage = 1 | 2 | 3;

export function productionStage(f: ProductionFunction, L: number): ProductionStage {
  if (L < peakAverageProduct(f)) return 1;
  if (L <= peakTotalProduct(f)) return 2;
  return 3;
}
