import { describe, expect, it } from 'vitest';
import { drawLots, FEWEST, judge, longRun, LOTS, MOST, openingLot, planOf, sell, sellBed } from '@/lib/auctions-and-market-design/flower-hall';
import { OPENING } from '@/components/AuctionsAndMarketDesign/Room/words';
import { mean, mulberry32, stdev } from '@/lib/auctions-and-market-design/random';

/** Average gain from stopping the falling clock at `stop`, by playing it out against rivals with drawn values */
function gain(value: number, stop: number, rivals: number[][], n: number): number {
  let sum = 0;
  for (const r of rivals) if (r.every((v) => planOf('falling', v, n) <= stop)) sum += value - stop;
  return sum / rivals.length;
}

describe('the flower hall', () => {
  it('has rivals who stop the falling clock where nobody gains by doing otherwise', () => {
    for (const n of [2, 4, 9]) {
      const rand = mulberry32(100 + n);
      const rivals = Array.from({ length: 60_000 }, () => Array.from({ length: n - 1 }, rand));
      for (const value of [0.5, 0.85]) {
        let [best, most] = [0, -1];
        for (let stop = 0; stop <= value; stop += 0.005) {
          const g = gain(value, stop, rivals, n);
          if (g > most) [best, most] = [stop, g];
        }
        // The hill is flat at its top, so its height is a sharper test than its place
        expect(Math.abs(best - ((n - 1) / n) * value)).toBeLessThan(0.035);
        expect(gain(value, planOf('falling', value, n), rivals, n)).toBeGreaterThan(most - 0.0015);
      }
    }
  });

  it('opens with the sale its words describe', () => {
    const { price, winner } = sell('falling', openingLot());
    expect(openingLot()).toHaveLength(4);
    expect(Math.round(100 * price)).toBe(65);
    expect(OPENING.some(([, line]) => line.includes('stopped it at 65'))).toBe(true);
    expect(price).toBeCloseTo(0.75 * openingLot()[winner], 12);
  });

  it('sells to whoever values the flower most, at the price the rules say', () => {
    const lots = drawLots(mulberry32(5), 400);
    for (let n = FEWEST; n <= MOST; n++) for (const lot of lots) {
      const values = lot.slice(0, n);
      const [top, second] = [...values].sort((a, b) => b - a);
      for (const clock of ['falling', 'rising'] as const) expect(values[sell(clock, values).winner]).toBe(top);
      expect(sell('falling', values).price).toBeCloseTo((top * (n - 1)) / n, 12);
      expect(sell('rising', values).price).toBe(second);
    }
  });

  it('brings in the same on average either way, though single sales differ', () => {
    for (const n of [2, 4, 7, 12]) {
      const falling = sellBed('falling', drawLots(mulberry32(n), 20_000), n);
      const rising = sellBed('rising', drawLots(mulberry32(n + 50), 20_000), n);
      const [seF, seR] = [falling, rising].map((p) => stdev(p) / Math.sqrt(p.length));
      const exact = (n - 1) / (n + 1);
      expect(longRun(n)).toBeCloseTo(exact, 12);
      expect(Math.abs(mean(falling) - exact)).toBeLessThan(3.5 * seF);
      expect(Math.abs(mean(rising) - exact)).toBeLessThan(3.5 * seR);
      expect(Math.abs(mean(falling) - mean(rising))).toBeLessThan(3.5 * Math.hypot(seF, seR));
      // Spreads of the largest and the second largest of n uniform values
      const n2 = (n + 1) ** 2 * (n + 2);
      expect(stdev(falling)).toBeCloseTo(((n - 1) / n) * Math.sqrt(n / n2), 2);
      expect(stdev(rising)).toBeCloseTo(Math.sqrt((2 * (n - 1)) / n2), 2);
    }
  });

  it('never sells a flower for less when one more bidder comes in', () => {
    const lots = drawLots(mulberry32(9), LOTS);
    for (const clock of ['falling', 'rising'] as const) for (let n = FEWEST; n < MOST; n++) {
      const [fewer, more] = [sellBed(clock, lots, n), sellBed(clock, lots, n + 1)];
      fewer.forEach((p, i) => expect(more[i]).toBeGreaterThanOrEqual(p));
    }
  });

  it('judges the visitor by the rules of the clock', () => {
    // Three others; the strongest, at 0.8, would stop a falling clock at 0.6
    const others = [0.8, 0.3, 0.55];
    const early = judge('falling', 0.9, 0.7, others);
    expect(early).toMatchObject({ won: true, price: 0.7, rival: 0.8 });
    expect(early.profit).toBeCloseTo(0.2, 12);
    expect(early.best).toBeCloseTo(0.3, 12);
    expect(early.sensible).toBeCloseTo(0.675, 12);
    const late = judge('falling', 0.9, null, others);
    expect(late).toMatchObject({ won: false, profit: 0 });
    expect(late.price).toBeCloseTo(0.6, 12);
    expect(judge('falling', 0.5, 0.7, others).profit).toBeCloseTo(-0.2, 12);
    expect(judge('falling', 0.5, null, others).best).toBe(0);

    expect(judge('rising', 0.9, 0.9, others)).toMatchObject({ won: true, price: 0.8, sensible: 0.9 });
    expect(judge('rising', 0.7, null, others)).toMatchObject({ won: true, price: 0.8 });
    expect(judge('rising', 0.7, null, others).profit).toBeCloseTo(-0.1, 12);
    expect(judge('rising', 0.9, 0.5, others)).toMatchObject({ won: false, profit: 0 });
    // Leaving when the price reaches your value never does worse than any other plan
    const rand = mulberry32(77);
    for (let i = 0; i < 3000; i++) {
      const [mine, press] = [rand(), rand()];
      const rivals = [rand(), rand(), rand()];
      expect(judge('rising', mine, mine, rivals).profit).toBeGreaterThanOrEqual(judge('rising', mine, press, rivals).profit);
    }
  });
});
