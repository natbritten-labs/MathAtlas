import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import { stepGas } from '@/lib/thermo/gas';
import {
  AGE_OF_UNIVERSE,
  AIR_DENSITY,
  ALL_HANDS,
  COUNTED_LIMIT,
  CROWD,
  HANDS,
  advanceHalves,
  arrangementOf,
  arrangementsByCount,
  bigsFit,
  bigsTouch,
  binomial,
  bitCount,
  classifyHand,
  countText,
  countedWidth,
  createBlocks,
  createCrowd,
  createHalvesGas,
  createShuffle,
  crowdIsLegal,
  deal,
  deviationRate,
  durationText,
  energySplits,
  expectedOrder,
  freePlaces,
  gainFactor,
  handKey,
  hop,
  largestSeen,
  logBinomial,
  logErfc,
  logFactorial,
  logFreeMess,
  logHalves,
  logOmega,
  logRowMess,
  logTail,
  logWait,
  oddsText,
  orderOf,
  peakShape,
  randomMess,
  randomSharing,
  relaxationMoves,
  rowCounts,
  sharings,
  shuffle,
  shuffledScatter,
  stepCrowd,
  stirling,
  stirlingError,
  touchChance,
  type Blocks,
  type ShuffleKind,
} from '@/lib/thermo/counting';

vi.setConfig({ testTimeout: 30_000 });

const sum = (values: ArrayLike<number>) => Array.from(values).reduce((a, b) => a + b, 0);
/** ln Σ exp. */
const logSum = (values: ArrayLike<number>) => {
  const top = Math.max(...Array.from(values));
  return top + Math.log(Array.from(values).reduce((a, b) => a + Math.exp(b - top), 0));
};

describe('factorials and binomials', () => {
  it('agrees with products for small numbers and joins smoothly to the series', () => {
    let product = 1;
    for (let n = 1; n <= 170; n++) {
      product *= n;
      expect(logFactorial(n)).toBeCloseTo(Math.log(product), 9);
    }
    expect(logFactorial(257) - logFactorial(256)).toBeCloseTo(Math.log(257), 10);
    expect(logFactorial(-1)).toBeNaN();
  });

  it('gives binomials exactly and in logs', () => {
    expect(binomial(12, 6)).toBe(924);
    expect(binomial(50, 25)).toBe(126410606437752);
    expect(binomial(5, 6)).toBe(0);
    expect(logBinomial(5, -1)).toBe(-Infinity);
    for (const [n, k] of [[10, 3], [50, 25], [300, 2], [52, 5]]) {
      expect(logBinomial(n, k)).toBeCloseTo(Math.log(binomial(n, k)), 9);
    }
    expect(logBinomial(1e24, 1)).toBeCloseTo(Math.log(1e24), 12);
  });

  it('is enumerated by the arrangements themselves', () => {
    for (let n = 1; n <= 12; n++) {
      const groups = arrangementsByCount(n);
      groups.forEach((group, k) => {
        expect(group.length).toBe(binomial(n, k));
        expect(group.every((mask) => bitCount(mask) === k)).toBe(true);
      });
      expect(sum(groups.map((g) => g.length))).toBe(2 ** n);
    }
  });

  it('is approximated by Stirling within the known bounds', () => {
    for (let n = 1; n <= 1000; n = Math.ceil(n * 1.3)) {
      const exact = logFactorial(n);
      // 1/(12n + 1) < ln n! − the second form < 1/12n (Robbins).
      const rest = exact - stirling(n, 1);
      expect(rest).toBeGreaterThan(1 / (12 * n + 1) - 1e-11);
      expect(rest).toBeLessThan(1 / (12 * n) + 1e-11);
      expect(Math.abs(exact - stirling(n, 2))).toBeLessThan(1 / (360 * n ** 3) + 1e-11);
      expect(exact - stirling(n)).toBeGreaterThan(0);
    }
    for (const n of [2, 5, 12, 13, 14, 40]) {
      for (const terms of [0, 1, 2] as const) {
        expect(Math.abs(stirlingError(n, terms) - (logFactorial(n) - stirling(n, terms)))).toBeLessThan(1e-12 * n * Math.log(n) + 1e-12);
      }
    }
    expect(stirlingError(1e20, 2)).toBeLessThan(0);
    expect((logFactorial(100) - stirling(100)) / logFactorial(100)).toBeCloseTo(0.00886, 4);
    expect((logFactorial(1e23) - stirling(1e23)) / logFactorial(1e23)).toBeLessThan(1e-15);
  });
});

describe('numbers as text', () => {
  it('writes counts so that they can be read', () => {
    expect(countText(Math.log10(4096))).toBe('4,096');
    expect(countText(Math.log10(64))).toBe('64');
    expect(countText(100 * Math.log10(2))).toBe('1.27 × 10^{30}');
    expect(countText(Math.log10(9.999e8))).toBe('1.00 × 10^{9}');
    expect(countText(Math.log10(2_598_960))).toBe('2,598,960');
    expect(countText(24)).toBe('10^{24}');
    expect(countText(Math.log10(2.5e-7))).toBe('2.50 × 10^{−7}');
    expect(countText(3_010_300)).toBe('10^{3,010,300}');
    expect(countText(1e22 * Math.log10(2))).toBe('10^{3.01 × 10²¹}');
    expect(countText(-Infinity)).toBe('0');
    expect(countText(-3)).toBe('10^{−3}');
    expect(countText(NaN)).toBe('—');
  });

  it('writes odds', () => {
    expect(oddsText(Math.log10(0.375))).toBe('37.5%');
    expect(oddsText(-4 * Math.log10(2))).toBe('1 in 16');
    expect(oddsText(-100 * Math.log10(2))).toBe('1 in 1.27 × 10^{30}');
    expect(oddsText(0)).toBe('certain');
    expect(oddsText(-Infinity)).toBe('impossible');
  });

  it('writes waits, from nanoseconds to beyond the age of the universe', () => {
    expect(durationText(Math.log10(5))).toBe('5 s');
    expect(durationText(-9)).toBe('10^{−9} s');
    expect(durationText(Math.log10(300))).toBe('5 minutes');
    expect(durationText(Math.log10(86_400 * 10))).toBe('10 days');
    expect(durationText(logWait(100, 1e9))).toBe('4.02 × 10^{13} years');
    expect(largestSeen(1e9)).toBe(Math.floor(Math.log2(1e9 * AGE_OF_UNIVERSE)));
    expect(logWait(largestSeen(1e9), 1e9)).toBeLessThan(Math.log10(AGE_OF_UNIVERSE));
    expect(logWait(largestSeen(1e9) + 1, 1e9)).toBeGreaterThan(Math.log10(AGE_OF_UNIVERSE));
    expect(AIR_DENSITY).toBeCloseTo(2.5035e25, -22);
  });
});

describe('a gas in two halves', () => {
  it('spends 1/16 of its looks with four discs on the left, and visits all 16 arrangements alike', () => {
    let hits = 0;
    let looks = 0;
    const visits = new Float64Array(16);
    const means: number[] = [];
    for (let seed = 1; seed <= 8; seed++) {
      const h = createHalvesGas(4, seed);
      advanceHalves(h, 1500);
      expect(h.looks).toBe(sum(h.visits));
      expect(sum(h.counts)).toBe(h.looks);
      hits += h.visits[15];
      looks += h.looks;
      means.push(h.allLeft.mean);
      h.visits.forEach((v, i) => (visits[i] += v));
    }
    const error = Math.sqrt(sum(means.map((m) => (m - hits / looks) ** 2)) / 7 / 8);
    expect(error).toBeLessThan(0.006);
    expect(Math.abs(hits / looks - 1 / 16)).toBeLessThan(Math.max(4 * error, 0.004));
    for (const v of visits) expect(Math.abs(v / looks - 1 / 16)).toBeLessThan(0.015);
  });

  it('keeps to time however it is advanced', () => {
    const h = createHalvesGas(3, 2);
    const start = h.gas.t;
    for (let i = 0; i < 70; i++) advanceHalves(h, 0.1);
    expect(h.gas.t - start).toBeCloseTo(7, 9);
    expect(h.looks).toBeGreaterThanOrEqual(6);
    stepGas(h.gas, 0);
    expect(arrangementOf(h.gas)).toBeLessThan(8);
  });
});

describe('how the odds fall with size', () => {
  it('has the right rate of fall', () => {
    expect(deviationRate(1)).toBeCloseTo(Math.LN2, 14);
    expect(deviationRate(0)).toBe(0);
    expect(deviationRate(1.5)).toBe(Infinity);
    expect(deviationRate(1e-9) / 5e-19).toBeCloseTo(1, 12);
    expect(deviationRate(0.0199999)).toBeCloseTo(deviationRate(0.0200001), 7);
    // ½(1 + δ) of n, in logs: −ln of the exact count, per particle.
    expect(-logHalves(1e5, 7e4) / 1e5).toBeCloseTo(deviationRate(0.4), 3);
  });

  it('computes erfc in logs', () => {
    expect(logErfc(0)).toBeCloseTo(0, 14);
    expect(Math.exp(logErfc(0.5))).toBeCloseTo(0.4795001222, 9);
    expect(Math.exp(logErfc(1.999999))).toBeCloseTo(Math.exp(logErfc(2)), 6);
    expect(Math.exp(logErfc(3)) / 2.209049699858544e-5).toBeCloseTo(1, 9);
    expect(logErfc(1e12)).toBeCloseTo(-1e24, -10);
  });

  it('has exact tails, joining the large-N formula', () => {
    // 10 tosses, 8 or more either way: 2 × (45 + 10 + 1) / 1024.
    expect(10 ** logTail(10, 0.6)).toBeCloseTo(112 / 1024, 12);
    expect(10 ** logTail(10, 1)).toBeCloseTo(2 / 1024, 14);
    expect(logTail(10, 0)).toBe(0);
    expect(logTail(100, 1)).toBeCloseTo(-99 * Math.log10(2), 9);
    expect(logTail(1e24, 1)).toBeCloseTo(-1e24 * Math.log10(2), -10);
    for (const delta of [1e-3, 3e-3, 1e-2, 0.1]) {
      const n = COUNTED_LIMIT;
      const formula = logErfc(Math.sqrt(n * deviationRate(delta))) / Math.LN10;
      // The sum steps in whole particles, which matters a little when the odds fall steeply.
      expect(Math.abs(logTail(n, delta) - formula)).toBeLessThan(0.01 + 0.4 * delta);
    }
    // Monotone in both directions, and never a probability above one.
    for (let e = 1; e < 24; e += 0.5) {
      const n = 2 * Math.round(10 ** e / 2);
      let last = 0;
      for (let d = -12; d <= 0; d += 0.25) {
        const t = logTail(n, 10 ** d);
        expect(Number.isNaN(t)).toBe(false);
        expect(t).toBeLessThanOrEqual(last + 1e-9);
        last = t;
      }
    }
  });

  it('has a peak of the same shape at every size, joining at the change of formula', () => {
    expect(peakShape(4, 1)).toBeCloseTo(1 / 6, 12);
    expect(peakShape(4, 1.5)).toBe(0);
    for (const n of [10, 1000, 1002, 1e6, 1e28]) expect(peakShape(n, 0)).toBe(1);
    expect(peakShape(1000, 0.06)).toBeCloseTo(Math.exp(-1000 * deviationRate(0.06)), 2);
    for (const n of [1e4, 1e10, 1e28]) expect(peakShape(n, 1 / Math.sqrt(n))).toBeCloseTo(Math.exp(-0.5), 4);
  });

  it('has a width of one over root N', () => {
    for (const n of [2, 10, 100, 1e4, 1e6]) expect(countedWidth(n) * Math.sqrt(n)).toBeCloseTo(1, 6);
  });
});

describe('poker hands', () => {
  it('counts every one of the hands by dealing them all', () => {
    const counts = new Int32Array(10);
    const hand = new Uint8Array(5);
    for (let a = 0; a < 52; a++)
      for (let b = a + 1; b < 52; b++)
        for (let c = b + 1; c < 52; c++)
          for (let d = c + 1; d < 52; d++)
            for (let e = d + 1; e < 52; e++) {
              hand[0] = a;
              hand[1] = b;
              hand[2] = c;
              hand[3] = d;
              hand[4] = e;
              counts[classifyHand(hand)]++;
            }
    expect(Array.from(counts)).toEqual(HANDS.map((h) => h.count));
    expect(sum(counts)).toBe(ALL_HANDS);
    expect(ALL_HANDS).toBe(2_598_960);
  });

  it('deals fairly, and knows a hand again in another order', () => {
    const rng = makeRng(4);
    const deck = Uint8Array.from({ length: 52 }, (_, i) => i);
    let pairs = 0;
    for (let i = 0; i < 40_000; i++) {
      deal(deck, rng);
      if (classifyHand(deck) === 1) pairs++;
    }
    expect(pairs / 40_000).toBeCloseTo(HANDS[1].count / ALL_HANDS, 1);
    expect(new Set(deck).size).toBe(52);
    expect(handKey([1, 2, 3, 4, 5])).toBe(handKey([5, 3, 1, 2, 4]));
    expect(handKey([1, 2, 3, 4, 5])).not.toBe(handKey([1, 2, 3, 4, 6]));
  });
});

describe('sharing quanta', () => {
  it('has the stars-and-bars count', () => {
    for (let n = 1; n <= 5; n++) {
      for (let q = 0; q <= 6; q++) {
        const list = sharings(n, q);
        expect(list.length).toBe(Math.round(Math.exp(logOmega(n, q))));
        expect(new Set(list.map(String)).size).toBe(list.length);
        expect(list.every((s) => sum(s) === q && s.length === n)).toBe(true);
      }
    }
  });

  it('gains the stated factor with each quantum', () => {
    for (const [n, q] of [[1, 0], [1, 7], [40, 0], [300, 1000]]) {
      expect(logOmega(n, q + 1) - logOmega(n, q)).toBeCloseTo(Math.log(gainFactor(n, q)), 9);
    }
  });

  it('adds up over the splits to the count for one big block', () => {
    for (const [nA, nB, q] of [[1, 1, 1], [3, 3, 6], [300, 300, 1000], [1, 300, 500], [200, 20, 400]]) {
      const s = energySplits(nA, nB, q);
      expect(Math.abs(logSum(s.logAB) - s.logTotal)).toBeLessThan(1e-9);
      expect(sum(s.p)).toBeCloseTo(1, 9);
      const mean = s.p.reduce((a, p, k) => a + p * k, 0);
      const square = s.p.reduce((a, p, k) => a + p * (k - mean) ** 2, 0);
      expect(mean).toBeCloseTo(s.mean, 6);
      expect(Math.sqrt(square)).toBeCloseTo(s.deviation, 6);
    }
  });

  it('peaks where the two factors are equal, to one quantum', () => {
    for (const [nA, nB, q] of [[60, 40, 200], [200, 20, 400], [300, 10, 900]]) {
      const { peak } = energySplits(nA, nB, q);
      // One more quantum for A would not pay, and the last one did.
      expect(gainFactor(nA, peak)).toBeLessThanOrEqual(gainFactor(nB, q - peak - 1) * (1 + 1e-9));
      expect(gainFactor(nA, peak - 1)).toBeGreaterThanOrEqual(gainFactor(nB, q - peak) * (1 - 1e-9));
    }
  });

  it('approaches (eq/N)^N when there are many quanta to each oscillator', () => {
    const perOscillator = (n: number, each: number) => (logOmega(n, n * each) - n * Math.log(Math.E * each)) / n;
    expect(Math.abs(perOscillator(1e4, 1000))).toBeLessThan(2e-3);
    expect(Math.abs(perOscillator(1e4, 10))).toBeGreaterThan(0.04);
  });

  it('draws sharings at random with equal chances', () => {
    const rng = makeRng(9);
    const seen = new Map<string, number>();
    const draws = 30_000;
    for (let i = 0; i < draws; i++) {
      const key = String(randomSharing(3, 4, rng));
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    expect(seen.size).toBe(15);
    let chi = 0;
    for (const v of seen.values()) chi += (v - draws / 15) ** 2 / (draws / 15);
    expect(chi).toBeLessThan(36); // 14 degrees of freedom; chance of exceeding 36 about 0.001
    expect(sum(randomSharing(1, 7, rng))).toBe(7);
    expect(sum(randomSharing(300, 1000, rng))).toBe(1000);
  });

  it('hops with a doubly stochastic, symmetric rule on all the arrangements of a tiny case', () => {
    const n = 4;
    const q = 3;
    const states = sharings(n, q);
    const index = new Map(states.map((s, i) => [String(s), i]));
    // The same rule as hop(), taken over every choice of the two oscillators.
    const matrix = states.map((s) => {
      const row = new Float64Array(states.length);
      for (let from = 0; from < n; from++) {
        for (let pick = 0; pick < n - 1; pick++) {
          const choices = [from, pick];
          const b: Blocks = { nA: 2, quanta: Int32Array.from(s), inA: s[0] + s[1], q, tries: 0, uphill: 0, downhill: 0, level: 0 };
          hop(b, { uniform: () => 0, gaussian: () => 0, int: () => choices.shift() as number });
          expect(b.inA).toBe(b.quanta[0] + b.quanta[1]);
          row[index.get(String(b.quanta)) as number] += 1 / (n * (n - 1));
        }
      }
      return row;
    });
    for (let i = 0; i < states.length; i++) {
      expect(sum(matrix[i])).toBeCloseTo(1, 12);
      expect(sum(matrix.map((row) => row[i]))).toBeCloseTo(1, 12);
      for (let j = 0; j < states.length; j++) expect(matrix[i][j]).toBeCloseTo(matrix[j][i], 12);
    }
  });

  it('walks to the histogram of the products, conserving the quanta', () => {
    const rng = makeRng(3);
    const b = createBlocks(4, 6, 12, 0, rng);
    const { p } = energySplits(4, 6, 12);
    for (let i = 0; i < 5000; i++) hop(b, rng);
    const seen = new Float64Array(13);
    const samples = 20_000;
    for (let i = 0; i < samples; i++) {
      for (let k = 0; k < 250; k++) hop(b, rng); // long enough that successive samples are nearly independent
      seen[b.inA]++;
    }
    expect(sum(b.quanta)).toBe(12);
    expect(sum(b.quanta.subarray(0, 4))).toBe(b.inA);
    let chi = 0;
    let used = 0;
    for (let k = 0; k <= 12; k++) {
      const expected = p[k] * samples;
      if (expected < 8) continue;
      chi += (seen[k] - expected) ** 2 / expected;
      used++;
    }
    expect(used).toBeGreaterThan(8);
    expect(chi).toBeLessThan(38);
    expect(b.uphill / b.downhill).toBeGreaterThan(0.95);
    expect(b.uphill / b.downhill).toBeLessThan(1.05);
  });

  it('runs to the bulge from either end, and from a big cold block to which a small hot one is joined', () => {
    const rng = makeRng(8);
    const b = createBlocks(200, 20, 300, 100, rng);
    const { mean, deviation } = energySplits(200, 20, 400);
    expect(b.inA).toBeLessThan(mean);
    for (let i = 0; i < 60_000; i++) hop(b, rng);
    expect(Math.abs(b.inA - mean)).toBeLessThan(5 * deviation);
    expect(b.inA).toBeGreaterThan(300);
    expect(b.uphill).toBeGreaterThan(b.downhill);
  });
});

describe('shuffling', () => {
  const KINDS: ShuffleKind[] = ['cards', 'dye', 'coins'];

  it('begins in order and follows the exact average', () => {
    for (const kind of KINDS) {
      expect(orderOf(createShuffle(kind, 8))).toBe(1);
      expect(expectedOrder(kind, 8, 0)).toBeCloseTo(1, 12);
      const moves = Math.round(relaxationMoves(kind, 8));
      const rng = makeRng(17);
      const runs = 200;
      let total = 0;
      for (let r = 0; r < runs; r++) {
        const s = createShuffle(kind, 8);
        shuffle(s, moves, rng);
        total += orderOf(s);
        let home = 0;
        for (let i = 0; i < s.n; i++) {
          const here = kind === 'coins' || (kind === 'cards' ? i < 32 : i % 8 < 4);
          if (here) home += s.cells[i];
        }
        expect(s.home).toBe(home);
      }
      expect(Math.abs(total / runs - expectedOrder(kind, 8, moves))).toBeLessThan((5 * shuffledScatter(kind, 64)) / Math.sqrt(runs));
    }
  });

  it('ends with the predicted scatter', () => {
    for (const kind of KINDS) {
      const rng = makeRng(23);
      const s = createShuffle(kind, 8);
      const relax = Math.ceil(relaxationMoves(kind, 8));
      shuffle(s, 6 * relax, rng);
      let square = 0;
      const samples = 600;
      for (let i = 0; i < samples; i++) {
        shuffle(s, 2 * relax, rng);
        square += (orderOf(s) - 0.5) ** 2;
      }
      expect(Math.abs(Math.sqrt(square / samples) / shuffledScatter(kind, 64) - 1)).toBeLessThan(0.1);
      expect(expectedOrder(kind, 8, 1e9)).toBeCloseTo(0.5, 12);
    }
  });
});

describe('two messes', () => {
  it('draws boards with the right marks and counts them', () => {
    const rng = makeRng(2);
    const free = randomMess(20, 60, false, rng);
    const rows = randomMess(20, 60, true, rng);
    expect(sum(free)).toBe(60);
    expect(rowCounts(rows, 20)).toEqual(new Array(20).fill(3));
    expect(new Set(rowCounts(free, 20)).size).toBeGreaterThan(1);
    expect(logRowMess(20, 60)).toBeLessThan(logFreeMess(20, 60));
    // Two rows of two with one mark each: 4 boards of the C(4, 2) = 6.
    expect(Math.exp(logRowMess(2, 2))).toBeCloseTo(4, 10);
    expect(Math.exp(logFreeMess(2, 2))).toBeCloseTo(6, 10);
  });
});

describe('order from counting', () => {
  it('counts the places left by looking at each', () => {
    const c = createCrowd(1, 1);
    for (const [dx, dy] of [[4, 0], [4, 3], [0, 5], [5, 5], [12, 7], [20, 0], [6, 1], [8, 8]]) {
      expect(bigsFit(dx, dy)).toBe(true);
      c.x[0] = 0;
      c.y[0] = 0;
      c.x[1] = dx;
      c.y[1] = dy;
      let free = 0;
      for (let x = 0; x < CROWD.width; x++) {
        for (let y = 0; y < CROWD.height; y++) {
          c.x[2] = x;
          c.y[2] = y;
          if (crowdIsLegal(c)) free++;
        }
      }
      expect(free).toBe(freePlaces(dx, dy));
    }
    expect(bigsFit(3, 3)).toBe(false);
    expect(bigsFit(21, 2)).toBe(false);
    expect(bigsTouch(4, 2)).toBe(true);
    expect(bigsTouch(20, 1)).toBe(true);
    expect(bigsTouch(4, 4)).toBe(false);
    expect(bigsTouch(5, 0)).toBe(false);
  });

  it('touches more as the crowd grows, only because there are more arrangements that way', () => {
    let touching = 0;
    let all = 0;
    for (let dx = 0; dx < CROWD.width; dx++)
      for (let dy = 0; dy < CROWD.height; dy++) {
        if (!bigsFit(dx, dy)) continue;
        all++;
        if (bigsTouch(dx, dy)) touching++;
      }
    expect(touchChance(0)).toBeCloseTo(touching / all, 12);
    for (let n = 10; n <= 150; n += 10) expect(touchChance(n)).toBeGreaterThan(touchChance(n - 10));
    expect(touchChance(150)).toBeGreaterThan(0.8);
  });

  it('is walked through with equal chances', () => {
    for (const n of [0, 40]) {
      let touching = 0;
      let tries = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const c = createCrowd(n, seed);
        stepCrowd(c, 20_000);
        c.tries = 0;
        c.touching = 0;
        stepCrowd(c, 400_000);
        expect(crowdIsLegal(c)).toBe(true);
        touching += c.touching;
        tries += c.tries;
      }
      expect(Math.abs(touching / tries - touchChance(n))).toBeLessThan(0.03);
    }
  });
});
