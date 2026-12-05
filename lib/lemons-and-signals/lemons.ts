/**
 * Akerlof’s market for lemons with a continuum of qualities. Car quality θ
 * is uniform on [lo, hi] (in thousands of dollars); a seller values her car
 * at θ and a buyer at premium × θ, so every trade creates value. Only the
 * seller knows θ. Buyers pay what the average car on offer is worth to them,
 * and at price p the cars on offer are those with θ ≤ p, so the price obeys
 *
 *   p ← premium · E[θ | θ ≤ p] = premium · (lo + p) / 2.
 *
 * Each step multiplies the distance to the fixed point by premium / 2, so for
 * premium < 2 the price slides to premium · lo / (2 − premium): zero when the
 * worst car is worthless (complete collapse), a partial market otherwise.
 *
 * Inspection lets a seller pay `cost` for a certificate that reveals θ;
 * certified cars sell at premium · θ, which can bring the good cars back.
 */

export interface LemonsMarket {
  /** worst and best quality, in thousands of dollars */
  lo: number;
  hi: number;
  /** what a car of quality θ is worth to a buyer, as a multiple of θ */
  premium: number;
}

/** Expected quality of the cars offered at price p (all cars with θ ≤ p). */
export function expectedQualityOffered(m: LemonsMarket, p: number): number {
  const top = Math.min(Math.max(p, m.lo), m.hi);
  return (m.lo + top) / 2;
}

/** The price buyers are willing to pay next round, given price p this round. */
export function nextPrice(m: LemonsMarket, p: number): number {
  return m.premium * expectedQualityOffered(m, p);
}

/** Buyers start by assuming the average car, and the price is revised round by round. */
export function unravelingPath(m: LemonsMarket, rounds: number): number[] {
  const path = [m.premium * (m.lo + m.hi) / 2];
  for (let t = 0; t < rounds; t++) path.push(nextPrice(m, path[path.length - 1]));
  return path;
}

/** The limit of the unraveling: the largest price that reproduces itself. */
export function equilibriumPrice(m: LemonsMarket): number {
  const all = m.premium * (m.lo + m.hi) / 2;
  if (m.premium >= 2) return all;
  const partial = (m.premium * m.lo) / (2 - m.premium);
  return partial >= m.hi ? all : partial;
}

/** Share of all cars that are offered (and sold) at price p. */
export function tradedShare(m: LemonsMarket, p: number): number {
  return Math.min(1, Math.max(0, (p - m.lo) / (m.hi - m.lo)));
}

/** Expected gains from trade per car (thousands) when cars up to quality `top` are sold. */
export function gainsUpTo(m: LemonsMarket, top: number): number {
  const t = Math.min(Math.max(top, m.lo), m.hi);
  return ((m.premium - 1) * (t * t - m.lo * m.lo)) / (2 * (m.hi - m.lo));
}

/** Gains if buyers could see quality: every car is sold. */
export function fullInformationGains(m: LemonsMarket): number {
  return ((m.premium - 1) * (m.lo + m.hi)) / 2;
}

export interface InspectionOutcome {
  /** price of uncertified cars */
  price: number;
  /** uncertified cars are sold for θ in [lo, uncertifiedTop] */
  uncertifiedTop: number;
  /** cars with θ ≥ certifiedFrom are inspected and sold at premium · θ */
  certifiedFrom: number;
  /** share of cars in each group */
  shareUncertified: number;
  shareCertified: number;
  shareKept: number;
  /** expected gains from trade per car, net of inspection costs */
  gains: number;
}

/**
 * Market equilibrium when sellers can buy an inspection certificate. A seller
 * keeps her car (worth θ), sells it uncertified at p, or certifies and gets
 * premium · θ − cost. Uncertified sellers are those with θ ≤ min(p, (p + cost)/premium),
 * and p must equal premium times their average quality. The map is
 * increasing with slope below one, so iterating from the top converges to the
 * largest fixed point.
 */
export function inspectionEquilibrium(m: LemonsMarket, cost: number): InspectionOutcome {
  const k = m.premium;
  const top = (p: number) => Math.min(p, (p + cost) / k, m.hi);
  let p = k * m.hi;
  for (let i = 0; i < 500; i++) {
    const next = (k * (m.lo + Math.max(m.lo, top(p)))) / 2;
    if (Math.abs(next - p) < 1e-12) break;
    p = next;
  }
  const uTop = Math.max(m.lo, top(p));
  // certify when premium·θ − cost beats both keeping (θ) and the uncertified price
  const certifiedFrom = Math.min(m.hi, Math.max(uTop, cost / (k - 1)));
  const span = m.hi - m.lo;
  const shareUncertified = (uTop - m.lo) / span;
  const shareCertified = (m.hi - certifiedFrom) / span;
  const certifiedGains =
    ((k - 1) * (m.hi * m.hi - certifiedFrom * certifiedFrom)) / (2 * span) - cost * shareCertified;
  return {
    price: p,
    uncertifiedTop: uTop,
    certifiedFrom,
    shareUncertified,
    shareCertified,
    shareKept: Math.max(0, 1 - shareUncertified - shareCertified),
    gains: gainsUpTo(m, uTop) + certifiedGains,
  };
}

export type CarFate = 'lot' | 'withdrawn' | 'certified';

/**
 * One round on a lot of discrete cars. Buyers offer premium × the average
 * quality of the uncertified cars still on the lot. Each owner then compares
 * keeping her car (θ), staying at that price, and certifying (premium · θ − cost,
 * only when inspection is available). Returns the price and the new fates.
 */
export function lotRound(
  qualities: readonly number[],
  fates: readonly CarFate[],
  premium: number,
  inspectionCost: number | null
): { price: number; fates: CarFate[] } {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < qualities.length; i++) {
    if (fates[i] === 'lot') {
      sum += qualities[i];
      n++;
    }
  }
  const price = n > 0 ? (premium * sum) / n : 0;
  const next = fates.map((fate, i) => {
    if (fate !== 'lot') return fate;
    const q = qualities[i];
    const certified = inspectionCost === null ? -Infinity : premium * q - inspectionCost;
    if (certified > price && certified >= q) return 'certified';
    if (q > price) return 'withdrawn';
    return 'lot';
  });
  return { price, fates: next };
}
