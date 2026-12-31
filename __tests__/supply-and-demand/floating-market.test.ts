import { Flotilla, overlap } from '@/components/SupplyAndDemand/Room/flotilla';
import { ABREAST } from '@/components/SupplyAndDemand/Room/shapes';
import { describe, expect, it } from 'vitest';
import { crossing, dimes, fleet, gainOf, haggle, lottery, TOP_PRICE, underCap, type Boats, type Deal } from '@/lib/supply-and-demand/floating-market';
import { discreteMaxSurplus, discreteSurplus, mulberry32 } from '@/lib/supply-and-demand/markets';

/** The best total gain of all matchings, by trying each: buyer i takes a free seller or nobody */
function bestMatching({ values, costs }: Boats): number {
  const memo = new Map<number, number>();
  const from = (i: number, taken: number): number => {
    if (i === values.length) return 0;
    const key = taken * 32 + i;
    const had = memo.get(key);
    if (had !== undefined) return had;
    let best = from(i + 1, taken);
    costs.forEach((c, j) => { if (!(taken & (1 << j))) best = Math.max(best, values[i] - c + from(i + 1, taken | (1 << j))); });
    memo.set(key, best);
    return best;
  };
  return from(0, 0);
}

const SHIFTS = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;

const fair = (boats: Boats, deals: Deal[], cap = Infinity) => {
  expect(new Set(deals.map((d) => d.buyer)).size).toBe(deals.length);
  expect(new Set(deals.map((d) => d.seller)).size).toBe(deals.length);
  for (const d of deals) {
    expect(d.price).toBeLessThanOrEqual(Math.min(boats.values[d.buyer], cap));
    expect(d.price).toBeGreaterThanOrEqual(boats.costs[d.seller]);
  }
};

describe('the floating market', () => {
  it('stands in order, and stays on the chart however far the lines are moved', () => {
    for (const small of [false, true]) for (const more of SHIFTS) for (const dearer of SHIFTS) {
      const { values, costs } = fleet(small, more, dearer);
      expect(values).toEqual([...values].sort((a, b) => b - a));
      expect(costs).toEqual([...costs].sort((a, b) => a - b));
      expect(Math.min(...values, ...costs)).toBeGreaterThan(0);
      expect(Math.max(...values, ...costs)).toBeLessThan(TOP_PRICE);
    }
  });

  it('crosses after nine baskets, between $6.00 and $6.60', () => {
    // Pair 9 is 6.7 against 5.9 and pair 10 is 6.0 against 6.6
    expect(crossing(fleet(false))).toMatchObject({ q: 9, low: 6, high: 6.6 });
    expect(crossing(fleet(true))).toMatchObject({ q: 5, low: 5.8, high: 6.7 });
    expect(crossing({ values: [2, 1], costs: [3, 4] })).toBeNull();
  });

  it('has exactly the willing traders at every price in the range, and not outside it', () => {
    for (const small of [false, true]) for (const dearer of SHIFTS) {
      const boats = fleet(small, 0, dearer);
      const c = crossing(boats)!;
      const willing = (p: number) => [boats.values.filter((v) => v >= p).length, boats.costs.filter((x) => x <= p).length];
      const inside = (c.low + c.high) / 2;
      if (c.high - c.low > 0.05) expect(willing(inside)).toEqual([c.q, c.q]);
      const below = willing(c.low - 0.05);
      const above = willing(c.high + 0.05);
      expect(below[0]).toBeGreaterThan(below[1]);
      expect(above[1]).toBeGreaterThan(above[0]);
    }
  });

  it('gains as much at the crossing as the best of all matchings', () => {
    for (const [more, dearer] of [[0, 0], [0, 2], [-1.5, 1], [2, -2]]) {
      const boats = fleet(true, more, dearer);
      expect(crossing(boats)!.gain).toBeCloseTo(bestMatching(boats), 9);
    }
    // The large fleet is too many to try, so it is held against the module's own sums
    const boats = fleet(false);
    const { gain, price } = crossing(boats)!;
    const split = discreteSurplus(boats.values, boats.costs, price);
    expect(gain).toBeCloseTo(discreteMaxSurplus(boats.values, boats.costs), 9);
    expect(gain).toBeCloseTo(split.consumerSurplus + split.producerSurplus, 9);
  });

  it('raises the price and sells fewer when sellers need more', () => {
    for (const small of [false, true]) {
      const [usual, poor] = [crossing(fleet(small))!, crossing(fleet(small, 0, 2))!];
      expect(poor.low).toBeGreaterThan(usual.high);
      expect(poor.q).toBeLessThan(usual.q);
    }
  });
});

describe('the haggling', () => {
  it('never strikes a deal outside either limit, and leaves no worthwhile deal undone', () => {
    for (const small of [false, true]) for (const [more, dearer] of [[0, 0], [2, -2], [-2, 2], [0, 2]]) {
      const boats = fleet(small, more, dearer);
      for (const seed of SEEDS.slice(0, 100)) {
        const deals = haggle(boats, mulberry32(seed));
        fair(boats, deals);
        const left = Math.max(...boats.values.filter((_, i) => !deals.some((d) => d.buyer === i)));
        const spare = Math.min(...boats.costs.filter((_, j) => !deals.some((d) => d.seller === j)));
        expect(left).toBeLessThan(spare);
        expect(gainOf(boats, deals)).toBeLessThanOrEqual(crossing(boats)!.gain + 1e-9);
      }
    }
  });

  it('draws closer to the crossing over 400 mornings, though the first deal can be anywhere', () => {
    const boats = fleet(false);
    const { q, price, gain } = crossing(boats)!;
    const mornings = SEEDS.map((seed) => haggle(boats, mulberry32(seed)));
    const off = (k: number) => mean(mornings.map((m) => Math.abs(m[k].price - price)));
    expect(off(0)).toBeGreaterThan(1);
    expect(off(q - 1)).toBeLessThan(0.45);
    expect(off(q - 1)).toBeLessThan(off(4));
    expect(off(4)).toBeLessThan(off(0));
    // The later half of a morning averages within 50 cents of the crossing about nine times in ten
    const late = mornings.map((m) => mean(m.slice(m.length >> 1).map((d) => d.price)));
    expect(late.filter((p) => Math.abs(p - price) < 0.5).length / SEEDS.length).toBeGreaterThan(0.85);
    const share = mean(mornings.map((m) => gainOf(boats, m) / gain));
    expect(share).toBeGreaterThan(0.93);
    expect(share).toBeLessThan(1);
    // Some mornings sell more baskets than the crossing, never fewer
    const counts = mornings.map((m) => m.length);
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(q);
    expect(Math.max(...counts)).toBeGreaterThan(q);
  });

  it('follows the crossing when the lines move, from the very same seeds', () => {
    const late = (boats: Boats) => mean(SEEDS.map((s) => { const m = haggle(boats, mulberry32(s)); return m[Math.min(m.length, crossing(boats)!.q) - 1].price; }));
    for (const [more, dearer] of [[0, 2], [2, 0], [-2, 0], [0, -2]]) {
      const boats = fleet(false, more, dearer);
      expect(Math.abs(late(boats) - crossing(boats)!.price)).toBeLessThan(0.5);
    }
  });
});

describe('a price cap', () => {
  it('leaves buyers without a basket when it is below the crossing', () => {
    const boats = fleet(false);
    // At $4.50, values down to 4.7 are 13 buyers and costs up to 3.9 are 5 sellers
    expect(underCap(boats, 4.5)).toEqual({ wanted: 13, offered: 5, short: 8 });
    expect(underCap(boats, 8).short).toBe(0);
  });

  it('is kept by the haggling and by the lottery, which sell every basket on offer', () => {
    for (const small of [false, true]) {
      const boats = fleet(small);
      const { offered } = underCap(boats, 4.5);
      for (const seed of SEEDS.slice(0, 60)) {
        for (const deals of [haggle(boats, mulberry32(seed), 4.5), lottery(boats, 4.5, mulberry32(seed))]) {
          fair(boats, deals, 4.5);
          expect(deals.length).toBe(offered);
          expect(gainOf(boats, deals)).toBeLessThan(crossing(boats)!.gain);
        }
      }
    }
  });

  it('keeps to ten-cent steps', () => {
    for (const d of haggle(fleet(false), mulberry32(3))) expect(dimes(d.price)).toBe(d.price);
  });
});

describe('the boats of the opening picture', () => {
  it('hardly ever touch while they meet, part and line up, and not at all once they are in line', () => {
    for (const run of [1]) {
      const each = 18, size = 1.15;
      const homes = [-1, 1].flatMap((side) => Array.from({ length: each }, (_, k): [number, number] => {
        // Two boats in one column lie side by side at the closest, as in the room
        const half = 2.6 - 0.32 * k;
        return [k + 0.5 - each / 2, side * (half < 0 ? Math.min(half, -ABREAST * size) : Math.max(half, ABREAST * size))];
      }));
      const fleetOf = new Flotilla(each, size, { left: -8.7, right: 8.7, back: -3.6, front: 3.6 }, mulberry32(run), homes);
      const deepest = () => Math.max(...fleetOf.boats.flatMap((a, i) => fleetOf.boats.slice(0, i).map((b) => overlap(a.x, a.z, a.heading, b.x, b.z, b.heading, size))));
      let [worst, touching, looks] = [0, 0, 0];
      const row = (seconds: number) => { for (let k = 0; k < seconds * 30; k++) { fleetOf.step(1 / 30, 0.6); const deep = deepest(); worst = Math.max(worst, deep); looks++; if (deep > 0.03) touching++; } };
      row(3);
      for (let k = 0; k < 8; k++) { fleetOf.meet(k, each + ((k * 5) % each), 3.8); row(1); }
      row(4);
      for (let k = 0; k < 8; k++) fleetOf.part(k, each + ((k * 5) % each));
      row(4);
      fleetOf.line(homes, 5);
      row(8);
      // In units in which a hull is 0.37 wide
      expect(worst).toBeLessThan(0.18);
      expect(touching / looks).toBeLessThan(0.05);
      expect(deepest()).toBeLessThan(0.01);
      fleetOf.boats.forEach((b, i) => expect(Math.hypot(b.x - homes[i][0], b.z - homes[i][1])).toBeLessThan(0.12));
    }
  });
});
