/**
 * Selling k identical units: uniform-price, pay-as-bid and Vickrey auctions.
 *
 * Every bid is one unit at one price; a bidder who wants two units submits
 * two bids. The k highest bids win.
 *  - Uniform price: every winner pays the highest losing bid (the (k+1)-th
 *    highest bid). A bidder who wins several units pays that price on all
 *    of them, and her own losing bid can be the one that sets it. That is
 *    why large bidders shade their later units: demand reduction
 *    (Ausubel & Cramton 2002; Ausubel, Cramton, Pycia, Rostek & Weretka 2014).
 *  - Pay as bid (discriminatory): each winning bid pays itself.
 *  - Vickrey: a bidder who wins j units pays the j highest bids of others
 *    that she displaced, which makes bidding every marginal value truthfully
 *    a dominant strategy.
 */
import { mean, type Rand } from './random';

export interface UnitBid {
  bidder: number;
  amount: number;
}

export interface MultiUnitResult {
  /** units won by each bidder, indexed by bidder id */
  units: Map<number, number>;
  /** total paid by each bidder */
  paid: Map<number, number>;
  /** the uniform clearing price (highest losing bid), for display */
  clearingPrice: number;
}

/** The k highest bids, ties broken by the order given. */
function ranked(bids: readonly UnitBid[]): UnitBid[] {
  return bids
    .map((b, i) => ({ b, i }))
    .sort((x, y) => y.b.amount - x.b.amount || x.i - y.i)
    .map((x) => x.b);
}

function tally(winners: readonly UnitBid[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const w of winners) m.set(w.bidder, (m.get(w.bidder) ?? 0) + 1);
  return m;
}

export function uniformPriceAuction(bids: readonly UnitBid[], k: number): MultiUnitResult {
  const r = ranked(bids);
  const winners = r.slice(0, k);
  const price = r[k]?.amount ?? 0;
  const units = tally(winners);
  const paid = new Map<number, number>();
  units.forEach((u, b) => paid.set(b, u * price));
  return { units, paid, clearingPrice: price };
}

export function payAsBidAuction(bids: readonly UnitBid[], k: number): MultiUnitResult {
  const r = ranked(bids);
  const winners = r.slice(0, k);
  const paid = new Map<number, number>();
  for (const w of winners) paid.set(w.bidder, (paid.get(w.bidder) ?? 0) + w.amount);
  return { units: tally(winners), paid, clearingPrice: r[k]?.amount ?? 0 };
}

export function vickreyMultiUnit(bids: readonly UnitBid[], k: number): MultiUnitResult {
  const r = ranked(bids);
  const winners = r.slice(0, k);
  const units = tally(winners);
  const paid = new Map<number, number>();
  units.forEach((j, bidder) => {
    // the bids of others that would have won had this bidder not been there
    const others = r.filter((b) => b.bidder !== bidder);
    const displaced = others.slice(k - j, k);
    paid.set(bidder, displaced.reduce((s, b) => s + b.amount, 0));
  });
  return { units, paid, clearingPrice: r[k]?.amount ?? 0 };
}

export type MultiUnitFormat = 'uniform' | 'pay-as-bid' | 'vickrey';

export function runMultiUnit(format: MultiUnitFormat, bids: readonly UnitBid[], k: number): MultiUnitResult {
  if (format === 'uniform') return uniformPriceAuction(bids, k);
  if (format === 'pay-as-bid') return payAsBidAuction(bids, k);
  return vickreyMultiUnit(bids, k);
}

/**
 * A large bidder (id 0) wants two units, each worth `value` to her, and
 * bids `first` and `second` on them. Rivals each want one unit, with values
 * drawn uniformly on [0, 1] and bid truthfully. There are two units.
 * Returns her surplus (value of units won minus payment).
 */
export function largeBidderSurplus(format: MultiUnitFormat, value: number, first: number, second: number, rivals: readonly number[]): number {
  const bids: UnitBid[] = [
    { bidder: 0, amount: first },
    { bidder: 0, amount: second },
    ...rivals.map((v, i) => ({ bidder: i + 1, amount: v })),
  ];
  const res = runMultiUnit(format, bids, 2);
  const won = res.units.get(0) ?? 0;
  return won * value - (res.paid.get(0) ?? 0);
}

/**
 * Expected surplus of the large bidder over many draws of rivals, for a
 * given second-unit bid (first unit bid truthfully). Common random numbers
 * are used across calls with the same seed so curves come out smooth.
 */
export function expectedLargeSurplus(
  format: MultiUnitFormat,
  value: number,
  second: number,
  rivalCount: number,
  draws: readonly (readonly number[])[]
): number {
  return mean(draws.map((rv) => largeBidderSurplus(format, value, value, second, rv.slice(0, rivalCount))));
}

/** Pre-draw rival values so every point of a curve uses the same rivals. */
export function drawRivalSets(rand: Rand, count: number, maxRivals: number): number[][] {
  return Array.from({ length: count }, () => Array.from({ length: maxRivals }, () => rand()));
}

/**
 * Exact expected surplus with two units (shown for uniform pricing here; the
 * same integral works for every pricing rule), when the
 * large bidder bids `value` on her first unit and x on her second, against
 * m rivals with uniform values (R1 ≥ R2 the two highest):
 *  - x > R1: she wins both and pays R1 on each;
 *  - R2 < x < R1: she wins one and her own second bid sets the price x;
 *  - x < R2: she wins one (if value > R2) at price R2.
 * Computed by integrating over the joint density of (R1, R2).
 */
export function exactLargeSurplus(format: MultiUnitFormat, value: number, x: number, m: number, grid = 300): number {
  if (m === 0) return largeBidderSurplus(format, value, value, x, []);
  if (m === 1) {
    // average over the single rival's value
    let s = 0;
    for (let i = 0; i < grid; i++) {
      const r = (i + 0.5) / grid;
      s += largeBidderSurplus(format, value, value, x, [r]);
    }
    return s / grid;
  }
  // joint density of the top two of m uniforms is m(m−1) r2^(m−2) on r2 < r1.
  // Writing r2 = u·r1 turns the triangle into a square, so the midpoint rule
  // has no ragged diagonal: R1 has density m r1^(m−1), and u = R2/R1 has
  // density (m−1) u^(m−2) on [0, 1], independent of R1.
  let s = 0;
  const h = 1 / grid;
  for (let i = 0; i < grid; i++) {
    const r1 = (i + 0.5) * h;
    const d1 = m * r1 ** (m - 1);
    for (let j = 0; j < grid; j++) {
      const u = (j + 0.5) * h;
      const d2 = (m - 1) * u ** (m - 2);
      // the lower rivals never matter: only the top two can win or set the price
      s += d1 * d2 * largeBidderSurplus(format, value, value, x, [r1, u * r1]) * h * h;
    }
  }
  return s;
}

// ── The 1999 German GSM-1800 auction ─────────────────────────────────────

export type GsmFirm = 'M' | 'T';

export interface GsmRound {
  round: number;
  /** price per MHz on each of the ten blocks, DM million */
  prices: number[];
  holders: (GsmFirm | null)[];
}

/** Mannesmann's opening bids (Klemperer 2002, citing the FAZ of 29 Oct 1999): 18.18 on blocks 1–5, 20 on 6–10. */
const GSM_OPENING = [18.18, 18.18, 18.18, 18.18, 18.18, 20, 20, 20, 20, 20];

/** The rule of the auction: a new bid must beat the standing one by at least 10%. */
const GSM_INCREMENT = 0.1;

/**
 * Replay the 1999 German auction of ten blocks between Mannesmann (M) and
 * T-Mobil (T). Round 1 is Mannesmann's opening. From round 2, T-Mobil either
 * accepts the implied split (raise blocks 1–5 by the minimum 10% to ≈ 20 and
 * stop, as it did) or fights for every block. Each firm then keeps raising,
 * by the minimum increment, any block the other holds while the new price
 * stays within its value per MHz; a firm that holds what it wants at a price
 * it accepts stops. The auction ends after a round with no new bid.
 * Values are hypothetical: the real ones were never published.
 */
export function gsmAuction(strategy: 'accept' | 'fight', valueM: number, valueT: number, maxRounds = 80): { rounds: GsmRound[]; surplus: Record<GsmFirm, number> } {
  let prices = GSM_OPENING.slice();
  let holders: (GsmFirm | null)[] = prices.map(() => 'M');
  const rounds: GsmRound[] = [{ round: 1, prices: prices.slice(), holders: holders.slice() }];
  const value = { M: valueM, T: valueT };
  // Mannesmann's opening said: take 1–5, leave 6–10. It only fights back for blocks 6–10 unless T fights.
  let tFought = false;
  for (let r = 2; r <= maxRounds; r++) {
    const firm: GsmFirm = r % 2 === 0 ? 'T' : 'M';
    const next = prices.slice();
    const nextHolders = holders.slice();
    let bid = false;
    for (let b = 0; b < 10; b++) {
      if (holders[b] === firm) continue;
      const p = Math.round(prices[b] * (1 + GSM_INCREMENT) * 1000) / 1000;
      if (p > value[firm] + 1e-9) continue;
      let wants: boolean;
      if (firm === 'T') wants = strategy === 'fight' || b < 5;
      else wants = tFought || b >= 5;
      if (!wants) continue;
      next[b] = p;
      nextHolders[b] = firm;
      bid = true;
      if (firm === 'T' && b >= 5) tFought = true;
    }
    if (!bid) {
      // one silent round by each side ends the auction
      if (rounds.length > 1 && rounds[rounds.length - 1].prices.every((x, i) => x === prices[i])) break;
      rounds.push({ round: r, prices: prices.slice(), holders: holders.slice() });
      continue;
    }
    prices = next;
    holders = nextHolders;
    rounds.push({ round: r, prices: prices.slice(), holders: holders.slice() });
  }
  const surplus = { M: 0, T: 0 };
  holders.forEach((h, b) => {
    if (h) surplus[h] += value[h] - prices[b];
  });
  return { rounds, surplus };
}
