import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import { powerLaw } from '@/lib/thermo/ising';
import { Averages } from '@/lib/thermo/criticality';
import {
  FRACTAL_DIMENSION,
  PILE_DENSITY,
  SITE_PC,
  SizeBins,
  TAU,
  THRESHOLDS,
  addGrain,
  borel,
  burnDown,
  burnStep,
  clustersOf,
  createPile,
  dropAndSettle,
  findSet,
  grainsOn,
  joinSets,
  lightFire,
  meanAvalanche,
  meanOutbreak,
  neverEnds,
  outbreak,
  poisson,
  randomField,
  spanningThreshold,
  toppleWave,
} from '@/lib/thermo/percolation';

vi.setConfig({ testTimeout: 30_000 });

const picture = (rows: string[]) => Float32Array.from(rows.join('').split('').map((c) => (c === '#' ? 0.1 : 0.9)));

describe('clusters', () => {
  it('joins sets and keeps their sizes', () => {
    const parent = new Int32Array(6).fill(-1);
    joinSets(parent, 0, 1);
    joinSets(parent, 2, 3);
    joinSets(parent, 1, 3);
    joinSets(parent, 0, 2);
    expect(findSet(parent, 0)).toBe(findSet(parent, 3));
    expect(parent[findSet(parent, 2)]).toBe(-4);
    expect(findSet(parent, 4)).not.toBe(findSet(parent, 5));
  });

  it('finds the clusters of a picture, and which one spans', () => {
    const u = picture(['##..#', '.#..#', '.#.#.', '.##..', '..#.#']);
    const c = clustersOf(u, 5, 0.5);
    expect(c.sizes).toEqual([7, 2, 1, 1]);
    expect(c.spans).toEqual([true, false, false, false]);
    expect(c.open).toBe(11);
    expect(c.label[0]).toBe(0);
    expect(c.label[2]).toBe(-1);
    // With the edges joined, the top right meets the top left and the bottom right.
    expect(clustersOf(u, 5, 0.5, true).sizes).toEqual([10, 1]);
  });

  it('has sizes that add up, none when closed and one when open', () => {
    const u = randomField(40, makeRng(4));
    for (const p of [0, 0.3, 0.6, 1]) {
      const c = clustersOf(u, 40, p);
      expect(c.sizes.reduce((a, b) => a + b, 0)).toBe(c.open);
      for (let k = 1; k < c.sizes.length; k++) expect(c.sizes[k]).toBeLessThanOrEqual(c.sizes[k - 1]);
    }
    expect(clustersOf(u, 40, 0).sizes).toEqual([]);
    expect(clustersOf(u, 40, 1).sizes).toEqual([1600]);
  });

  it('opens at the threshold it reports', () => {
    // The same random order by both routes: a field drawn as the threshold draws it.
    for (let seed = 1; seed <= 20; seed++) {
      const L = 24;
      const threshold = spanningThreshold('square-site', L, makeRng(seed));
      const rng = makeRng(seed);
      const u = Float64Array.from({ length: L * L }, () => Math.floor(rng.uniform() * 4294967296) / 4294967296);
      expect(clustersOf(u, L, threshold).spans.some(Boolean)).toBe(false);
      expect(clustersOf(u, L, threshold + 1e-9).spans.some(Boolean)).toBe(true);
    }
  });

  it('has its edge at 0.5927 for sites and ½ for bonds and the triangular lattice', () => {
    for (const kind of ['square-site', 'square-bond', 'triangular-site'] as const) {
      const rng = makeRng(17);
      const found = Array.from({ length: 1200 }, () => spanningThreshold(kind, 48, rng));
      const mean = found.reduce((a, b) => a + b, 0) / found.length;
      expect(Math.abs(mean - THRESHOLDS[kind])).toBeLessThan(0.005);
      const half = found.filter((v) => v < THRESHOLDS[kind]).length / found.length;
      expect(Math.abs(half - 0.5)).toBeLessThan(0.07);
    }
  });

  it('has an edge whose width shrinks as L^(−3/4)', () => {
    const sizes = [16, 32, 64];
    const widths = sizes.map((L) => {
      const rng = makeRng(L);
      const n = 1500;
      const found = Array.from({ length: n }, () => spanningThreshold('square-site', L, rng));
      const mean = found.reduce((a, b) => a + b, 0) / n;
      const sd = Math.sqrt(found.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
      return { value: sd, error: sd / Math.sqrt(2 * n) };
    });
    expect(Math.abs(powerLaw(sizes, widths).exponent.value + 0.75)).toBeLessThan(0.08);
  });

  it('has clusters numbering s^(−τ) at the edge', () => {
    const L = 256;
    const rng = makeRng(3);
    const bins = new SizeBins(L * L);
    for (let i = 0; i < 120; i++) {
      for (const s of clustersOf(randomField(L, rng), L, SITE_PC, true).sizes) bins.add(s);
      bins.sites += L * L;
    }
    const used = bins.density().filter((q) => q.s >= 64 && q.s <= 4000 && q.count >= 5);
    const { exponent } = powerLaw(used.map((q) => q.s), used);
    expect(Math.abs(exponent.value + TAU)).toBeLessThan(0.08);
  });

  it('has a largest cluster of dimension 91/48 at the edge, and 2 above it', () => {
    const slope = (p: number) => {
      const sizes = [32, 64, 128];
      const largest = sizes.map((L) => {
        const rng = makeRng(L);
        const a = new Averages(1);
        for (let i = 0; i < 300; i++) a.add([clustersOf(randomField(L, rng), L, p, true).sizes[0]]);
        return a.results()[0];
      });
      return powerLaw(sizes, largest).exponent.value;
    };
    expect(Math.abs(slope(SITE_PC) - FRACTAL_DIMENSION)).toBeLessThan(0.03);
    expect(Math.abs(slope(0.7) - 2)).toBeLessThan(0.01);
    expect(slope(0.5)).toBeLessThan(0.8);
  });

  it('sorts sizes into ranges that cover everything once', () => {
    const bins = new SizeBins(1000);
    for (let s = 1; s <= 1000; s++) bins.add(s);
    bins.sites = 1;
    for (let b = 0; b + 2 < bins.edges.length; b++) expect(bins.counts[b]).toBe(bins.edges[b + 1] - bins.edges[b]);
    expect(bins.counts.reduce((a, b) => a + b, 0)).toBe(1000);
    expect(bins.density()[3].value).toBeCloseTo(1, 12);
  });
});

describe('fire', () => {
  it('spreads a site a step, and reaches exactly the clusters it was lit in', () => {
    const L = 30;
    const u = randomField(L, makeRng(6));
    const p = 0.62;
    const c = clustersOf(u, L, p);
    const at = Array.from({ length: L * L }, (_, i) => i).find((i) => c.label[i] === 0) as number;
    const fire = lightFire(u, L, p, [at]);
    while (burnStep(fire, u, L, p));
    expect(fire.burnt).toBe(c.sizes[0]);
    for (let i = 0; i < L * L; i++) expect(fire.time[i] >= 0).toBe(c.label[i] === 0);
  });

  it('crosses a full forest in L − 1 steps, and finds nothing to burn in an empty one', () => {
    const u = randomField(20, makeRng(1));
    expect(burnDown(u, 20, 1)).toEqual({ steps: 19, burnt: 400, trees: 400 });
    expect(burnDown(u, 20, 0)).toEqual({ steps: 0, burnt: 0, trees: 0 });
  });

  it('burns longest near the edge', () => {
    const rng = makeRng(9);
    const mean = (p: number) => {
      let sum = 0;
      for (let i = 0; i < 40; i++) sum += burnDown(randomField(80, rng), 80, p).steps / 40;
      return sum;
    };
    const peak = mean(0.61);
    expect(peak).toBeGreaterThan(1.5 * mean(0.8));
    expect(peak).toBeGreaterThan(2 * mean(0.5));
  });
});

describe('branching', () => {
  it('draws Poisson numbers', () => {
    const rng = makeRng(2);
    let sum = 0;
    let squares = 0;
    for (let i = 0; i < 40_000; i++) {
      const k = poisson(1.3, rng);
      sum += k / 40_000;
      squares += (k * k) / 40_000;
    }
    expect(sum).toBeCloseTo(1.3, 1);
    expect(squares - sum * sum).toBeCloseTo(1.3, 1);
    expect(poisson(0, rng)).toBe(0);
  });

  it('has Borel’s distribution of sizes, which adds up to the chance of ending', () => {
    for (const R of [0.4, 0.8, 1.5]) {
      let sum = 0;
      let mean = 0;
      for (let n = 1; n < 4000; n++) {
        sum += borel(n, R);
        mean += n * borel(n, R);
      }
      expect(sum).toBeCloseTo(1 - neverEnds(R), 6);
      if (R < 1) expect(mean).toBeCloseTo(meanOutbreak(R), 5);
    }
    expect(borel(1, 0)).toBe(1);
    expect(borel(2, 0)).toBe(0);
    expect(meanOutbreak(1)).toBe(Infinity);
    expect(neverEnds(1)).toBe(0);
    for (let R = 1.01; R < 2.005; R += 0.01) expect(1 - Math.exp(-R * neverEnds(R))).toBeCloseTo(neverEnds(R), 9);
  });

  it('is matched by simulated outbreaks', () => {
    const rng = makeRng(8);
    for (const R of [0.7, 1, 1.4]) {
      const trials = 20_000;
      const count = [0, 0, 0, 0];
      let capped = 0;
      for (let i = 0; i < trials; i++) {
        const o = outbreak(R, rng, 500);
        expect(o.generations.reduce((a, b) => a + b, 0)).toBe(o.total);
        if (o.capped) capped++;
        else if (o.total <= 3) count[o.total]++;
      }
      for (const n of [1, 2, 3]) expect(Math.abs(count[n] / trials - borel(n, R))).toBeLessThan(4 * Math.sqrt(borel(n, R) / trials));
      if (R !== 1) expect(Math.abs(capped / trials - neverEnds(R))).toBeLessThan(0.02);
    }
  });

  it('gives each case a parent in the generation before', () => {
    const parents: number[][] = [];
    const o = outbreak(1.2, makeRng(31), 400, parents);
    for (let g = 1; g < o.generations.length; g++) {
      expect(parents[g - 1].length).toBe(o.generations[g]);
      for (const i of parents[g - 1]) expect(i).toBeLessThan(o.generations[g - 1]);
    }
  });

  it('has the tail n^(−3/2)/√(2π) at R = 1', () => {
    expect(borel(1000, 1) * 1000 ** 1.5 * Math.sqrt(2 * Math.PI)).toBeCloseTo(1, 3);
    expect(Math.log(borel(2000, 1) / borel(1000, 1)) / Math.LN2).toBeCloseTo(-1.5, 3);
  });
});

describe('sand', () => {
  it('keeps account of every grain', () => {
    const rng = makeRng(2);
    for (const spill of [0, 0.05]) {
      const pile = createPile(16);
      for (let i = 0; i < 5000; i++) dropAndSettle(pile, rng.int(256), spill, rng);
      expect(grainsOn(pile)).toBe(pile.added - pile.lost);
      for (const g of pile.grains) {
        expect(g).toBeGreaterThanOrEqual(0);
        expect(g).toBeLessThan(4);
      }
    }
  });

  it('ends the same whatever order the grains are added and topple in', () => {
    const rng = makeRng(5);
    const drops = Array.from({ length: 900 }, () => rng.int(144));
    const a = createPile(12);
    for (const i of drops) dropAndSettle(a, i);
    const b = createPile(12);
    for (const i of drops.slice().reverse()) dropAndSettle(b, i);
    // All at once, with heaps far steeper than four.
    const c = createPile(12);
    for (const i of drops) addGrain(c, i);
    while (c.active.length) toppleWave(c);
    expect(Array.from(b.grains)).toEqual(Array.from(a.grains));
    expect(Array.from(c.grains)).toEqual(Array.from(a.grains));
  });

  it('comes to 17/8 grains a site or a little less, from empty', () => {
    const rng = makeRng(3);
    const pile = createPile(64);
    for (let i = 0; i < 4 * 4096; i++) dropAndSettle(pile, rng.int(4096));
    const density = grainsOn(pile) / 4096;
    expect(density).toBeLessThan(PILE_DENSITY);
    expect(density).toBeGreaterThan(PILE_DENSITY - 0.05);
  });

  it('has the exact mean avalanche', () => {
    expect(meanAvalanche(1)).toBeCloseTo(0.25, 8);
    // Two by two: each site hears from two others, so g = (1 + 2g)/4.
    expect(meanAvalanche(2)).toBeCloseTo(0.5, 8);
    for (const spill of [0, 0.1]) {
      const rng = makeRng(7);
      const L = 24;
      const pile = createPile(L);
      for (let i = 0; i < 4 * L * L; i++) dropAndSettle(pile, rng.int(L * L), spill, rng);
      const a = new Averages(1);
      for (let i = 0; i < 12_000; i++) a.add([dropAndSettle(pile, rng.int(L * L), spill, rng).size]);
      const [size] = a.results();
      expect(Math.abs(size.value - meanAvalanche(L, spill))).toBeLessThan(4 * size.error);
    }
  });
});
