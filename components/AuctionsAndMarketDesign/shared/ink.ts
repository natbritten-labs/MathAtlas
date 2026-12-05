/**
 * The colour code for Auctions and Market Design, layered on the shared
 * economics palette (ECON) so that a reader can follow the same roles
 * from lesson to lesson:
 *  - you, the reader, and your bids:                 YOU (amber, the module accent)
 *  - simulated rivals and their bids:                RIVAL (sky; ECON.demand)
 *  - the price paid / clearing price:                PRICE (pale gold; ECON.price)
 *  - a value, or the truth the bidders cannot see:   VALUE (slate-white)
 *  - a winner, a gain, a completed transplant:       GOOD (emerald)
 *  - a loss, overpayment, a rejection, a blocker:    BAD (rose; ECON.deadweightLoss line)
 *  - the seller and the seller's revenue:            SELLER (violet; ECON.revenueLine)
 *  - formats or series compared on one chart:        SERIES[...]
 */
import { ECON } from '@/components/shared/economicsPalette';

export const INK = {
  background: ECON.background,
  text: ECON.text,
  muted: ECON.muted,
  grid: 'rgba(148, 163, 184, 0.12)',
  you: '#fbbf24',
  youSoft: 'rgba(251, 191, 36, 0.25)',
  rival: ECON.demand,
  rivalSoft: 'rgba(56, 189, 248, 0.22)',
  price: ECON.price,
  value: '#e2e8f0',
  good: '#34d399',
  goodSoft: 'rgba(52, 211, 153, 0.25)',
  bad: ECON.deadweightLossLine,
  badSoft: ECON.deadweightLoss,
  seller: ECON.revenueLine,
  sellerSoft: ECON.revenue,
  supply: ECON.supply,
};

/** Colours for the four classic formats, used wherever they are compared. */
export const FORMAT_INK = {
  english: '#38bdf8',
  dutch: '#f472b6',
  'first-price': '#fb923c',
  'second-price': '#a78bfa',
} as const;

/** Distinct colours for comparing several series (bidders, schools, mechanisms). */
export const SERIES = ['#38bdf8', '#fb923c', '#a78bfa', '#f472b6', '#a3e635', '#22d3ee', '#facc15', '#e879f9'];

/** Values on [0, 1] shown as whole dollars on a $0–$100 scale. */
export function dollars(v: number, digits = 0): string {
  if (!Number.isFinite(v)) return '—';
  const x = v * 100;
  return `${x < 0 ? '−' : ''}$${Math.abs(x).toFixed(digits)}`;
}

/** Large money amounts: $617.0 million, $19.8 billion. */
export function bigMoney(x: number): string {
  if (Math.abs(x) >= 1e9) return `$${(x / 1e9).toFixed(1)} billion`;
  if (Math.abs(x) >= 1e6) return `$${(x / 1e6).toFixed(1)} million`;
  return `$${Math.round(x).toLocaleString('en-US')}`;
}

/**
 * Evenly spaced round ticks covering [lo, hi] (values on the $0–$100 scale
 * as fractions of 1), about `count` of them, with a step of 1, 2, 2.5 or 5
 * times a power of ten, so labels never round to uneven dollar amounts.
 */
export function niceTicks(lo: number, hi: number, count = 4): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / count;
  const p = 10 ** Math.floor(Math.log10(raw));
  // the round step closest to the raw one, on a log scale
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).reduce((a, b) => (Math.abs(Math.log(b / raw)) < Math.abs(Math.log(a / raw)) ? b : a));
  const out: number[] = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-12; k++) out.push(Math.round(k * step * 1e9) / 1e9);
  return out;
}

/** dollars() with just enough decimals for a tick step (so $2.5 is not shown as $3). */
export function tickDollars(ticks: readonly number[]): (v: number) => string {
  const step = ticks.length > 1 ? Math.abs(ticks[1] - ticks[0]) : 1;
  const digits = Math.round(step * 100) === step * 100 || step * 100 >= 10 ? 0 : 1;
  return (v) => dollars(v, Math.abs(Math.round(v * 100) - v * 100) < 1e-6 ? 0 : digits);
}
