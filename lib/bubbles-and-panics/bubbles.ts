import { mulberry32 } from '../supply-and-demand/markets';

/**
 * A heterogeneous-agent asset market in the style of Brock and Hommes
 * (1998) and Franke and Westerhoff (2012). Two kinds of trader:
 *
 * - fundamentalists buy when the price is below its fundamental value and
 *   sell when it is above, d_f = φ(p* − p) + noise;
 * - chartists chase the recent trend, d_c = χm + noise, where m is an
 *   exponentially weighted average of recent returns with weight κ on
 *   the latest day.
 *
 * A market maker moves the (log) price in proportion to net demand,
 * p_{t+1} = p_t + μ(n_f d_f + n_c d_c). Traders switch between the two
 * strategies by a logit rule on the strategies’ relative attractiveness,
 * which adds up recent trading profits, herding toward the majority, and
 * a growing pull toward fundamentals the further the price strays:
 *
 *   a = α₀ + W̄ tanh(α_w(W_f − W_c) / W̄) + α_n(n_f − n_c) + α_p(p − p*)²,
 *   n_f = 1 / (1 + e^(−βa)).
 *
 * Profits W are exponentially weighted averages of each strategy’s orders
 * times the log return that followed, so they are measured in the same
 * units however far the price has strayed. Near zero the profit term is
 * α_w(W_f − W_c); the tanh caps its pull at ±W̄, so the misalignment term
 * always wins in the end. Without the cap, strong trend chasing makes
 * chartist profits grow as fast as the mispricing and the price runs away.
 *
 * The predisposition, herding and misalignment weights are Franke and
 * Westerhoff’s estimates; the rest, including the profit term that lets a
 * strategy that has been making money attract followers as in Brock and
 * Hommes, are illustrative numbers chosen so that trend chasing matters. With enough trend chasing, the market produces long bubbles,
 * sudden crashes, clustered volatility and fat-tailed returns.
 */

export interface MarketParams {
  /** fundamentalist reaction to mispricing φ */
  phi: number;
  /** chartist trend chasing χ */
  chi: number;
  /** weight κ of the latest return in the chartists’ trend */
  kappa: number;
  sigmaF: number;
  sigmaC: number;
  /** price impact μ */
  mu: number;
  /** intensity of choice β: how readily traders switch */
  beta: number;
  /** predisposition α₀ (positive favours fundamentalists) */
  a0: number;
  /** herding α_n */
  aN: number;
  /** misalignment α_p */
  aP: number;
  /** weight on recent profits α_w */
  aW: number;
  /** memory of the profit averages η */
  eta: number;
  /** largest pull W̄ that recent profits can exert on the choice */
  wCap: number;
}

export const DEFAULT_MARKET: MarketParams = {
  phi: 0.5,
  chi: 100,
  kappa: 0.05,
  sigmaF: 0.7,
  sigmaC: 2.5,
  mu: 0.01,
  beta: 1,
  a0: -0.161,
  aN: 1.3,
  aP: 12.5,
  aW: 200,
  eta: 0.95,
  wCap: 4,
};

export interface Market {
  m: MarketParams;
  /** log price relative to the fundamental (p* = 0) */
  p: number[];
  /** share of fundamentalists */
  nf: number[];
  /** the chartists’ trend estimate */
  trend: number;
  /** last two periods’ demands, for profits */
  dF: [number, number];
  dC: [number, number];
  wF: number;
  wC: number;
  rng: () => number;
}

export function createMarket(m: MarketParams = DEFAULT_MARKET, seed = 1): Market {
  return { m, p: [0, 0], nf: [0.5, 0.5], trend: 0, dF: [0, 0], dC: [0, 0], wF: 0, wC: 0, rng: mulberry32(seed) };
}

/** A standard normal draw (Box–Muller). */
function gauss(rng: () => number) {
  const u = Math.max(rng(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

/** Advance one trading day. */
export function stepMarket(market: Market) {
  const { m, p, nf, rng } = market;
  const t = p.length - 1;
  const pt = p[t];
  const prev = p[t - 1];
  const n = nf[t];
  // profits on the orders placed two days ago, filled at yesterday’s price,
  // measured as a log return so they don’t balloon with the price level
  const gain = pt - prev;
  market.wF = m.eta * market.wF + (1 - m.eta) * gain * market.dF[0];
  market.wC = m.eta * market.wC + (1 - m.eta) * gain * market.dC[0];
  const dF = m.phi * -pt + m.sigmaF * gauss(rng);
  market.trend = (1 - m.kappa) * market.trend + m.kappa * (pt - prev);
  const dC = m.chi * market.trend + m.sigmaC * gauss(rng);
  market.dF = [market.dF[1], dF];
  market.dC = [market.dC[1], dC];
  p.push(pt + m.mu * (n * dF + (1 - n) * dC));
  const profit = m.wCap * Math.tanh((m.aW * (market.wF - market.wC)) / m.wCap);
  const a = m.a0 + profit + m.aN * (2 * n - 1) + m.aP * pt * pt;
  // clamp the logit’s argument so the exponential can never overflow
  nf.push(1 / (1 + Math.exp(Math.max(-50, Math.min(50, -m.beta * a)))));
}

/** Daily log returns of a price path. */
export function returns(p: readonly number[]): number[] {
  const r: number[] = [];
  for (let i = 1; i < p.length; i++) r.push(p[i] - p[i - 1]);
  return r;
}

/** Mean, standard deviation and kurtosis (3 for a normal distribution). */
export function moments(x: readonly number[]) {
  const n = x.length;
  const mean = x.reduce((a, b) => a + b, 0) / n;
  let m2 = 0;
  let m4 = 0;
  for (const v of x) {
    const d = (v - mean) ** 2;
    m2 += d;
    m4 += d * d;
  }
  m2 /= n;
  m4 /= n;
  return { mean, sd: Math.sqrt(m2), kurtosis: m4 / (m2 * m2) };
}

/** Autocorrelation of a series at lag k. */
export function autocorrelation(x: readonly number[], k: number): number {
  const { mean, sd } = moments(x);
  let s = 0;
  for (let i = k; i < x.length; i++) s += (x[i] - mean) * (x[i - k] - mean);
  return s / ((x.length - k) * sd * sd);
}

/**
 * A stylised version of the Smith, Suchanek and Williams (1988) laboratory
 * market. A share pays a random dividend averaging 24 cents after each of
 * 15 periods and is then worthless, so its fundamental value falls in a
 * staircase from $3.60 to 24 cents. Each period’s price moves toward a mix
 * of what fundamental traders will pay (the value) and what speculators
 * expect: the last price plus the latest rise, plus a capital gain that
 * fades as the end approaches, and speculators lose their nerve near the end. Inexperienced markets start below value out
 * of caution, then speculation carries prices well above it until a crash
 * near the end; with experience the speculative share shrinks and prices
 * hug the staircase. The numbers are illustrative, not fitted to the data.
 */
export const LAB_PERIODS = 15;

export function labValue(period: number): number {
  return 0.24 * (LAB_PERIODS - period + 1);
}

/** Speculative share and initial caution for subjects who have played 0, 1 or 2 markets before. */
const EXPERIENCE = [
  { spec: 0.75, caution: 0.35 },
  { spec: 0.45, caution: 0.2 },
  { spec: 0.12, caution: 0.08 },
] as const;

/** Prices in periods 1…15 for a lab market whose traders have the given experience. */
export function labMarket(experience: 0 | 1 | 2, seed = 1): number[] {
  const rng = mulberry32(seed);
  const { spec, caution } = EXPERIENCE[experience];
  const prices = [labValue(1) * (1 - caution)];
  for (let t = 2; t <= LAB_PERIODS; t++) {
    const last = prices[prices.length - 1];
    const rise = prices.length > 1 ? last - prices[prices.length - 2] : 0;
    const left = (LAB_PERIODS - t) / LAB_PERIODS;
    const hope = last + 0.9 * rise + 0.55 * left * left;
    // speculators lose their nerve as the last period nears
    const w = spec * (1 - Math.pow(t / LAB_PERIODS, 4));
    const target = (1 - w) * labValue(t) + w * hope;
    prices.push(Math.max(0.02, last + 0.75 * (target - last) + 0.06 * gauss(rng)));
  }
  return prices;
}
