import { describe, expect, it } from 'vitest';
import { primesUpTo } from '@/lib/langlands/arith';
import { LANGLANDS_PAGES } from '@/lib/langlands-program-config';
import {
  countPointsBase,
  countPointsCubic,
  countPointsQuadratic,
  isGoodPrime,
  predictedCounts,
  satisfiesFunctionalEquation,
} from '@/lib/langlands/function-fields';
import {
  FRONTIER_EDGES,
  FRONTIER_NODES,
  GENUS_TWO_PRESETS,
  MAP_COLUMNS,
  MAP_ROWS,
  RM_LAW,
  SETTINGS,
  STATUSES,
  TIMELINE,
  TIMELINE_END,
  TIMELINE_START,
  TIMELINE_STATUSES,
  TraceAccumulator,
  USP4_LAW,
  anglesFromCoefficients,
  countPointsSquareField,
  createSquareFieldCounter,
  decadeOf,
  eulerFactor,
  genusTwoBadPrimes,
  getNode,
  histogramCounts,
  lawMoment,
  neighbours,
  normalisedTrace,
  powerMean,
  sampleUsp4Angles,
  settledBy,
  traceDensity,
  tracesOfAngles,
} from '@/lib/langlands/frontier';

const SLUGS = new Set(LANGLANDS_PAGES.map((p) => p.slug));

describe('status map data', () => {
  it('has unique ids and complete, well-formed nodes', () => {
    const ids = FRONTIER_NODES.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const n of FRONTIER_NODES) {
      expect(STATUSES, n.id).toContain(n.status);
      expect(SETTINGS, n.id).toContain(n.setting);
      expect(n.year === null || (Number.isInteger(n.year) && n.year >= 1800 && n.year <= TIMELINE_END), n.id).toBe(true);
      for (const text of [n.title, n.short, n.people, n.plain, n.precise, n.restsOn, n.sourceLabel]) {
        expect(text.trim().length, n.id).toBeGreaterThan(0);
      }
      expect(n.source, n.id).toMatch(/^https:\/\/\S+$/);
      for (const slug of n.lessons) expect(SLUGS.has(slug), `${n.id} → ${slug}`).toBe(true);
    }
  });

  it('dates every settled statement and leaves no open problem looking settled', () => {
    for (const n of FRONTIER_NODES) {
      if (n.status === 'open') expect(n.year, n.id).toBeNull();
      else expect(n.year, n.id).not.toBeNull();
    }
    expect(FRONTIER_NODES.filter((n) => n.status === 'open').length).toBeGreaterThanOrEqual(6);
  });

  it('gives every node its own cell of the map', () => {
    const cells = new Set<string>();
    for (const n of FRONTIER_NODES) {
      expect(n.col).toBeGreaterThanOrEqual(0);
      expect(n.col).toBeLessThan(MAP_COLUMNS);
      expect(n.row).toBeGreaterThanOrEqual(0);
      expect(n.row).toBeLessThan(MAP_ROWS);
      const key = `${n.col},${n.row}`;
      expect(cells.has(key), `${n.id} at ${key}`).toBe(false);
      cells.add(key);
      // local in column 0, number fields in 1–3, function fields and geometry in 4
      const expected = n.setting === 'local' ? [0] : n.setting === 'number' ? [1, 2, 3] : [4];
      expect(expected, n.id).toContain(n.col);
    }
  });

  it('joins existing, distinct nodes with each edge, with no duplicates', () => {
    const seen = new Set<string>();
    for (const e of FRONTIER_EDGES) {
      expect(() => getNode(e.from)).not.toThrow();
      expect(() => getNode(e.to)).not.toThrow();
      expect(e.from).not.toBe(e.to);
      const key = [e.from, e.to].sort().join('|');
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
  });

  it('never has a settled statement resting on an open one', () => {
    for (const e of FRONTIER_EDGES) {
      if (e.kind !== 'used-for') continue;
      expect(getNode(e.from).status, `${e.from} → ${e.to}`).not.toBe('open');
    }
  });

  it('reads edges from both ends', () => {
    const around = neighbours('modularity-q');
    expect(around.find((n) => n.node.id === 'flt')).toMatchObject({ kind: 'used-for', direction: 'out' });
    expect(around.find((n) => n.node.id === 'langlands-tunnell')).toMatchObject({ kind: 'used-for', direction: 'in' });
  });

  it('grows the settled region with time', () => {
    expect(decadeOf(1995)).toBe(1990);
    expect(settledBy(1900)).toHaveLength(0);
    let previous = 0;
    for (let year = 1920; year <= TIMELINE_END; year += 10) {
      const count = settledBy(year).length;
      expect(count).toBeGreaterThanOrEqual(previous);
      previous = count;
    }
    const all = settledBy(TIMELINE_END);
    expect(all.length).toBe(FRONTIER_NODES.filter((n) => n.status !== 'open').length);
    // most of the surveyed territory dates from after 2000
    expect(all.length - settledBy(2000).length).toBeGreaterThan(all.length / 2);
  });
});

describe('timeline data', () => {
  it('has unique ids and complete entries, sorted by year', () => {
    const ids = TIMELINE.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    let last = -Infinity;
    for (const e of TIMELINE) {
      expect(TIMELINE_STATUSES, e.id).toContain(e.status);
      expect(SETTINGS, e.id).toContain(e.track);
      expect(e.year, e.id).toBeGreaterThanOrEqual(TIMELINE_START);
      expect(e.year, e.id).toBeLessThanOrEqual(TIMELINE_END);
      expect(e.year, e.id).toBeGreaterThanOrEqual(last);
      last = e.year;
      for (const text of [e.title, e.people, e.statement, e.context, e.sourceLabel]) {
        expect(text.trim().length, e.id).toBeGreaterThan(0);
      }
      expect(e.source, e.id).toMatch(/^https:\/\/\S+$/);
      if (e.node) expect(() => getNode(e.node as string)).not.toThrow();
      // prizes, letters and ideas are milestones; theorems and conjectures carry a real status
      expect(e.status === 'milestone', e.id).toBe(e.kind === 'prize' || e.kind === 'idea');
    }
  });

  it('never dates a result on the timeline after the map says it was settled', () => {
    for (const e of TIMELINE) {
      if (!e.node || e.kind !== 'theorem') continue;
      const node = getNode(e.node);
      if (node.year !== null && node.status === 'proved') expect(e.year, e.id).toBeLessThanOrEqual(node.year);
    }
  });
});

describe('genus 2 point counts', () => {
  const good = (f: readonly number[], limit: number) => {
    const bad = new Set(genusTwoBadPrimes(f));
    return primesUpTo(limit).filter((p) => !bad.has(p));
  };

  it('finds the bad primes of each preset', () => {
    expect(genusTwoBadPrimes(GENUS_TWO_PRESETS[0].f)).toEqual([2, 19, 151]);
    expect(genusTwoBadPrimes(GENUS_TWO_PRESETS[1].f)).toEqual([2, 3, 349]);
    expect(genusTwoBadPrimes(GENUS_TWO_PRESETS[2].f)).toEqual([2, 3, 5]);
    for (const preset of GENUS_TWO_PRESETS) {
      expect(preset.f).toHaveLength(6);
      const bad = new Set(genusTwoBadPrimes(preset.f));
      for (const p of primesUpTo(400)) expect(isGoodPrime(preset.f, p), `${preset.id} ${p}`).toBe(!bad.has(p));
    }
  });

  it('counts over F_(p²) as the general field arithmetic does', () => {
    for (const preset of GENUS_TWO_PRESETS) {
      for (const p of good(preset.f, 31)) {
        expect(countPointsSquareField(preset.f, p), `${preset.id} ${p}`).toBe(countPointsQuadratic(preset.f, p));
      }
    }
  });

  it('can be counted in slices', () => {
    const f = GENUS_TWO_PRESETS[0].f;
    const counter = createSquareFieldCounter(f, 101);
    let steps = 0;
    while (counter.step(0)) steps++;
    expect(steps).toBe(counter.rows - 1);
    expect(counter.count).toBe(countPointsSquareField(f, 101));
  });

  it('builds Euler factors with whole coefficients and all four roots on the circle', () => {
    for (const preset of GENUS_TWO_PRESETS) {
      for (const p of good(preset.f, 47)) {
        const e = eulerFactor(preset.f, p);
        const where = `${preset.id} ${p}`;
        expect(Number.isInteger(e.c2), where).toBe(true);
        expect(e.poly, where).toEqual([1, e.c1, e.c2, p * e.c1, p * p]);
        expect(satisfiesFunctionalEquation(e.poly, p), where).toBe(true);
        expect(e.roots, where).toHaveLength(4);
        for (const z of e.roots) expect(Math.hypot(z.re, z.im), where).toBeCloseTo(1 / Math.sqrt(p), 9);
        // the roots really are roots
        for (const z of e.roots) {
          let re = 0;
          let im = 0;
          for (let i = 4; i >= 0; i--) [re, im] = [re * z.re - im * z.im + e.poly[i], re * z.im + im * z.re];
          expect(Math.hypot(re, im), where).toBeLessThan(1e-9);
        }
        // the two angles reproduce the roots and the trace
        const [t1, t2] = e.angles;
        expect(t1).toBeLessThanOrEqual(t2);
        const arguments_ = e.roots.map((z) => Math.abs(Math.atan2(z.im, z.re))).sort((a, b) => a - b);
        expect(arguments_[0], where).toBeCloseTo(t1, 6);
        expect(arguments_[3], where).toBeCloseTo(t2, 6);
        expect(2 * Math.cos(t1) + 2 * Math.cos(t2), where).toBeCloseTo(e.trace, 9);
        expect(Math.abs(e.trace), where).toBeLessThanOrEqual(4);
        expect(e.trace, where).toBeCloseTo(normalisedTrace(preset.f, p), 12);
        expect(anglesFromCoefficients(p, e.c1, e.c2)).toEqual(e.angles);
      }
    }
  });

  it('predicts the count over F_(p³) from the roots', () => {
    for (const preset of GENUS_TWO_PRESETS) {
      for (const p of [3, 5, 7]) {
        if (genusTwoBadPrimes(preset.f).includes(p)) continue;
        const e = eulerFactor(preset.f, p);
        const predicted = predictedCounts(e.poly, p, 3);
        expect(predicted[1]).toBe(BigInt(e.n1));
        expect(predicted[2]).toBe(BigInt(e.n2));
        expect(predicted[3], `${preset.id} ${p}`).toBe(BigInt(countPointsCubic(preset.f, p)));
      }
    }
  });

  it('reproduces a count that can be checked by hand', () => {
    // y² = x⁵ − x + 1 over F_3: x⁵ − x + 1 takes the value 1 at x = 0, 1, 2, a square each time.
    const f = GENUS_TWO_PRESETS[0].f;
    expect(countPointsBase(f, 3)).toBe(7);
    const e = eulerFactor(f, 3);
    expect(e.c1).toBe(3);
    expect(e.trace).toBeCloseTo(-Math.sqrt(3), 12);
  });
});

describe('USp(4) and the laws', () => {
  it('has the moments 1, 3, 14, 84 by quadrature', () => {
    expect(lawMoment(USP4_LAW, 0)).toBeCloseTo(1, 6);
    USP4_LAW.moments.forEach((m, i) => expect(lawMoment(USP4_LAW, 2 * i + 2)).toBeCloseTo(m, 3));
    expect(lawMoment(USP4_LAW, 1)).toBeCloseTo(0, 6);
    expect(lawMoment(USP4_LAW, 3)).toBeCloseTo(0, 6);
  });

  it('has the moments 1, 5, 35, 294 for the real multiplication law, half of whose mass is an atom', () => {
    expect(lawMoment(RM_LAW, 0)).toBeCloseTo(1 - RM_LAW.atom, 6);
    RM_LAW.moments.forEach((m, i) => expect(lawMoment(RM_LAW, 2 * i + 2)).toBeCloseTo(m, 3));
  });

  it('samples USp(4) with the right moments', () => {
    const n = 400000;
    const angles = sampleUsp4Angles(n, 2026);
    for (let i = 0; i < 2000; i++) {
      expect(angles[2 * i]).toBeLessThanOrEqual(angles[2 * i + 1]);
      expect(angles[2 * i]).toBeGreaterThanOrEqual(0);
      expect(angles[2 * i + 1]).toBeLessThanOrEqual(Math.PI);
    }
    const traces = tracesOfAngles(angles);
    expect(powerMean(traces, 1)).toBeCloseTo(0, 2);
    expect(Math.abs(powerMean(traces, 2) - 1)).toBeLessThan(0.01);
    expect(Math.abs(powerMean(traces, 4) - 3)).toBeLessThan(0.05);
    expect(Math.abs(powerMean(traces, 6) - 14)).toBeLessThan(0.4);
    expect(Math.abs(powerMean(traces, 8) - 84)).toBeLessThan(4);
    // the same seed gives the same sample
    expect(Array.from(sampleUsp4Angles(5, 2026))).toEqual(Array.from(angles.slice(0, 10)));
  });

  it('gives a trace density that integrates to one and matches the sample', () => {
    // an odd number of bins, so that the many grid points with trace 0 fall inside a bin and not on an edge
    const bins = 33;
    const density = traceDensity(USP4_LAW, bins);
    const width = 8 / bins;
    expect(density.reduce((a, b) => a + b, 0) * width).toBeCloseTo(1, 6);
    density.forEach((d, b) => expect(d).toBeCloseTo(density[bins - 1 - b], 6));
    const n = 400000;
    const counts = histogramCounts(tracesOfAngles(sampleUsp4Angles(n, 7)), n, -4, 4, bins);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(n);
    counts.forEach((c, b) => expect(Math.abs(c / (n * width) - density[b])).toBeLessThan(0.006));
    expect(traceDensity(RM_LAW, bins).reduce((a, b) => a + b, 0) * width).toBeCloseTo(0.5, 6);
  });
});

describe('traces of Frobenius across many primes', () => {
  it('has second moment near 1 for the first curve, up to p = 20,000 (numerical evidence, not a theorem)', () => {
    const acc = new TraceAccumulator(GENUS_TWO_PRESETS[0].f, 20000);
    acc.advanceThrough(100);
    expect(acc.reached).toBe(97);
    while (!acc.done) acc.advanceFor(Infinity, 500);
    expect(acc.count).toBe(primesUpTo(20000).length - 3);
    expect(acc.usedPrimes).not.toContain(19);
    // measured: 0.985, 2.906, 13.46
    expect(Math.abs(acc.moment(2) - 1)).toBeLessThan(0.03);
    expect(Math.abs(acc.moment(4) - 3)).toBeLessThan(0.2);
    expect(Math.abs(acc.moment(6) - 14)).toBeLessThan(1.2);
    expect(acc.moment(2)).toBeCloseTo(powerMean(acc.traces, 2), 9);
    expect(acc.zeros / acc.count).toBeLessThan(0.02);
  });

  it('follows the other law for the curve with real multiplication: trace zero exactly when p ≡ ±2 mod 5', () => {
    const acc = new TraceAccumulator(GENUS_TWO_PRESETS[2].f, 6000);
    acc.advanceThrough(6000);
    acc.usedPrimes.forEach((p, i) => {
      const inert = p % 5 === 2 || p % 5 === 3;
      if (inert) expect(acc.traces[i], `p = ${p}`).toBe(0);
    });
    expect(Math.abs(acc.zeros / acc.count - 0.5)).toBeLessThan(0.03);
    // measured to 20,000: 1.00, 4.93, 33.7, against 1, 5, 35 (and 1, 3, 14 for USp(4))
    expect(Math.abs(acc.moment(2) - 1)).toBeLessThan(0.08);
    expect(Math.abs(acc.moment(4) - 5)).toBeLessThan(0.6);
  });
});
