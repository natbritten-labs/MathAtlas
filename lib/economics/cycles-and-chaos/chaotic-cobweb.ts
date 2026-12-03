/**
 * A cobweb market with an S-shaped supply curve and adaptive expectations,
 * in the spirit of Hommes (1994). Producers commit to a quantity before the
 * price is known, supplying S(pᵉ) = 1 + tanh(λ(pᵉ − c)) at the price pᵉ they
 * expect: output swings between 0 and 2 around a pivot price c, and the
 * steepness λ measures how strongly it responds.
 * Demand is linear, D(p) = a − b·p, and the market clears at
 * p = (a − S(pᵉ))/b. Producers then revise their expectation part of the way
 * toward the price they saw:
 *
 *   pᵉₜ₊₁ = (1 − w)·pᵉₜ + w·pₜ
 *
 * With a linear supply curve the cobweb either converges or explodes. The
 * bend in the S-curve keeps prices bounded, and as λ rises the market's
 * single steady price gives way to a two-year cycle, then four, eight, and
 * chaos. The numbers are illustrative units, not data.
 */

export interface CobwebParams {
  /** demand intercept */
  a: number;
  /** demand slope */
  b: number;
  /** pivot price where supply is halfway between its floor and its ceiling */
  c: number;
  /** supply steepness λ */
  lambda: number;
  /** weight on the latest price when revising expectations */
  w: number;
}

export const COBWEB_DEFAULTS: Omit<CobwebParams, 'lambda'> = { a: 2.05, b: 0.25, c: 3, w: 0.2 };
export const LAMBDA_RANGE: [number, number] = [0.5, 15];

export function supply(expected: number, p: Pick<CobwebParams, 'lambda' | 'c'>): number {
  return 1 + Math.tanh(p.lambda * (expected - p.c));
}

export function demand(price: number, p: Pick<CobwebParams, 'a' | 'b'>): number {
  return p.a - p.b * price;
}

/** The price that clears the market when producers expected `expected`. */
export function clearingPrice(expected: number, p: CobwebParams): number {
  return (p.a - supply(expected, p)) / p.b;
}

/** The expectations map pᵉ ↦ pᵉ′ that drives the market. */
export function nextExpectation(expected: number, p: CobwebParams): number {
  return (1 - p.w) * expected + p.w * clearingPrice(expected, p);
}

export function mapSlope(expected: number, p: CobwebParams): number {
  const sech = 1 / Math.cosh(p.lambda * (expected - p.c));
  return 1 - p.w - (p.w * p.lambda * sech * sech) / p.b;
}

/** The steady price, where expectations are fulfilled: p = (a − S(p))/b, found by bisection. */
export function steadyPrice(p: CobwebParams): number {
  const g = (x: number) => x - clearingPrice(x, p);
  let lo = (p.a - 2) / p.b;
  let hi = p.a / p.b;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (g(mid) > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export interface MarketYear {
  expected: number;
  price: number;
  quantity: number;
}

export function simulateMarket(p: CobwebParams, years: number, expected0 = 3.3): MarketYear[] {
  const out: MarketYear[] = [];
  let e = expected0;
  for (let t = 0; t < years; t++) {
    const quantity = supply(e, p);
    const price = (p.a - quantity) / p.b;
    out.push({ expected: e, price, quantity });
    e = (1 - p.w) * e + p.w * price;
  }
  return out;
}

/**
 * The long run for one λ: `keep` market prices (or expected prices) after
 * discarding `transient` years.
 */
export function attractor(p: CobwebParams, transient = 600, keep = 200, expected0 = 3.3, variable: 'price' | 'expected' = 'price'): Float64Array {
  let e = expected0;
  for (let t = 0; t < transient; t++) e = nextExpectation(e, p);
  const out = new Float64Array(keep);
  for (let t = 0; t < keep; t++) {
    out[t] = variable === 'price' ? clearingPrice(e, p) : e;
    e = nextExpectation(e, p);
  }
  return out;
}

/**
 * The Lyapunov exponent: the average of ln|f′| along the orbit. Negative
 * means nearby markets converge (a steady price or a cycle); positive means
 * small differences grow exponentially, the signature of chaos.
 */
export function lyapunov(p: CobwebParams, transient = 600, n = 2000, expected0 = 3.3): number {
  let e = expected0;
  for (let t = 0; t < transient; t++) e = nextExpectation(e, p);
  let sum = 0;
  for (let t = 0; t < n; t++) {
    sum += Math.log(Math.max(1e-300, Math.abs(mapSlope(e, p))));
    e = nextExpectation(e, p);
  }
  return sum / n;
}

/**
 * The smallest period (up to `maxPeriod`) of the long-run price path, or 0
 * when none is found: chaos or a very long cycle.
 */
export function detectPeriod(prices: ArrayLike<number>, maxPeriod = 32, tol = 1e-6): number {
  const n = prices.length;
  for (let k = 1; k <= maxPeriod && k < n / 2; k++) {
    let ok = true;
    for (let i = n - 1; i >= n / 2 && ok; i--) if (Math.abs(prices[i] - prices[i - k]) > tol) ok = false;
    if (ok) return k;
  }
  return 0;
}

export interface BifurcationData {
  lambdas: Float64Array;
  /** `keep` long-run expected prices per λ, row by row */
  expected: Float64Array;
  lyapunov: Float64Array;
  keep: number;
  range: [number, number];
}

/**
 * Long-run expected prices and Lyapunov exponents across a range of λ, for
 * the bifurcation diagram. Expected prices show the structure best: market
 * prices are a monotone function of them, but squashed against the floor
 * and ceiling of supply.
 */
export function bifurcation(
  columns: number,
  [lo, hi]: [number, number] = LAMBDA_RANGE,
  base: Omit<CobwebParams, 'lambda'> = COBWEB_DEFAULTS,
  keep = 160
): BifurcationData {
  const lambdas = new Float64Array(columns);
  const values = new Float64Array(columns * keep);
  const lyap = new Float64Array(columns);
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < columns; i++) {
    const lambda = lo + ((hi - lo) * i) / Math.max(1, columns - 1);
    lambdas[i] = lambda;
    const p = { ...base, lambda };
    const row = attractor(p, 500, keep, 3.3, 'expected');
    values.set(row, i * keep);
    for (const v of row) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    lyap[i] = lyapunov(p, 300, 600);
  }
  return { lambdas, expected: values, lyapunov: lyap, keep, range: [min, max] };
}
