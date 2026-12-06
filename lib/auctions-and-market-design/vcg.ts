/**
 * Combinatorial auctions and the Vickrey–Clarke–Groves mechanism
 * (Vickrey 1961, Clarke 1971, Groves 1973).
 *
 * Items are bits of a mask. Each bidder submits package bids and can win at
 * most one of them (XOR bidding). Winner determination picks the set of
 * non-overlapping winning bids with the largest total, by exhaustive search
 * (fine for a handful of bidders and items; the general problem is NP-hard).
 *
 * VCG charges each winner the harm she does to everyone else: the best total
 * the others could get without her, minus what they get with her. Truthful
 * bidding is then dominant. Its problems (Ausubel & Milgrom 2006, "The Lovely
 * but Lonely Vickrey Auction"): revenue can be tiny or zero, revenue can fall
 * when bidders are added, and a bidder can gain by bidding under several
 * names. Prices are then outside the core: some group of losers would pay
 * the seller more.
 */

export interface PackageBid {
  bidder: number;
  /** bitmask of items */
  items: number;
  amount: number;
}

export interface Allocation {
  /** the winning bid of each bidder, by index into the bid list (or −1) */
  winning: number[];
  welfare: number;
}

/** Bidder ids in order of first appearance. */
function biddersOf(bids: readonly PackageBid[]): number[] {
  return [...new Set(bids.map((b) => b.bidder))];
}

/**
 * The welfare-maximising allocation among the given bidders (XOR bids),
 * by depth-first search over bidders. `exclude` drops one bidder entirely.
 */
export function winnerDetermination(bids: readonly PackageBid[], exclude?: number): Allocation {
  const bidders = biddersOf(bids).filter((b) => b !== exclude);
  const byBidder = bidders.map((id) => bids.map((b, i) => ({ b, i })).filter(({ b }) => b.bidder === id && b.amount > 0));
  let best: Allocation = { winning: [], welfare: 0 };
  const chosen: number[] = [];
  const search = (k: number, used: number, total: number) => {
    if (k === bidders.length) {
      if (total > best.welfare + 1e-12) best = { winning: chosen.slice(), welfare: total };
      return;
    }
    // option: this bidder wins nothing
    chosen.push(-1);
    search(k + 1, used, total);
    chosen.pop();
    for (const { b, i } of byBidder[k]) {
      if (b.items & used) continue;
      chosen.push(i);
      search(k + 1, used | b.items, total + b.amount);
      chosen.pop();
    }
  };
  search(0, 0, 0);
  return best;
}

export interface VcgResult {
  allocation: Allocation;
  /** payment per bidder id */
  payments: Map<number, number>;
  /** what each bidder's winning bid says she gets, per bidder id */
  values: Map<number, number>;
  revenue: number;
}

export function vcg(bids: readonly PackageBid[]): VcgResult {
  const allocation = winnerDetermination(bids);
  const payments = new Map<number, number>();
  const values = new Map<number, number>();
  for (const i of allocation.winning) {
    if (i < 0) continue;
    const { bidder, amount } = bids[i];
    values.set(bidder, amount);
    const without = winnerDetermination(bids, bidder).welfare;
    const othersWith = allocation.welfare - amount;
    payments.set(bidder, Math.max(0, without - othersWith));
  }
  let revenue = 0;
  payments.forEach((p) => (revenue += p));
  return { allocation, payments, values, revenue };
}

/** Pay-as-bid: winners pay their bids. The same allocation, for comparison. */
export function payAsBidRevenue(bids: readonly PackageBid[]): number {
  return winnerDetermination(bids).welfare;
}

/**
 * Coalitions that block VCG prices: a set K of bidders whose bids, at
 * full value, offer the seller more than she collects (Day & Milgrom 2008,
 * "Core-selecting package auctions"). The seller would rather deal with K.
 * Returns each blocking coalition with how much more it would pay.
 */
export function coreViolations(bids: readonly PackageBid[], result: VcgResult): { coalition: number[]; shortfall: number }[] {
  const ids = biddersOf(bids);
  const out: { coalition: number[]; shortfall: number }[] = [];
  const n = ids.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    const coalition = ids.filter((_, k) => mask & (1 << k));
    const sub = bids.filter((b) => coalition.includes(b.bidder));
    const wK = winnerDetermination(sub).welfare;
    // the seller's take plus the members' surplus must cover what the coalition could offer
    let surplusK = 0;
    for (const id of coalition) surplusK += (result.values.get(id) ?? 0) - (result.payments.get(id) ?? 0);
    const shortfall = wK - (result.revenue + surplusK);
    if (shortfall > 1e-9) out.push({ coalition, shortfall });
  }
  return out.sort((a, b) => b.shortfall - a.shortfall);
}

/** Letters for item bitmasks: 0b011 → "AB". */
export function itemsLabel(mask: number, names = 'ABCD'): string {
  let s = '';
  for (let k = 0; k < names.length; k++) if (mask & (1 << k)) s += names[k];
  return s || '∅';
}

/**
 * The same depth-first search as `winnerDetermination`, counting the
 * partial allocations it visits, to show how fast exact winner
 * determination grows. Without pruning it visits up to ∏(bids_i + 1) nodes.
 */
export function searchNodes(bids: readonly PackageBid[]): { welfare: number; nodes: number } {
  const bidders = biddersOf(bids);
  const byBidder = bidders.map((id) => bids.filter((b) => b.bidder === id && b.amount > 0));
  let nodes = 0;
  let best = 0;
  const go = (k: number, used: number, total: number) => {
    nodes++;
    if (k === bidders.length) {
      best = Math.max(best, total);
      return;
    }
    go(k + 1, used, total);
    for (const b of byBidder[k]) if (!(b.items & used)) go(k + 1, used | b.items, total + b.amount);
  };
  go(0, 0, 0);
  return { welfare: best, nodes };
}

/** Random XOR package bids: each bidder bids on `perBidder` random non-empty packages of `items` items, roughly additive values with synergies. */
export function randomPackageBids(rand: () => number, bidders: number, items: number, perBidder: number): PackageBid[] {
  const out: PackageBid[] = [];
  const all = (1 << items) - 1;
  for (let b = 0; b < bidders; b++) {
    for (let k = 0; k < perBidder; k++) {
      let mask = 0;
      while (mask === 0) mask = Math.floor(rand() * all) + 1;
      // keep packages small: drop items until at most three remain
      while (popcount(mask) > 3) mask &= mask - 1;
      const size = popcount(mask);
      out.push({ bidder: b, items: mask, amount: Math.round((size * (1 + rand()) + (size > 1 ? rand() * size : 0)) * 10) / 10 });
    }
  }
  return out;
}

function popcount(x: number): number {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

/** Number of ways to hand m items to n bidders or leave them unsold: (n + 1)^m. */
export function allocationCount(bidders: number, items: number): number {
  return (bidders + 1) ** items;
}
