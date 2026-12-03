/**
 * Auction simulation utilities
 */

interface Bidder {
  id: number;
  valuation: number;
}

interface AuctionResult {
  winner: number;
  price: number;
  revenue: number;
  bids: { bidderId: number; bid: number }[];
}

/**
 * Generate bidders with valuations drawn uniformly from [0, maxVal].
 */
function generateBidders(count: number, maxVal: number = 100): Bidder[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    valuation: Math.random() * maxVal,
  }));
}

/**
 * First-price sealed-bid auction.
 * Bidders shade their bids: optimal strategy is to bid (n-1)/n * valuation.
 */
function firstPriceAuction(bidders: Bidder[]): AuctionResult {
  const n = bidders.length;
  const bids = bidders.map(b => ({
    bidderId: b.id,
    bid: b.valuation * (n - 1) / n, // Bayesian Nash equilibrium bid
  }));

  bids.sort((a, b) => b.bid - a.bid);
  const winner = bids[0].bidderId;
  const price = bids[0].bid;

  return { winner, price, revenue: price, bids };
}

/**
 * Second-price (Vickrey) sealed-bid auction.
 * Dominant strategy: bid your true valuation.
 */
function secondPriceAuction(bidders: Bidder[]): AuctionResult {
  const bids = bidders.map(b => ({
    bidderId: b.id,
    bid: b.valuation, // truth-telling is dominant
  }));

  bids.sort((a, b) => b.bid - a.bid);
  const winner = bids[0].bidderId;
  const price = bids[1].bid; // second-highest bid

  return { winner, price, revenue: price, bids };
}

/**
 * English (ascending) auction simulation.
 * Bidders drop out when price exceeds their valuation.
 * Winner pays just above second-highest valuation.
 */
function englishAuction(bidders: Bidder[]): AuctionResult {
  const sorted = [...bidders].sort((a, b) => b.valuation - a.valuation);
  const winner = sorted[0].id;
  const price = sorted[1].valuation + 0.01; // just above second-highest

  const bids = bidders.map(b => ({
    bidderId: b.id,
    bid: Math.min(b.valuation, price),
  }));

  return { winner, price, revenue: price, bids };
}

/**
 * Dutch (descending) auction simulation.
 * Price starts high and drops. First bidder to accept wins.
 * Strategically equivalent to first-price sealed-bid.
 */
function dutchAuction(bidders: Bidder[]): AuctionResult {
  // Same as first-price in expectation
  return firstPriceAuction(bidders);
}

export type AuctionType = 'first-price' | 'second-price' | 'english' | 'dutch';

const AUCTION_FNS: Record<AuctionType, (bidders: Bidder[]) => AuctionResult> = {
  'first-price': firstPriceAuction,
  'second-price': secondPriceAuction,
  'english': englishAuction,
  'dutch': dutchAuction,
};

/**
 * Run many auctions and return revenue statistics.
 */
export function runAuctionTrials(
  auctionType: AuctionType,
  numBidders: number,
  trials: number,
  maxVal: number = 100
): { revenues: number[]; mean: number; stdDev: number } {
  const revenues: number[] = [];

  for (let i = 0; i < trials; i++) {
    const bidders = generateBidders(numBidders, maxVal);
    const result = AUCTION_FNS[auctionType](bidders);
    revenues.push(result.revenue);
  }

  const mean = revenues.reduce((a, b) => a + b, 0) / revenues.length;
  const variance = revenues.reduce((sum, r) => sum + (r - mean) ** 2, 0) / revenues.length;
  const stdDev = Math.sqrt(variance);

  return { revenues, mean, stdDev };
}
