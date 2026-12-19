import { describe, expect, it } from 'vitest';
import {
  GRID,
  bestGaussians,
  crossEntropy,
  entropy,
  gaussian,
  huffmanLengths,
  klDensities,
  klDivergence,
  letterCounts,
  mixtureDensity,
  normalise,
  sharpen,
  smoothed,
} from '@/lib/machine-learning/information';
import { ALICE } from '@/lib/machine-learning/data/alice';
import { Tsne, classicalMds, components, correlation, graphDistances, swissRoll, twoNN, uniformCube } from '@/lib/machine-learning/manifold';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { pca, project } from '@/lib/machine-learning/pca';

describe('entropy, cross-entropy and KL', () => {
  it('has the textbook values', () => {
    expect(entropy([0.5, 0.5])).toBe(1);
    expect(entropy([1, 0, 0])).toBe(0);
    expect(entropy([0.25, 0.25, 0.25, 0.25])).toBe(2);
    expect(crossEntropy([1, 0], [0.5, 0.5])).toBe(1);
  });

  it('H(p, q) = H(p) + KL(p‖q), KL ≥ 0 with equality iff p = q, and KL is not symmetric', () => {
    const p = normalise([5, 3, 1, 1]);
    const q = normalise([1, 2, 3, 4]);
    expect(crossEntropy(p, q)).toBeCloseTo(entropy(p) + klDivergence(p, q), 12);
    expect(klDivergence(p, q)).toBeGreaterThan(0);
    expect(klDivergence(p, p)).toBe(0);
    expect(Math.abs(klDivergence(p, q) - klDivergence(q, p))).toBeGreaterThan(0.01);
    expect(crossEntropy([0.5, 0.5], [1, 0])).toBe(Infinity);
  });

  it('a Huffman code averages between H and H + 1 bits, exactly H for powers of two', () => {
    const dyadic = [0.5, 0.25, 0.125, 0.125];
    expect(huffmanLengths(dyadic)).toEqual([1, 2, 3, 3]);
    const p = smoothed(letterCounts(ALICE), 0);
    const L = huffmanLengths(p).reduce((s, l, i) => s + l * p[i], 0);
    expect(L).toBeGreaterThanOrEqual(entropy(p));
    expect(L).toBeLessThan(entropy(p) + 1);
    // Kraft: Σ 2^-l = 1 for a complete prefix code.
    expect(huffmanLengths(p).reduce((s, l) => s + 2 ** -l, 0)).toBeCloseTo(1, 12);
    // Letters and the space in Alice: about 4.1 bits each, against log₂ 27 ≈ 4.75 for uniform guessing.
    expect(entropy(p)).toBeGreaterThan(3.9);
    expect(entropy(p)).toBeLessThan(4.2);
  });

  it('sharpening moves entropy between 0 and the maximum, and unsmoothed small samples give infinite cross-entropy', () => {
    const p = smoothed(letterCounts(ALICE), 0);
    expect(entropy(sharpen(p, 0))).toBe(0);
    expect(entropy(sharpen(p, 1))).toBeCloseTo(entropy(p), 10);
    expect(entropy(sharpen(p, 1000))).toBeCloseTo(Math.log2(27), 2);
    const q0 = smoothed(letterCounts(ALICE.slice(0, 200)), 0);
    expect(crossEntropy(p, q0)).toBe(Infinity);
    const q1 = smoothed(letterCounts(ALICE.slice(0, 200)), 0.5);
    expect(crossEntropy(p, q1)).toBeCloseTo(entropy(p) + klDivergence(p, q1), 10);
    expect(Number.isFinite(crossEntropy(p, q1))).toBe(true);
  });

  it('forward KL covers both modes, reverse KL picks one', () => {
    const p = mixtureDensity(4, 0.5);
    const mass = p.reduce((a, b) => a + b, 0) * 0.025;
    expect(mass).toBeCloseTo(1, 4);
    const { forward, reverse } = bestGaussians(p);
    expect(Math.abs(forward.mu)).toBeLessThan(1e-6);
    expect(forward.sd).toBeGreaterThan(1.9);
    expect(Math.abs(Math.abs(reverse.mu) - 2)).toBeLessThan(0.1);
    expect(reverse.sd).toBeLessThan(0.8);
    const q = (m: number, s: number) => GRID.map((x) => gaussian(x, m, s));
    // Each is the better fit in its own direction.
    expect(klDensities(p, q(forward.mu, forward.sd))).toBeLessThan(klDensities(p, q(reverse.mu, reverse.sd)));
    expect(klDensities(q(reverse.mu, reverse.sd), p)).toBeLessThan(klDensities(q(forward.mu, forward.sd), p));
  });
});

describe('manifolds', () => {
  const roll = swissRoll(400, 0, 1);
  const pts = roll.map((r) => r.p);

  it('Isomap unrolls the Swiss roll; PCA cannot', () => {
    const D = graphDistances(pts, 8);
    expect(components(D)).toBe(1);
    const Y = classicalMds(D);
    const iso = Math.max(Math.abs(correlation(Y.map((y) => y[0]), roll.map((r) => r.t))), Math.abs(correlation(Y.map((y) => y[1]), roll.map((r) => r.t))));
    expect(iso).toBeGreaterThan(0.95);
    const p = pca(pts);
    const lin = Math.max(...[0, 1].map((k) => Math.abs(correlation(pts.map((x) => project(p, x, 2)[k]), roll.map((r) => r.t)))));
    expect(lin).toBeLessThan(iso - 0.2);
  });

  it('a too-large neighbourhood short-circuits the roll', () => {
    const D = graphDistances(pts, 60);
    const Y = classicalMds(D);
    const c = Math.max(...[0, 1].map((k) => Math.abs(correlation(Y.map((y) => y[k]), roll.map((r) => r.t)))));
    expect(c).toBeLessThan(0.9);
  });

  it('TwoNN recovers the dimension of flat data in a bigger space', () => {
    for (const d of [1, 2, 4]) expect(twoNN(uniformCube(800, d, 10, d))).toBeCloseTo(d, 0);
    expect(twoNN(pts)).toBeLessThan(2.6);
  });

  it('t-SNE reaches the requested perplexity and separates digit classes', () => {
    const digits = DIGITS.filter((d) => d.label === 0 || d.label === 1 || d.label === 6).slice(0, 120);
    const t = new Tsne(digits.map((d) => d.pixels), 20, 1);
    for (const v of t.achieved) expect(v).toBeCloseTo(20, 1);
    let kl = 0;
    for (let i = 0; i < 6; i++) kl = t.step(50);
    expect(Number.isFinite(kl)).toBe(true);
    // Nearest neighbour in the embedding mostly shares the label.
    let same = 0;
    for (let i = 0; i < t.n; i++) {
      let best = -1;
      let bd = Infinity;
      for (let j = 0; j < t.n; j++) {
        if (j === i) continue;
        const d = (t.Y[2 * i] - t.Y[2 * j]) ** 2 + (t.Y[2 * i + 1] - t.Y[2 * j + 1]) ** 2;
        if (d < bd) [bd, best] = [d, j];
      }
      if (digits[best].label === digits[i].label) same++;
    }
    expect(same / t.n).toBeGreaterThan(0.95);
  });
});
