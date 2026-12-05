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
 * Total product when bakers beyond the peak are sent home instead of getting
 * in the way (free disposal of labour): TP(min(L, L*)), never falling.
 */
function totalProductCapped(f: ProductionFunction, L: number): number {
  return totalProduct(f, Math.min(L, peakTotalProduct(f)));
}

/** The slope of totalProductCapped: dTP/dL up to the peak, then 0. */
function marginalProductCapped(f: ProductionFunction, L: number): number {
  return L >= peakTotalProduct(f) ? 0 : marginalProductRate(f, L);
}

/**
 * The bakery with K ovens instead of BAKERY_OVENS. Each oven with its share of
 * bakers is a copy of the base kitchen scaled down, so one oven worked by x
 * bakers makes g(x) = TP(K₀x)/K₀ (for BAKERY, g(x) = 12x² − 2x³), and k ovens
 * shared by L bakers make k·g(L/k): constant returns to scale. The bakery need
 * not run every oven all day, and can send home bakers who would only get in
 * the way (free disposal), so
 *
 *   TP(L, K) = max over oven time k ≤ K and L′ ≤ L of k·g(L′/k).
 *
 * Output per baker is highest at x* bakers per oven, where g's average product
 * peaks (x* = 3 for BAKERY). So while L ≤ x*·K the bakery uses only L/x* ovens'
 * worth of time and every baker makes the peak average product; beyond that
 * every oven is busy, TP = K·g(L/K), and it levels off at g's peak. The result
 * never falls as L or K grows, its slope is continuous, and doubling bakers and
 * ovens doubles output everywhere.
 */
export function totalProductWithOvens(f: ProductionFunction, L: number, ovens: number, baseOvens = BAKERY_OVENS): number {
  const busy = busyRatio(f, baseOvens);
  if (L <= busy * ovens) return L * averageProduct(f, peakAverageProduct(f));
  return (ovens / baseOvens) * totalProductCapped(f, (baseOvens * L) / ovens);
}

/** Ovens' worth of time in use (fractional): L/x* until every oven is busy. */
export function ovensInUse(f: ProductionFunction, L: number, ovens: number, baseOvens = BAKERY_OVENS): number {
  return Math.min(ovens, L / busyRatio(f, baseOvens));
}

/** The slope of totalProductWithOvens in L: the peak average product, then the busy kitchen's marginal product. */
export function marginalProductWithOvens(f: ProductionFunction, L: number, ovens: number, baseOvens = BAKERY_OVENS): number {
  if (L < busyRatio(f, baseOvens) * ovens) return averageProduct(f, peakAverageProduct(f));
  return marginalProductCapped(f, (baseOvens * L) / ovens);
}

/** Bakers per oven where output per baker peaks. */
function busyRatio(f: ProductionFunction, baseOvens: number): number {
  return peakAverageProduct(f) / baseOvens;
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
