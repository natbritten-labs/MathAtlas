/** Options: payoffs, parity, binomial trees, Black–Scholes and delta hedging. */
import { mulberry32, randn } from '@/lib/rl/random';
import { normalCdf, normalPdf } from '@/lib/statistics/distributions';
import { average, stdev } from './returns';

export type OptionKind = 'call' | 'put';

/** What an option is worth at expiry. */
export function payoff(kind: OptionKind, spot: number, strike: number): number {
  return Math.max(0, kind === 'call' ? spot - strike : strike - spot);
}

/** One piece of a position: an option, a share or cash paid at expiry (with `strike` the amount). */
export interface Leg {
  kind: OptionKind | 'share' | 'cash';
  /** +1 bought, −1 sold, and so on. */
  quantity: number;
  strike: number;
}

export function legPayoff(leg: Leg, spot: number): number {
  if (leg.kind === 'share') return leg.quantity * spot;
  if (leg.kind === 'cash') return leg.quantity * leg.strike;
  return leg.quantity * payoff(leg.kind, spot, leg.strike);
}

export interface Market {
  /** Share price now. */
  spot: number;
  /** Interest rate a year, continuously compounded. */
  rate: number;
  /** Volatility a year. */
  vol: number;
  /** Years to expiry. */
  years: number;
}

export interface Greeks {
  price: number;
  /** Change in value per unit change in the share price. */
  delta: number;
  gamma: number;
  /** Change in value per year of time passing. */
  theta: number;
  /** Change in value per unit change in volatility (so per 100 points). */
  vega: number;
}

/** The Black–Scholes value of a European option on a share paying no dividends. */
export function blackScholes(kind: OptionKind, { spot, rate, vol, years }: Market, strike: number): Greeks {
  const K = strike * Math.exp(-rate * years);
  const sd = vol * Math.sqrt(years);
  if (!(sd > 1e-9) || !(spot > 0)) {
    const price = Math.max(0, kind === 'call' ? spot - K : K - spot);
    const inMoney = kind === 'call' ? spot > K : spot < K;
    return { price, delta: inMoney ? (kind === 'call' ? 1 : -1) : 0, gamma: 0, theta: 0, vega: 0 };
  }
  const d1 = Math.log(spot / K) / sd + sd / 2;
  const d2 = d1 - sd;
  const gamma = normalPdf(d1) / (spot * sd);
  const vega = spot * normalPdf(d1) * Math.sqrt(years);
  const decay = (-spot * normalPdf(d1) * vol) / (2 * Math.sqrt(years));
  return kind === 'call'
    ? { price: spot * normalCdf(d1) - K * normalCdf(d2), delta: normalCdf(d1), gamma, vega, theta: decay - rate * K * normalCdf(d2) }
    : { price: K * normalCdf(-d2) - spot * normalCdf(-d1), delta: normalCdf(d1) - 1, gamma, vega, theta: decay + rate * K * normalCdf(-d2) };
}

/** The volatility at which Black–Scholes gives `price`; null when none does, because the
 * price is at or outside the limits that rule out a sure profit. */
export function impliedVolatility(kind: OptionKind, market: Omit<Market, 'vol'>, strike: number, price: number): number | null {
  let lo = 1e-6;
  let hi = 100;
  const f = (vol: number) => blackScholes(kind, { ...market, vol }, strike).price;
  if (!(price > f(lo)) || price >= f(hi)) return null;
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < price) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface ParityGap {
  /** Call plus the present value of the strike. */
  callSide: number;
  /** Put plus the share. */
  putSide: number;
  /** callSide − putSide: positive when the call side is dear. */
  gap: number;
}

/** Put–call parity: C + K·e^(−rT) = P + S. */
export function parityGap(call: number, put: number, spot: number, strike: number, rate: number, years: number): ParityGap {
  const callSide = call + strike * Math.exp(-rate * years);
  const putSide = put + spot;
  return { callSide, putSide, gap: callSide - putSide };
}

export interface OneStep {
  /** Shares to hold. */
  shares: number;
  /** Cash to hold now (negative is borrowed). */
  cash: number;
  price: number;
  /** The up-probability at which the share itself earns the interest rate. */
  q: number;
}

/**
 * Replicate any payoff when the share can only go to S·u or S·d: hold the shares that match the
 * difference, and borrow or lend the rest. `growth` is what 1 in cash becomes.
 */
export function oneStep(spot: number, u: number, d: number, growth: number, up: number, down: number): OneStep {
  const shares = (up - down) / (spot * (u - d));
  const cash = (up - shares * spot * u) / growth;
  return { shares, cash, price: shares * spot + cash, q: (growth - d) / (u - d) };
}

export interface TreeNode {
  spot: number;
  value: number;
  /** Shares held at this node to replicate the option (0 at expiry). */
  shares: number;
  /** American options only: exercising now is worth more than waiting. */
  exercise: boolean;
}

/** Most steps a tree may have. */
const MAX_STEPS = 1000;

/**
 * The Cox–Ross–Rubinstein tree: u = e^(σ√Δt), d = 1/u. Returns every node, layer by layer, when
 * `keep` is true; otherwise only the first.
 */
export function binomialTree(
  kind: OptionKind,
  { spot, rate, vol, years }: Market,
  strike: number,
  steps: number,
  { american = false, keep = false }: { american?: boolean; keep?: boolean } = {}
): { price: number; layers: TreeNode[][] } {
  const n = Math.max(1, Math.min(MAX_STEPS, Math.round(steps)));
  const dt = years / n;
  const u = Math.exp(vol * Math.sqrt(dt));
  const d = 1 / u;
  const growth = Math.exp(rate * dt);
  const q = (growth - d) / (u - d);
  const at = (layer: number, ups: number) => spot * Math.pow(u, 2 * ups - layer);
  let values = Array.from({ length: n + 1 }, (_, j) => payoff(kind, at(n, j), strike));
  const layers: TreeNode[][] = keep ? [values.map((value, j) => ({ spot: at(n, j), value, shares: 0, exercise: false }))] : [];
  for (let layer = n - 1; layer >= 0; layer--) {
    const next: number[] = [];
    const nodes: TreeNode[] = [];
    for (let j = 0; j <= layer; j++) {
      const s = at(layer, j);
      const wait = (q * values[j + 1] + (1 - q) * values[j]) / growth;
      const now = payoff(kind, s, strike);
      const exercise = american && now > wait + 1e-12;
      next.push(exercise ? now : wait);
      if (keep) nodes.push({ spot: s, value: next[j], shares: (values[j + 1] - values[j]) / (s * (u - d)), exercise });
    }
    values = next;
    if (keep) layers.unshift(nodes);
  }
  return { price: values[0], layers };
}

export interface HedgeRun {
  /** [time, share price, shares held, value of the hedge, value of the option] after each rebalance. */
  steps: { t: number; spot: number; shares: number; hedge: number; option: number }[];
  /** What the hedger is left with after paying the option's holder. */
  error: number;
}

/**
 * Sell a call at its Black–Scholes price and hedge it: hold delta shares, finance the rest at the
 * interest rate, and adjust `rebalances` times. The share drifts at `drift` with volatility
 * `realised`, which need not be the volatility the hedger assumed; `cost` is paid as a fraction of
 * every trade's value.
 */
export function hedgeCall(
  market: Market,
  strike: number,
  rebalances: number,
  { drift = 0.08, realised = market.vol, seed = 1, cost = 0 }: { drift?: number; realised?: number; seed?: number; cost?: number } = {}
): HedgeRun {
  const n = Math.max(1, Math.round(rebalances));
  const dt = market.years / n;
  const rng = mulberry32(seed);
  const growth = Math.exp(market.rate * dt);
  let { spot } = market;
  const start = blackScholes('call', market, strike);
  let shares = start.delta;
  let cash = start.price - shares * spot - cost * Math.abs(shares) * spot;
  const steps: HedgeRun['steps'] = [{ t: 0, spot, shares, hedge: cash + shares * spot, option: start.price }];
  for (let i = 1; i <= n; i++) {
    spot *= Math.exp((drift - (realised * realised) / 2) * dt + realised * Math.sqrt(dt) * randn(rng));
    cash *= growth;
    const hedge = cash + shares * spot;
    const left = market.years - i * dt;
    if (i === n) {
      const option = payoff('call', spot, strike);
      steps.push({ t: market.years, spot, shares, hedge, option });
      return { steps, error: hedge - option };
    }
    const g = blackScholes('call', { ...market, spot, years: left }, strike);
    const trade = g.delta - shares;
    cash -= trade * spot + cost * Math.abs(trade) * spot;
    shares = g.delta;
    steps.push({ t: i * dt, spot, shares, hedge: cash + shares * spot, option: g.price });
  }
  return { steps, error: 0 };
}

/** Errors of many hedges, with their average and spread. */
export function hedgeErrors(market: Market, strike: number, rebalances: number, runs: number, options: Parameters<typeof hedgeCall>[3] = {}) {
  const errors = Array.from({ length: runs }, (_, i) => hedgeCall(market, strike, rebalances, { ...options, seed: (options.seed ?? 1) * 7919 + i * 104729 }).error);
  return { errors, mean: average(errors), sd: stdev(errors) };
}
