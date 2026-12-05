/**
 * Position auctions: the auction behind every search results page.
 *
 * K ad slots, slot k clicked at rate α_k (α₁ > α₂ > …). Advertiser i gets
 * value v_i per click and has quality (expected click-through factor) q_i.
 * Ads are ranked by score = bid × quality.
 *
 *  - Generalised second price (GSP; Google AdWords 2002, analysed by
 *    Edelman, Ostrovsky & Schwarz 2007 and Varian 2007): the ad in slot k
 *    pays, per click, the least bid that would keep it there:
 *    b_{k+1} q_{k+1} / q_k.
 *  - VCG for positions: the ad in slot k pays the clicks it takes from
 *    those below it.
 *  - Generalised first price (Overture, 1997–2002): pay your own bid. Bids
 *    cycle in a saw-tooth (Edelman & Ostrovsky 2007).
 *
 * Truthful bidding is not an equilibrium of GSP, but GSP has a "locally
 * envy-free" equilibrium whose payments equal VCG's exactly.
 */

export interface Advertiser {
  value: number;
  quality: number;
}

export interface SlotResult {
  /** advertiser index in each slot (length ≤ K) */
  order: number[];
  /** price per click paid by each advertiser (0 if no slot) */
  pricePerClick: number[];
  /** clicks each advertiser receives */
  clicks: number[];
}

function rank(bids: readonly number[], quality: readonly number[]): number[] {
  return bids
    .map((b, i) => ({ i, s: b * quality[i] }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.i);
}

export function gsp(bids: readonly number[], quality: readonly number[], ctr: readonly number[], reserve = 0): SlotResult {
  const ranked = rank(bids, quality).filter((i) => bids[i] >= reserve);
  const order = ranked.slice(0, ctr.length);
  const pricePerClick = bids.map(() => 0);
  const clicks = bids.map(() => 0);
  order.forEach((i, k) => {
    const next = ranked[k + 1];
    const nextScore = next === undefined ? 0 : bids[next] * quality[next];
    pricePerClick[i] = Math.max(reserve, nextScore / quality[i]);
    clicks[i] = ctr[k] * quality[i];
  });
  return { order, pricePerClick, clicks };
}

export function gfp(bids: readonly number[], quality: readonly number[], ctr: readonly number[]): SlotResult {
  const order = rank(bids, quality).slice(0, ctr.length);
  const pricePerClick = bids.map(() => 0);
  const clicks = bids.map(() => 0);
  order.forEach((i, k) => {
    pricePerClick[i] = bids[i];
    clicks[i] = ctr[k] * quality[i];
  });
  return { order, pricePerClick, clicks };
}

/**
 * VCG for positions (equal qualities assumed for the payment formula, which
 * is how it is usually taught): the ad in slot k pays
 * Σ_{j>k} (α_{j−1} − α_j) b_(j), with b_(j) the j-th highest bid and α_{K+1} = 0.
 * Returns total payments (not per click).
 */
export function vcgPositionPayments(bids: readonly number[], ctr: readonly number[]): number[] {
  const ranked = rank(bids, bids.map(() => 1));
  const K = ctr.length;
  const alpha = (k: number) => (k < K ? ctr[k] : 0);
  const pay = bids.map(() => 0);
  ranked.slice(0, K).forEach((i, k) => {
    let s = 0;
    for (let j = k + 1; j <= Math.min(ranked.length - 1, K); j++) s += (alpha(j - 1) - alpha(j)) * bids[ranked[j]];
    pay[i] = s;
  });
  return pay;
}

/**
 * The lowest locally envy-free equilibrium of GSP (Edelman, Ostrovsky &
 * Schwarz 2007, Theorem 2), equal qualities. With values sorted
 * v₁ ≥ v₂ ≥ … and the first loser bidding her value, the bidder in slot k
 * bids b_k = α_k/α_{k−1} · b_{k+1} + (1 − α_k/α_{k−1}) v_k for k ≥ 2;
 * the top bidder's bid only needs to exceed b₂ (we use her value).
 * Returns the bids, indexed like `values`.
 */
export function eosEquilibriumBids(values: readonly number[], ctr: readonly number[]): number[] {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v).map((x) => x.i);
  const K = ctr.length;
  const bids = values.map(() => 0);
  const N = order.length;
  // bidders below the last slot bid their values
  for (let k = K; k < N; k++) bids[order[k]] = values[order[k]];
  // slot positions 1..K-1 (0-based), filled from the bottom up
  for (let k = Math.min(K, N) - 1; k >= 1; k--) {
    const i = order[k];
    const below = k + 1 < N ? bids[order[k + 1]] : 0;
    const ratio = ctr[k] / ctr[k - 1];
    bids[i] = ratio * below + (1 - ratio) * values[i];
  }
  if (N > 0) bids[order[0]] = values[order[0]];
  return bids;
}

/** An advertiser's profit per search: clicks × (value − price per click). */
export function profitOf(r: SlotResult, i: number, value: number): number {
  return r.clicks[i] * (value - r.pricePerClick[i]);
}

/**
 * Advertiser i's best bid against the others' fixed bids, searching a grid
 * of bids up to `maxBid`. Returns the bid and its profit.
 */
export function bestResponse(
  auction: 'gsp' | 'gfp',
  bids: readonly number[],
  quality: readonly number[],
  ctr: readonly number[],
  i: number,
  value: number,
  maxBid: number,
  steps = 400
): { bid: number; profit: number } {
  let best = { bid: 0, profit: -Infinity };
  for (let s = 0; s <= steps; s++) {
    const b = (maxBid * s) / steps;
    const trial = bids.slice();
    trial[i] = b;
    const r = auction === 'gsp' ? gsp(trial, quality, ctr) : gfp(trial, quality, ctr);
    const p = profitOf(r, i, value);
    if (p > best.profit + 1e-12) best = { bid: b, profit: p };
  }
  return best;
}

/**
 * Two advertisers in a generalised first-price auction for two slots,
 * taking turns to best-respond, each bidding one cent over the other to
 * take the top slot or dropping to the minimum once that stops paying.
 * The bids trace the saw-tooth seen in Overture's data. `tick` is the bid
 * increment; returns the bid paths.
 */
export function sawtooth(values: readonly [number, number], ctr: readonly [number, number], rounds: number, tick = 0.05, floor = 0.05): [number[], number[]] {
  const bids: [number, number] = [floor, floor];
  const paths: [number[], number[]] = [[bids[0]], [bids[1]]];
  for (let r = 0; r < rounds; r++) {
    const i = r % 2;
    const j = 1 - i;
    // option 1: outbid the rival by a tick and take the top slot, paying that
    const top = bids[j] + tick;
    const topProfit = top <= values[i] ? ctr[0] * (values[i] - top) : -Infinity;
    // option 2: drop to the floor and take the second slot
    const lowProfit = ctr[1] * (values[i] - floor);
    bids[i] = topProfit > lowProfit ? top : floor;
    paths[0].push(bids[0]);
    paths[1].push(bids[1]);
  }
  return paths;
}
