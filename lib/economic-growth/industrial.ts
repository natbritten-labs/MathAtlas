/**
 * Robert Allen's account of why the Industrial Revolution began in Britain:
 * machines that saved labour by using capital and coal paid only where labour
 * was dear and coal cheap. A firm chooses between a traditional method and a
 * machine for one unit of output; as the machine is improved with use, its
 * input needs fall and it becomes worth adopting in lower-wage economies too.
 *
 * The prices in the presets are illustrative relative prices in the spirit of
 * Allen's comparisons (high wages and cheap coal in Britain), not data.
 */

export interface Technique {
  labour: number;
  capital: number;
  energy: number;
}

export const TRADITIONAL: Technique = { labour: 10, capital: 1, energy: 0 };
export const MACHINE: Technique = { labour: 3, capital: 6, energy: 4 };

export interface Prices {
  wage: number;
  capital: number;
  energy: number;
}

export function unitCost(t: Technique, p: Prices): number {
  return t.labour * p.wage + t.capital * p.capital + t.energy * p.energy;
}

/** The machine improved by `learning` per year for `years` years: capital and energy needs shrink. */
export function improvedMachine(base: Technique, learning: number, years: number): Technique {
  const f = Math.pow(1 - Math.max(0, Math.min(0.5, learning)), Math.max(0, years));
  return { labour: base.labour * (0.6 + 0.4 * f), capital: base.capital * f, energy: base.energy * f };
}

/** Return on switching: percentage cost saving of the machine over the traditional method. */
export function saving(p: Prices, machine: Technique = MACHINE): number {
  const a = unitCost(TRADITIONAL, p);
  return (a - unitCost(machine, p)) / a;
}

/** First year (from `start`) in which the improving machine is cheaper, or null within the horizon. */
export function adoptionYear(p: Prices, learning: number, start: number, horizon: number): number | null {
  for (let t = 0; t <= horizon; t++) {
    if (saving(p, improvedMachine(MACHINE, learning, t)) > 0) return start + t;
  }
  return null;
}

export const PRESETS: { id: string; label: string; prices: Prices }[] = [
  { id: 'britain', label: 'Britain', prices: { wage: 1.0, capital: 0.6, energy: 0.25 } },
  { id: 'france', label: 'France', prices: { wage: 0.65, capital: 0.75, energy: 0.6 } },
  { id: 'india', label: 'India', prices: { wage: 0.25, capital: 0.9, energy: 0.8 } },
];

/** Machine cost relative to the hand method after `t` years of improvement. */
export function machineCostRatio(p: Prices, learning: number, t: number): number {
  return unitCost(improvedMachine(MACHINE, learning, t), p) / unitCost(TRADITIONAL, p);
}

/**
 * Log-axis range holding every economy's cost-ratio line over the horizon,
 * never narrower than [0.2, 4]. Extreme custom prices can put a line above
 * 6× or below 0.2×.
 */
export function costRatioRange(prices: readonly Prices[], learning: number, horizon: number): [number, number] {
  let lo = 0.2;
  let hi = 4;
  for (const p of prices) {
    for (let t = 0; t <= horizon; t += 2) {
      const r = machineCostRatio(p, learning, t);
      lo = Math.min(lo, r / 1.1);
      hi = Math.max(hi, r * 1.1);
    }
  }
  return [lo, hi];
}

/**
 * First year (sampled every 5 years over [from, to]) after which `a` stays
 * above `b` to the end of the window, or null if it is not ahead at the end.
 * Years where either series has no value are skipped.
 */
export function overtakeYear(a: (year: number) => number | null, b: (year: number) => number | null, from = 1300, to = 1913): number | null {
  let last: number | null = null;
  let ahead = false;
  for (let y = from; y <= to; y += 5) {
    const va = a(y);
    const vb = b(y);
    if (va == null || vb == null) continue;
    if (va > vb && !ahead) {
      last = y;
      ahead = true;
    } else if (va <= vb) {
      ahead = false;
      last = null;
    }
  }
  return ahead ? last : null;
}
