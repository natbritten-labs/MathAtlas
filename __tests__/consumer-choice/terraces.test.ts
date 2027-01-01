import { describe, expect, it } from 'vitest';
import { bestBundle } from '@/lib/consumer-choice/choice';
import { demandCurve } from '@/lib/consumer-choice/paths';
import { mrs, utility } from '@/lib/consumer-choice/utility';
import { ANCHOR, bestPlace, BROAD, levelAt, placeOnLevel, TASTES, terraceAt, terraces, type Taste } from '@/lib/consumer-choice/terraces';

const KINDS = Object.keys(TASTES) as Taste[];
const BENDS = [-1, -0.9, -0.5, -0.1, 0, 0.1, 0.5, 0.9, 1];
const purse = (taste: Taste, px = 3, income = 60) => ({ income, px, pz: TASTES[taste].py / TASTES[taste].stride });

describe('the hill ranks baskets as the lessons do', () => {
  it.each(KINDS)('%s: the same order as the module’s utility', (taste) => {
    const { pref, stride, bend } = TASTES[taste];
    const baskets: [number, number][] = [];
    for (let x = 0.5; x < 20; x += 2.3) for (let y = 0.4; y < 12; y += 1.7) baskets.push([x, y]);
    for (const [x, y] of baskets) for (const [s, t] of baskets) {
      const gap = utility(pref, x, y) - utility(pref, s, t);
      const rise = levelAt(bend, x, y * stride) - levelAt(bend, s, t * stride);
      if (Math.abs(gap) > 1e-9) expect(Math.sign(rise)).toBe(Math.sign(gap));
      else expect(Math.abs(rise)).toBeLessThan(1e-9);
    }
  });

  it('gives equal amounts their own amount as level, whatever the taste', () => {
    for (const bend of BENDS) expect(levelAt(bend, 7, 7)).toBeCloseTo(7, 9);
  });

  it('turns from one taste to another without a jump', () => {
    for (const at of [-0.985, 0, 0.985]) for (const [x, z] of [[3, 9], [14, 2]]) {
      expect(Math.abs(levelAt(at + 1e-4, x, z) - levelAt(at - 1e-4, x, z))).toBeLessThan(0.16);
    }
  });
});

describe('the best basket', () => {
  it('is 10 cups and 5 books for $60 at $3 and $6', () => {
    const { x, z, level } = bestPlace(0, purse('books'));
    expect([x, z / TASTES.books.stride, level]).toEqual([expect.closeTo(10, 9), expect.closeTo(5, 9), expect.closeTo(10, 9)]);
  });

  it.each(KINDS)('%s: agrees with the lessons in real units', (taste) => {
    const { pref, py, stride, bend } = TASTES[taste];
    for (const px of [2, 3, 5]) {
      const ours = bestPlace(bend, purse(taste, px));
      const theirs = bestBundle(pref, { px, py, income: 60 });
      expect(ours.x).toBeCloseTo(theirs.x, 9);
      expect(ours.z / stride).toBeCloseTo(theirs.y, 9);
    }
  });

  it('gives milk drinkers one portion for each cup, at uneven prices too', () => {
    const at = bestPlace(TASTES.milk.bend, purse('milk', 4.65));
    expect(at.x).toBeCloseTo(60 / 7.65, 9);
    expect(at.z).toBeCloseTo(60 / 7.65, 9);
  });
  it('beats a fine search along the line, for every bend', () => {
    for (const bend of BENDS) for (const px of [2, 3, 4.5, 6]) {
      const p = { income: 60, px, pz: 3.3 };
      const best = bestPlace(bend, p);
      expect(px * best.x + p.pz * best.z).toBeCloseTo(60, 7);
      let found = 0;
      for (let i = 0; i <= 4000; i++) {
        const x = (60 / px) * (i / 4000);
        found = Math.max(found, levelAt(bend, x, (60 - px * x) / p.pz));
      }
      expect(found).toBeLessThanOrEqual(best.level + 1e-9);
      expect(found).toBeGreaterThan(best.level - 0.01);
    }
  });

  it('moves with the price as the demand curve says', () => {
    const prices = [2, 2.5, 3, 4, 5, 6];
    for (const taste of KINDS) {
      const { pref, py, bend } = TASTES[taste];
      for (const [px, cups] of demandCurve(pref, { px: 1, py, income: 60 }, prices)) {
        expect(bestPlace(bend, purse(taste, px)).x).toBeCloseTo(cups, 9);
      }
    }
  });
});

describe('the edge of a terrace at the best basket', () => {
  it('meets the line at one place only, where tastes are smooth', () => {
    for (const bend of [-0.5, 0, 0.5]) for (const px of [2.25, 3, 6]) {
      const have = purse('books', px);
      const best = bestPlace(bend, have);
      const [X, Z] = [have.income / have.px, have.income / have.pz];
      for (let t = 0; t <= 1; t += 0.01) {
        const gap = best.level - levelAt(bend, X * t, Z * (1 - t));
        if (Math.abs(X * t - best.x) > 0.05) expect(gap).toBeGreaterThan(1e-6);
        else expect(gap).toBeGreaterThan(-1e-9);
      }
    }
  });
  it('has the slope of the line for smooth tastes', () => {
    for (const bend of [-0.6, -0.2, 0, 0.3, 0.6]) for (const px of [2, 3, 5]) {
      const p = { income: 60, px, pz: 3 };
      const best = bestPlace(bend, p);
      const h = 1e-3;
      const [a, b] = [-h, h].map((d) => placeOnLevel(bend, best.level, best.x - best.z + d)!);
      expect(-(b[1] - a[1]) / (b[0] - a[0])).toBeCloseTo(px / p.pz, 4);
    }
    // and for books the lessons' own exchange rate says the same
    expect(mrs(TASTES.books.pref, 10, 5)).toBeCloseTo(3 / 6, 12);
  });

  it('is straight for tea and a corner for milk', () => {
    const tea = [-6, 0, 5].map((d) => placeOnLevel(1, 10, d)!);
    for (const [x, z] of tea) expect(x + z).toBeCloseTo(20, 9);
    expect(placeOnLevel(1, 10, 21)).toBeNull();
    for (const d of [0, 3, 30]) expect(placeOnLevel(-1, 10, d)![1]).toBeCloseTo(10, 9);
    for (const d of [0, -3, -30]) expect(placeOnLevel(-1, 10, d)![0]).toBeCloseTo(10, 9);
  });

  it('sends the tea buyer to one end of the line', () => {
    expect(bestPlace(1, purse('tea', 3)).z).toBe(0);
    expect(bestPlace(1, purse('tea', 5)).x).toBe(0);
  });
});

describe('the terraces', () => {
  it('always put an edge at the best level, and cover the hill once', () => {
    for (let best = 3; best < 16; best += 0.137) {
      const all = terraces(best, 24);
      expect(all.some((t) => Math.abs(t.from - best) < 1e-6 && Math.abs(t.to - best - BROAD) < 1e-9)).toBe(true);
      all.forEach((t, i) => {
        expect(t.to).toBeGreaterThan(t.from);
        if (i) expect(t.from).toBe(all[i - 1].to);
        const middle = terraceAt((t.from + t.to) / 2, best);
        expect(middle.from).toBeCloseTo(t.from, 6);
        expect(middle.to).toBeCloseTo(t.to, 9);
      });
    }
  });

  it('leave the ordinary ones alone at the starting prices', () => {
    expect(terraceAt(ANCHOR - 0.01, ANCHOR).to).toBeCloseTo(ANCHOR, 12);
    expect(terraceAt(ANCHOR + BROAD + 0.01, ANCHOR).from).toBeCloseTo(ANCHOR + BROAD, 12);
  });

  it('never cross: along any way across the hill a higher level lies further up', () => {
    for (const bend of BENDS) for (const across of [-15, -4, 0, 7, 18]) {
      let last = -1;
      for (const { from } of terraces(10, 24).slice(1)) {
        const place = placeOnLevel(bend, from, across);
        if (!place) continue;
        expect(place[0]).toBeGreaterThan(last);
        expect(levelAt(bend, ...place)).toBeCloseTo(from, 6);
        last = place[0];
      }
    }
  });
});
