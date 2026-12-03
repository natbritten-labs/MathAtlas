import { describe, expect, it } from 'vitest';
import {
  atlasGraph,
  danglingNodes,
  errorHistory,
  googleMatrix,
  isColumnStochastic,
  iterate,
  l1,
  measuredRate,
  outLinks,
  pointMass,
  runToConvergence,
  sampleNext,
  setColumnEntry,
  simulateVisits,
  spectrum,
  steadyState,
  surferStep,
  step,
  transitionMatrix,
  uniform,
  type Edge,
} from '@/lib/linear-algebra/markov';
import { matVec, type Matrix } from '@/lib/linear-algebra/dense';
import { seededRng, type Rng } from '@/lib/crypto/random';
import { ATLAS_EDGES, getAtlasNodes } from '@/lib/atlas-graph';

function randomGraph(rng: Rng, n: number, p: number): Edge[] {
  const edges: Edge[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && rng() < p) edges.push({ from: i, to: j, weight: 1 + Math.floor(rng() * 3) });
  return edges;
}

const CYCLE5: Edge[] = [0, 1, 2, 3, 4].map((i) => ({ from: i, to: (i + 1) % 5 }));

describe('link and Google matrices', () => {
  it('spreads each column over its out-links by weight, leaving dangling columns zero', () => {
    const m = transitionMatrix(3, [
      { from: 0, to: 1, weight: 1 },
      { from: 0, to: 2, weight: 3 },
      { from: 1, to: 0 },
    ]);
    expect(m[1][0]).toBeCloseTo(0.25, 15);
    expect(m[2][0]).toBeCloseTo(0.75, 15);
    expect(m[0][1]).toBe(1);
    expect(m.map((r) => r[2])).toEqual([0, 0, 0]);
    expect(danglingNodes(3, [{ from: 0, to: 1 }])).toEqual([1, 2]);
  });

  it('ignores edges with bad endpoints or weights', () => {
    const m = transitionMatrix(2, [
      { from: 0, to: 5 },
      { from: -1, to: 0 },
      { from: 0, to: 1, weight: 0 },
      { from: 0, to: 1, weight: NaN },
      { from: 0, to: 1 },
    ]);
    expect(m).toEqual([
      [0, 0],
      [1, 0],
    ]);
  });

  it('has columns summing to 1 on random graphs with dangling nodes, for every damping', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 60; t++) {
      const n = 1 + Math.floor(rng() * 12);
      const edges = randomGraph(rng, n, rng() * 0.5);
      for (const d of [0, 0.5, 0.85, 0.99, 1]) {
        const g = googleMatrix(n, edges, d);
        expect(isColumnStochastic(g)).toBe(true);
      }
    }
    expect(googleMatrix(0, [], 0.85)).toEqual([]);
    expect(isColumnStochastic([])).toBe(false);
    expect(isColumnStochastic([[0.5, 1], [0.6, 0]])).toBe(false);
  });

  it('gives every page 1/n at d = 0', () => {
    const g = googleMatrix(4, CYCLE5.slice(0, 3), 0);
    g.flat().forEach((x) => expect(x).toBeCloseTo(0.25, 15));
  });
});

describe('steady states', () => {
  it('matches the closed form for a two-state chain', () => {
    // Leave state 1 with probability a, leave state 2 with probability b: π = (b, a)/(a + b).
    for (const [a, b] of [
      [0.3, 0.1],
      [0.9, 0.9],
      [0.01, 0.5],
      [1, 1],
    ]) {
      const m: Matrix = [
        [1 - a, b],
        [a, 1 - b],
      ];
      const pi = steadyState(m)!;
      expect(pi[0]).toBeCloseTo(b / (a + b), 12);
      expect(pi[1]).toBeCloseTo(a / (a + b), 12);
    }
  });

  it('is fixed by M and is a distribution, on random damped chains', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 50; t++) {
      const n = 2 + Math.floor(rng() * 10);
      const g = googleMatrix(n, randomGraph(rng, n, 0.3), 0.85);
      const pi = steadyState(g)!;
      expect(pi).not.toBeNull();
      expect(l1(matVec(g, pi)!, pi)).toBeLessThan(1e-12);
      expect(pi.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 12);
      pi.forEach((x) => expect(x).toBeGreaterThan(0));
    }
  });

  it('agrees with power iteration run to convergence', () => {
    const rng = seededRng(8);
    for (let t = 0; t < 30; t++) {
      const n = 2 + Math.floor(rng() * 15);
      const g = googleMatrix(n, randomGraph(rng, n, 0.25), 0.85);
      const run = runToConvergence(g, uniform(n), 1e-12, 2000);
      expect(run.converged).toBe(true);
      expect(run.changes.length).toBe(run.vectors.length - 1);
      expect(l1(run.vectors[run.vectors.length - 1], steadyState(g)!)).toBeLessThan(1e-10);
    }
  });

  it('returns null when the chain has two separate closed parts', () => {
    // Two pages that each link only to themselves: any mixture is steady.
    const m = transitionMatrix(3, [
      { from: 0, to: 0 },
      { from: 1, to: 1 },
      { from: 2, to: 0 },
      { from: 2, to: 1 },
    ]);
    expect(steadyState(m)).toBeNull();
    expect(steadyState([])).toBeNull();
    expect(steadyState([[1, 0]])).toBeNull();
    expect(steadyState([[1]])).toEqual([1]);
  });

  it('puts everything on a trap', () => {
    const edges: Edge[] = [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 1, to: 0 },
      { from: 2, to: 2 },
    ];
    const pi = steadyState(googleMatrix(3, edges, 1))!;
    expect(pi).toEqual([0, 0, 1]);
  });
});

describe('power iteration', () => {
  it('stops at maxSteps and reports no convergence for an undamped cycle', () => {
    const s = googleMatrix(5, CYCLE5, 1);
    const run = runToConvergence(s, pointMass(5, 0), 1e-10, 100);
    expect(run.converged).toBe(false);
    expect(run.changes.length).toBe(100);
    expect(run.changes[99]).toBeCloseTo(2, 12);
    // The probability just goes round: p₅ = p₀.
    expect(iterate(s, pointMass(5, 0), 5)[5]).toEqual(pointMass(5, 0));
  });

  it('converges at once for d = 0', () => {
    const run = runToConvergence(googleMatrix(6, CYCLE5, 0), pointMass(6, 2), 1e-10, 50);
    expect(run.vectors.length).toBeLessThanOrEqual(3);
    run.vectors[1].forEach((x) => expect(x).toBeCloseTo(1 / 6, 14));
  });

  it('step applies M once', () => {
    const m: Matrix = [
      [0.5, 1],
      [0.5, 0],
    ];
    expect(step(m, [1, 0])).toEqual([0.5, 0.5]);
  });
});

describe('the second eigenvalue', () => {
  it('is at most d for the Google matrix of random graphs', () => {
    const rng = seededRng(21);
    for (let t = 0; t < 80; t++) {
      const n = 2 + Math.floor(rng() * 5);
      const edges = randomGraph(rng, n, rng() * 0.6);
      for (const d of [0.5, 0.85, 0.95]) {
        const sp = spectrum(googleMatrix(n, edges, d))!;
        expect(sp.values[0].re).toBeCloseTo(1, 8);
        expect(sp.second).toBeLessThanOrEqual(d + 1e-7);
      }
    }
  });

  it('is d times the undamped |λ₂| on random graphs', () => {
    const rng = seededRng(31);
    for (let t = 0; t < 60; t++) {
      const n = 2 + Math.floor(rng() * 5);
      const edges = randomGraph(rng, n, rng() * 0.6);
      const s = spectrum(googleMatrix(n, edges, 1))!;
      const g = spectrum(googleMatrix(n, edges, 0.85))!;
      expect(g.second).toBeCloseTo(0.85 * s.second, 6);
    }
  });

  it('scales the undamped eigenvalues by exactly d', () => {
    const d = 0.85;
    const undamped = spectrum(googleMatrix(5, CYCLE5, 1))!;
    const damped = spectrum(googleMatrix(5, CYCLE5, d))!;
    expect(undamped.second).toBe(1);
    expect(damped.second).toBeCloseTo(d, 8);
    // Fifth roots of unity, shrunk to radius d.
    damped.values.slice(1).forEach((c) => expect(Math.hypot(c.re, c.im)).toBeCloseTo(d, 8));
    expect(spectrum([[1]])).toEqual({ values: [{ re: 1, im: 0 }], second: 0 });
    expect(spectrum([])).toBeNull();
    expect(spectrum(googleMatrix(7, [], 0.85))).toBeNull();
  });

  it('predicts the measured convergence rate', () => {
    const rng = seededRng(3);
    let checked = 0;
    for (let t = 0; t < 40; t++) {
      const n = 3 + Math.floor(rng() * 4);
      const g = googleMatrix(n, randomGraph(rng, n, 0.4), 0.9);
      const sp = spectrum(g)!;
      const pi = steadyState(g)!;
      const errors = errorHistory(g, pointMass(n, 0), pi, 120);
      const rate = measuredRate(errors);
      if (rate === null || sp.second < 0.3) continue;
      checked++;
      expect(Math.abs(rate - sp.second)).toBeLessThan(0.05);
    }
    expect(checked).toBeGreaterThan(5);
    expect(measuredRate([1, 0, 0])).toBeNull();
    expect(measuredRate([1, 0.5, 0.25, 0.125, 0.0625])).toBeCloseTo(0.5, 12);
  });
});

describe('the random surfer', () => {
  it('visits states with frequencies close to the steady state', () => {
    const rng = seededRng(2024);
    const edges: Edge[] = [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 1, to: 2 },
      { from: 2, to: 0 },
      { from: 3, to: 2 },
    ];
    const g = googleMatrix(4, edges, 0.85);
    const pi = steadyState(g)!;
    const steps = 200_000;
    const counts = simulateVisits(g, 0, steps, rng);
    const freq = counts.map((c) => c / (steps + 1));
    // Correlated samples: allow several times the independent standard error.
    freq.forEach((f, i) => expect(Math.abs(f - pi[i])).toBeLessThan(0.01));
  });

  it('moves like the Google matrix when it follows links and jumps', () => {
    const rng = seededRng(77);
    for (let t = 0; t < 3; t++) {
      const n = 8;
      const edges = randomGraph(rng, n, 0.25).map((e) => ({ from: e.from, to: e.to }));
      const links = outLinks(n, edges);
      const pi = steadyState(googleMatrix(n, edges, 0.85))!;
      const counts = new Array<number>(n).fill(0);
      let s = 0;
      let jumps = 0;
      const steps = 200_000;
      for (let k = 0; k < steps; k++) {
        const move = surferStep(links, 0.85, s, rng);
        if (move.jumped) jumps++;
        else if (!links[s].includes(move.next)) throw new Error('followed a link that is not there');
        s = move.next;
        counts[s]++;
      }
      counts.forEach((c, i) => expect(Math.abs(c / steps - pi[i])).toBeLessThan(0.01));
      // At least the 15% teleports, more if there are dangling pages.
      expect(jumps / steps).toBeGreaterThan(0.14);
    }
    // A page with no links always jumps.
    expect(surferStep([[], [0]], 0.85, 0, () => 0.1).jumped).toBe(true);
  });

  it('only ever moves along positive entries', () => {
    const m = transitionMatrix(3, [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 0 },
    ]);
    const rng = seededRng(1);
    for (let k = 0; k < 100; k++) expect(sampleNext(m, 0, rng)).toBe(1);
    // A rounding sliver (column sums to just under 1) still lands on a real state.
    expect(sampleNext([[0.5], [0.4999999]], 0, () => 0.99999999)).toBe(1);
  });
});

describe('editing a column', () => {
  it('keeps the column a distribution and the others in proportion', () => {
    const c = setColumnEntry([0.2, 0.3, 0.5], 0, 0.6);
    expect(c[0]).toBe(0.6);
    expect(c[1] / c[2]).toBeCloseTo(0.6, 12);
    expect(c.reduce((s, x) => s + x, 0)).toBe(1);
    expect(setColumnEntry([1, 0, 0], 0, 0.4)).toEqual([0.4, 0.3, 0.3]);
    expect(setColumnEntry([0.5, 0.5, 0], 1, 2)).toEqual([0, 1, 0]);
    expect(setColumnEntry([0.5, 0.5], 0, NaN)).toEqual([0, 1]);
    expect(setColumnEntry([1], 0, 0.3)).toEqual([1]);
    const rng = seededRng(4);
    for (let t = 0; t < 200; t++) {
      const raw = [rng(), rng(), rng()];
      const s = raw[0] + raw[1] + raw[2];
      const out = setColumnEntry(raw.map((x) => x / s), Math.floor(rng() * 3), rng());
      expect(out.reduce((a, x) => a + x, 0)).toBeCloseTo(1, 15);
      out.forEach((x) => expect(x).toBeGreaterThanOrEqual(0));
    }
  });
});

describe('the atlas', () => {
  const nodes = getAtlasNodes();
  const graph = atlasGraph(nodes, ATLAS_EDGES);

  it('has one node per module and only edges between them', () => {
    expect(graph.n).toBe(nodes.length);
    expect(graph.n).toBeGreaterThan(40);
    expect(graph.edges.length).toBeGreaterThan(100);
    graph.edges.forEach((e) => {
      expect(e.from).not.toBe(e.to);
      expect(e.to).toBeLessThan(graph.n);
    });
    expect(atlasGraph([{ id: 'a', title: 'A' }], [{ source: 'a', target: 'zzz' }, { source: 'a', target: 'a' }]).edges).toEqual([]);
  });

  it('ranks every module with a valid distribution that matches the exact solve', () => {
    const g = googleMatrix(graph.n, graph.edges, 0.85);
    expect(isColumnStochastic(g)).toBe(true);
    const run = runToConvergence(g, uniform(graph.n), 1e-10, 1000);
    expect(run.converged).toBe(true);
    const pr = run.vectors[run.vectors.length - 1];
    expect(pr.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 12);
    pr.forEach((x) => expect(x).toBeGreaterThanOrEqual(0.15 / graph.n - 1e-15));
    expect(l1(pr, steadyState(g)!)).toBeLessThan(1e-8);
    // Damping 0.99 still converges, more slowly.
    const slow = runToConvergence(googleMatrix(graph.n, graph.edges, 0.99), uniform(graph.n), 1e-10, 5000);
    expect(slow.converged).toBe(true);
    expect(slow.changes.length).toBeGreaterThan(run.changes.length);
  });
});
