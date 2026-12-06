/**
 * Revenue equivalence, and the two classic ways it fails.
 *
 * Vickrey (1961), then Myerson (1981) and Riley & Samuelson (1981): with
 * risk-neutral bidders whose private values are independent draws from one
 * distribution, every auction that gives the item to the highest value and
 * leaves a zero-value bidder with nothing earns the same expected revenue.
 *
 *  - Risk aversion. With utility u(x) = x^ρ (0 < ρ ≤ 1) and uniform values,
 *    the first-price equilibrium bid rises to (n−1)/(n−1+ρ) · v, while
 *    second-price bidding stays truthful. First-price now earns more.
 *  - Asymmetry. Two bidders, a strong one with values uniform on [0, ω] and
 *    a weak one uniform on [0, 1]. The first-price equilibrium has inverse
 *    bid functions (Griesmer, Levitan & Shubik 1967; Krishna, Auction
 *    Theory, §4.3) φ_strong(b) = 2b/(1 − k b²), φ_weak(b) = 2b/(1 + k b²)
 *    with k = 1 − 1/ω². The weak bidder bids more aggressively, so the item
 *    sometimes goes to the lower value, and the revenues differ.
 */
import { FORMATS, drawValues, firstPriceBid, firstPriceOutcome, runFormat, secondPriceOutcome, type AuctionFormat } from './auctions';
import { integrate, type Rand } from './random';

export type Scenario = 'standard' | 'risk-averse' | 'asymmetric';

export interface ScenarioParams {
  scenario: Scenario;
  /** number of bidders (the asymmetric scenario always has two) */
  n: number;
  /** risk-aversion exponent ρ in (0, 1]; 1 is risk neutral */
  rho: number;
  /** upper end of the strong bidder's values, ω ≥ 1 */
  omega: number;
}

/** First-price equilibrium bid with CRRA utility x^ρ and uniform values. */
export function riskAverseBid(v: number, n: number, rho: number): number {
  if (n <= 1) return 0;
  return (v * (n - 1)) / (n - 1 + rho);
}

/** k = 1/ω_weak² − 1/ω_strong² with ω_weak = 1. */
function asymK(omega: number): number {
  return 1 - 1 / (omega * omega);
}

/** The strong bidder's first-price bid for value v ∈ [0, ω]. */
export function strongBid(v: number, omega: number): number {
  const k = asymK(omega);
  if (v <= 0) return 0;
  if (k < 1e-12) return v / 2;
  return (Math.sqrt(1 + k * v * v) - 1) / (k * v);
}

/** The weak bidder's first-price bid for value v ∈ [0, 1]. */
export function weakBid(v: number, omega: number): number {
  const k = asymK(omega);
  if (v <= 0) return 0;
  if (k < 1e-12) return v / 2;
  return (1 - Math.sqrt(Math.max(0, 1 - k * v * v))) / (k * v);
}

/** Inverse bid functions φ(b): the value that bids b. */
export function strongInverse(b: number, omega: number): number {
  return (2 * b) / (1 - asymK(omega) * b * b);
}

export function weakInverse(b: number, omega: number): number {
  return (2 * b) / (1 + asymK(omega) * b * b);
}

/** Both bidders' highest bid, ω/(1+ω). */
export function asymmetricTopBid(omega: number): number {
  return omega / (1 + omega);
}

interface Draw {
  first: number;
  second: number;
  /** did the first-price auction give the item to the highest value? */
  efficient: boolean;
}

/** One set of values, and the revenue of a first-price and a second-price auction on them. */
function drawRevenues(rand: Rand, p: ScenarioParams): Draw {
  if (p.scenario === 'asymmetric') {
    const vs = rand() * p.omega;
    const vw = rand();
    const fp = firstPriceOutcome([strongBid(vs, p.omega), weakBid(vw, p.omega)]);
    const sp = secondPriceOutcome([vs, vw]);
    return { first: fp.price, second: sp.price, efficient: fp.winner === (vs >= vw ? 0 : 1) };
  }
  const values = Array.from({ length: p.n }, () => rand());
  const bid = (v: number) => (p.scenario === 'risk-averse' ? riskAverseBid(v, p.n, p.rho) : firstPriceBid(v, p.n));
  const fp = firstPriceOutcome(values.map(bid));
  const sp = secondPriceOutcome(values);
  return { first: fp.price, second: sp.price, efficient: true };
}

export interface RevenueTally {
  first: number[];
  second: number[];
  inefficient: number;
}

/** Run `trials` auctions and keep every revenue, for histograms and running means. */
export function simulateRevenues(rand: Rand, p: ScenarioParams, trials: number, into?: RevenueTally): RevenueTally {
  const tally = into ?? { first: [], second: [], inefficient: 0 };
  for (let t = 0; t < trials; t++) {
    const d = drawRevenues(rand, p);
    tally.first.push(d.first);
    tally.second.push(d.second);
    if (!d.efficient) tally.inefficient++;
  }
  return tally;
}

/** Exact expected revenues of the first-price and second-price auctions in a scenario. */
export function expectedRevenues(p: ScenarioParams): { first: number; second: number } {
  if (p.scenario === 'asymmetric') {
    const w = p.omega;
    // second price: E[min(V_s, V_w)] = 1/2 − 1/(6ω)
    const second = 0.5 - 1 / (6 * w);
    // first price: E[max bid] = ∫ P(max bid > b) db over [0, b̄]
    const top = asymmetricTopBid(w);
    const first = integrate((b) => 1 - Math.min(1, strongInverse(b, w) / w) * Math.min(1, weakInverse(b, w)), 0, top, 2000);
    return { first, second };
  }
  const n = p.n;
  const second = n <= 1 ? 0 : (n - 1) / (n + 1);
  // first price: E[β(highest value)] with E[highest] = n/(n+1)
  const scale = p.scenario === 'risk-averse' ? (n - 1) / (n - 1 + p.rho) : (n - 1) / n;
  return { first: (scale * n) / (n + 1), second };
}

/** Probability that the first-price auction misallocates in the asymmetric case (the weak bidder wins with a lower value). */
export function asymmetricMisallocation(omega: number, grid = 400): number {
  // P(weak bid > strong bid and v_weak < v_strong); integrate over v_w uniform on [0,1]
  return integrate(
    (vw) => {
      const b = weakBid(vw, omega);
      // strong bidder loses iff his bid < b, i.e. his value < φ_s(b); misallocation needs his value > v_w
      const vsMax = Math.min(omega, strongInverse(b, omega));
      return Math.max(0, vsMax - vw) / omega;
    },
    0,
    1,
    grid
  );
}

/**
 * Revenue streams for the four formats, each run on its own fresh bidders
 * (n uniform values per auction), so the four running means race
 * independently towards (n−1)/(n+1). Appends to `into` if given.
 */
export function revenueStreams(rand: Rand, n: number, trials: number, into?: Record<AuctionFormat, number[]>): Record<AuctionFormat, number[]> {
  const out = into ?? (Object.fromEntries(FORMATS.map((f) => [f, []])) as unknown as Record<AuctionFormat, number[]>);
  for (let t = 0; t < trials; t++) {
    for (const f of FORMATS) out[f].push(runFormat(f, drawValues(rand, n)).price);
  }
  return out;
}

/** Counts of xs in `bins` equal bins over [lo, hi]; values outside are clamped into the end bins. */
export function histogram(xs: ArrayLike<number>, lo: number, hi: number, bins: number): number[] {
  const out = new Array(Math.max(1, bins)).fill(0);
  const w = (hi - lo) / out.length;
  for (let i = 0; i < xs.length; i++) {
    const k = Math.min(out.length - 1, Math.max(0, Math.floor((xs[i] - lo) / w)));
    out[k]++;
  }
  return out;
}
