import { describe, expect, it } from 'vitest';
import { FCC_AUCTIONS, FCC_AUCTION_1, FCC_AUCTION_1_NET_TOTAL, INCENTIVE_AUCTION, KIDNEY_PAIRED_DONATION } from '@/lib/auctions-and-market-design/data';

describe('published figures', () => {
  it('sums the Auction 1 winning bids to the FCC net total', () => {
    expect(FCC_AUCTION_1).toHaveLength(10);
    expect(FCC_AUCTION_1.reduce((s, l) => s + l.bid, 0)).toBe(FCC_AUCTION_1_NET_TOTAL);
    // gross = net + the $33.3 million pioneer's-preference charge for N-9
    const a1 = FCC_AUCTIONS.find((a) => a.auction === '1')!;
    expect(a1.gross - a1.net).toBe(33_300_000);
  });

  it('keeps net at or below gross, in date order', () => {
    for (const a of FCC_AUCTIONS) expect(a.net).toBeLessThanOrEqual(a.gross);
    const years = FCC_AUCTIONS.map((a) => a.year);
    expect(years).toEqual([...years].sort((x, y) => x - y));
    expect(FCC_AUCTIONS.find((a) => a.auction === '97')!.gross).toBe(44_899_451_600);
  });

  it('matches the incentive auction figures', () => {
    expect(INCENTIVE_AUCTION.goingOffAir + INCENTIVE_AUCTION.movingToHighVhf + INCENTIVE_AUCTION.movingToLowVhf).toBe(INCENTIVE_AUCTION.winningStations);
    expect(INCENTIVE_AUCTION.licensedMHz + 14).toBe(INCENTIVE_AUCTION.finalTargetMHz);
    // about $19.8 billion raised, $10.05 billion to broadcasters
    expect(INCENTIVE_AUCTION.forwardGross / 1e9).toBeCloseTo(19.8, 1);
    expect(INCENTIVE_AUCTION.reverseClearingCost / 1e9).toBeCloseTo(10.05, 2);
  });

  it('matches HRSA’s 18.6% rise in paired kidney donation', () => {
    const [y22, y23] = KIDNEY_PAIRED_DONATION;
    expect(y23.transplants / y22.transplants - 1).toBeCloseTo(0.186, 3);
  });
});
