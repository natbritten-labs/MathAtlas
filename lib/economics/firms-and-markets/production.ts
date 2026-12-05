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
 * The bakery with K whole ovens instead of BAKERY_OVENS. Each oven with its
 * share of bakers is a copy of the base kitchen scaled down, so one oven
 * worked by x bakers makes g(x) = TP(K₀x)/K₀ (for BAKERY, g(x) = 12x² − 2x³),
 * and k busy ovens shared by L bakers make k·g(L/k): constant returns to
 * scale. The bakery may also leave ovens idle and send bakers home (free
 * disposal), so
 *
 *   TP(L, K) = max over k = 1..K and L′ ≤ L of k·g(L′/k).
 *
 * That never falls as L or K grows. With few bakers it pays to leave ovens
 * idle: k·g(L/k) rises with k only while each busy oven has at least three
 * bakers (where g's average product peaks), so once L ≥ 3K every oven is in
 * use, TP = K·g(L/K), and doubling bakers and ovens exactly doubles output.
 */
export function totalProductWithOvens(f: ProductionFunction, L: number, ovens: number, baseOvens = BAKERY_OVENS): number {
  return bestOvens(f, L, ovens, baseOvens).output;
}

/** The fewest ovens that achieve totalProductWithOvens; the rest sit idle. */
export function ovensInUse(f: ProductionFunction, L: number, ovens: number, baseOvens = BAKERY_OVENS): number {
  return bestOvens(f, L, ovens, baseOvens).k;
}

/**
 * The slope of totalProductWithOvens in L (from the right): the marginal
 * product of the busy kitchen, MP(K₀L/k) for the k ovens in use.
 */
export function marginalProductWithOvens(f: ProductionFunction, L: number, ovens: number, baseOvens = BAKERY_OVENS): number {
  const best = bestOvens(f, L, ovens, baseOvens).output;
  let slope = 0;
  for (let k = 1; k <= ovens; k++) {
    if (ovenOutput(f, L, k, baseOvens) >= best - 1e-9) slope = Math.max(slope, marginalProductCapped(f, (baseOvens * L) / k));
  }
  return slope;
}

function ovenOutput(f: ProductionFunction, L: number, k: number, baseOvens: number): number {
  return (k / baseOvens) * totalProductCapped(f, (baseOvens * L) / k);
}

function bestOvens(f: ProductionFunction, L: number, ovens: number, baseOvens: number): { k: number; output: number } {
  let k = 1;
  let output = ovenOutput(f, L, 1, baseOvens);
  for (let j = 2; j <= ovens; j++) {
    const out = ovenOutput(f, L, j, baseOvens);
    if (out > output + 1e-9) {
      k = j;
      output = out;
    }
  }
  return { k, output };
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
