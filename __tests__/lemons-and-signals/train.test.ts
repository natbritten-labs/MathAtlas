import { describe, expect, it } from 'vitest';
import { ALL_ALIKE, ALL_SORTED, choice, cutoff, inferred, LONGEST, STRENGTHS } from '@/lib/lemons-and-signals/flock';
import { displayCost, displaySchedule, leastCostSeparating, poolingMax } from '@/lib/lemons-and-signals/signaling';
import { backScales, bandColour, bandwidth, longFeathers, matching, peakWavelength, PITCH, RANKS, VANE, ZONES, zoneAt } from '@/lib/lemons-and-signals/train';

const lesson = { lo: 1, hi: 2, gamma: 1 };
const COSTS = [0.1, 0.3, 0.5, 0.65, 0.9, 1.2, 1.4, 1.5, 1.8, 2.2];
const grid = Array.from({ length: 401 }, (_, i) => 1 + i / 400);

/** The best train for a bird, found by trying them all */
function bestTrain(strength: number, fullCost: number) {
  let best = { train: 0, gain: -Infinity };
  for (let i = 0; i <= 30000; i++) {
    const train = (LONGEST * i) / 30000;
    const gain = inferred(train, fullCost) - ((fullCost / LONGEST) * train) / strength;
    if (gain > best.gain + 1e-12) best = { train, gain };
  }
  return best;
}

describe('the flock', () => {
  it('has the trains and costs of the lesson at the lesson’s price', () => {
    expect(LONGEST).toBe(1.5);
    for (const t of STRENGTHS) {
      expect(choice(t, 1.5).train).toBeCloseTo(displaySchedule(lesson, t), 12);
      expect(choice(t, 1.5).cost).toBeCloseTo(displayCost(lesson, t), 12);
    }
  });

  it('gives every bird the train that trying them all finds best', () => {
    for (const c of COSTS) for (const t of [...STRENGTHS, 1.03, 1.29, 1.71, 1.97]) {
      const said = choice(t, c);
      const found = bestTrain(t, c);
      expect(said.seen - said.cost).toBeGreaterThan(found.gain - 1e-6);
      if (Math.abs(t - cutoff(c)) > 1e-6 && !(t === 1 && c === ALL_ALIKE)) expect(Math.abs(found.train - said.train)).toBeLessThan(0.012);
    }
  });

  it('has onlookers who are right on average about every train', () => {
    for (const c of COSTS) {
      const together = grid.filter((t) => choice(t, c).alike);
      if (together.length > 1) expect(choice(together[together.length - 1], c).seen).toBeCloseTo(together.reduce((a, b) => a + b, 0) / together.length, 2);
      for (const t of grid) {
        const { train, seen, alike } = choice(t, c);
        expect(inferred(train, c)).toBeCloseTo(seen, 9);
        if (!alike) expect(seen).toBe(t);
      }
    }
  });

  it('sorts everyone from one threshold up, and nobody from the other down', () => {
    const kinds = (c: number) => new Set(grid.map((t) => choice(t, c).train.toFixed(9))).size;
    expect([ALL_ALIKE, ALL_SORTED]).toEqual([0.5, 1.5]);
    expect(kinds(ALL_SORTED)).toBe(grid.length);
    expect(kinds(ALL_SORTED - 0.02)).toBeLessThan(grid.length);
    expect(kinds(ALL_ALIKE + 0.02)).toBeGreaterThan(1);
    expect(kinds(ALL_ALIKE)).toBe(1);
    // The cut-off bird does equally well either way
    for (const c of [0.65, 0.9, 1.2]) {
      const t = cutoff(c);
      expect(t - displaySchedule(lesson, t) / (c / LONGEST) * (c / LONGEST) / t).toBeCloseTo((t + 2) / 2 - c / t, 12);
    }
  });

  it('agrees with the two-type model of the module', () => {
    // All pool on the longest train only if the weakest would rather do that than show none
    const two = (c: number) => ({ low: 1, high: 2, costLow: c / LONGEST, costHigh: c / LONGEST / 2, shareHigh: 0.5 });
    expect(poolingMax(two(ALL_ALIKE))).toBeCloseTo(LONGEST, 12);
    expect(poolingMax(two(ALL_ALIKE + 0.1))).toBeLessThan(LONGEST);
    // A longest train proves the strongest from the weakest down to a cost of 1, the whole gap between them
    expect(leastCostSeparating(two(1))).toBeCloseTo(LONGEST, 12);
  });
});

describe('the train', () => {
  const eyes = longFeathers().filter((f) => f.kind === 'eye');
  const at = eyes.map((f) => [Math.sin(f.angle) * f.reach, Math.cos(f.angle) * f.reach]);
  const near = at.map(([x, y], i) => Math.min(...at.map(([u, v], j) => (i === j ? Infinity : Math.hypot(u - x, v - y)))));

  it('has as many eyes and long feathers as real trains', () => {
    expect(eyes.length).toBeGreaterThanOrEqual(150);
    expect(eyes.length).toBeLessThanOrEqual(170);
    const tails = longFeathers().length - eyes.length;
    expect(tails).toBeGreaterThanOrEqual(24);
    expect(tails).toBeLessThanOrEqual(45);
  });

  it('keeps the closed eyes apart', () => {
    for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) {
      expect(Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1])).toBeGreaterThan(VANE * (eyes[i].size + eyes[j].size));
    }
  });

  it('spreads them evenly for their distance from the middle', () => {
    // The nearest neighbour is always about the same part of the distance away
    const part = near.map((d, i) => d / eyes[i].reach);
    expect(Math.max(...part) / Math.min(...part)).toBeLessThan(1.2);
    // Sectors of equal shape hold nearly equal numbers of eyes
    const inner = Math.min(...eyes.map((f) => f.reach));
    const count = Array.from({ length: 4 }, () => [0, 0]);
    for (const f of eyes) count[Math.min(3, Math.floor(((f.angle + 1.8) / 3.6) * 4))][Math.log(f.reach / inner) / -Math.log(inner) < 0.5 ? 0 : 1]++;
    for (const n of count.flat()) expect(Math.abs(n - eyes.length / 8)).toBeLessThan(3.6);
  });

  it('puts them on two mirrored families of logarithmic spirals', () => {
    for (const side of [-1, 1]) {
      const from = eyes.filter((f) => f.rank === 0 && Math.abs(f.angle) < 0.9);
      expect(from.length).toBeGreaterThan(8);
      for (const f of from) for (let k = 1; k < RANKS; k++) {
        const next = eyes.filter((g) => g.rank === k && Math.abs(g.angle - f.angle - (side * k * PITCH) / 2) < 1e-9);
        expect(next).toHaveLength(1);
        expect(Math.log(f.reach / next[0].reach) / k).toBeCloseTo((PITCH * Math.sqrt(3)) / 2, 9);
      }
    }
  });

  it('carries the same spirals on in the scales of the back', () => {
    const [first] = backScales();
    expect(first.rank).toBe(RANKS);
    expect(first.reach / eyes[eyes.length - 1].reach).toBeCloseTo(Math.exp((-PITCH * Math.sqrt(3)) / 2), 9);
  });
});

describe('the colour', () => {
  it('is Bragg’s law when light leaves as it came', () => {
    for (const s of [0, 0.3, 0.8]) {
      const inside = Math.asin(s / 1.7);
      expect(peakWavelength(150, s, s)).toBeCloseTo(2 * 1.7 * 150 * Math.cos(inside), 9);
    }
  });

  it('gives the measured spacings the colours of the barbules they were measured in', () => {
    const peak = (a: number) => peakWavelength(a, 0, 0);
    expect(peak(140)).toBeGreaterThan(450); expect(peak(140)).toBeLessThan(490);   // blue
    expect(peak(150)).toBeGreaterThan(495); expect(peak(150)).toBeLessThan(560);   // green
    expect(peak(165)).toBeGreaterThan(555); expect(peak(165)).toBeLessThan(590);   // yellow
  });

  it('moves towards violet as the light moves aside', () => {
    let last = Infinity;
    for (let s = 0; s <= 1; s += 0.1) { const l = peakWavelength(150, s, 0.1); expect(l).toBeLessThan(last); last = l; }
  });

  it('turns wavelengths into the right colours', () => {
    const [r, g, b] = [bandColour(625, 26), bandColour(530, 26), bandColour(455, 26)];
    expect(r[0]).toBeGreaterThan(3 * Math.max(r[1], r[2]));
    expect(g[1]).toBeGreaterThan(3 * Math.max(g[0], g[2]));
    expect(b[2]).toBeGreaterThan(3 * Math.max(b[0], b[1]));
    // The fitted functions against the published CIE 1931 table
    for (const [nm, x, y, z] of [[450, 0.3362, 0.038, 1.7721], [500, 0.0049, 0.323, 0.272], [550, 0.4334, 0.995, 0.0087], [600, 1.0622, 0.631, 0.0008]]) {
      matching(nm).forEach((v, i) => expect(Math.abs(v - [x, y, z][i])).toBeLessThan(0.035));
    }
    expect(bandwidth(184)).toBeGreaterThan(bandwidth(150));
  });

  it('lays the parts of an eye inside one another', () => {
    ZONES.forEach((z, i) => {
      if (i) { const out = ZONES[i - 1]; for (let a = 0; a < 6.3; a += 0.1) { const [x, y] = [z.w * Math.cos(a), z.y + z.h * Math.sin(a)]; expect(Math.hypot(x / out.w, (y - out.y) / out.h)).toBeLessThan(1); } }
      expect(Math.hypot(z.w, 0)).toBeLessThanOrEqual(VANE);
    });
    expect(zoneAt(0, 0)?.name).toBe('dark heart');
    expect(zoneAt(0, -0.24)?.name).toBe('turquoise ring');
    expect(zoneAt(0, 0.45)?.name).toBe('bronze ring');
    expect(zoneAt(0.9, 0)).toBeNull();
  });
});
