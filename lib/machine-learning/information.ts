/**
 * The information-theoretic quantities behind the losses of machine learning (Shannon, 1948;
 * Kullback and Leibler, 1951). For distributions p (the truth) and q (the model) on the same
 * outcomes: entropy H(p) = −Σ p log p, cross-entropy H(p, q) = −Σ p log q, and
 * KL(p‖q) = H(p, q) − H(p) ≥ 0. All in bits.
 */

export function entropy(p: readonly number[]): number {
  return p.reduce((s, v) => (v > 0 ? s - v * Math.log2(v) : s), 0);
}

/** Infinite if q gives zero probability to an outcome p considers possible. */
export function crossEntropy(p: readonly number[], q: readonly number[]): number {
  return p.reduce((s, v, i) => (v > 0 ? s - v * Math.log2(q[i]) : s), 0);
}

export function klDivergence(p: readonly number[], q: readonly number[]): number {
  return p.reduce((s, v, i) => (v > 0 ? s + v * Math.log2(v / q[i]) : s), 0);
}

export function normalise(w: readonly number[]): number[] {
  const s = w.reduce((a, b) => a + Math.max(0, b), 0);
  return s > 0 ? w.map((v) => Math.max(0, v) / s) : w.map(() => 1 / w.length);
}

/** The grid the continuous demos integrate on. */
export const GRID = Array.from({ length: 481 }, (_, i) => -6 + i * 0.025);
const DX = 0.025;

export const gaussian = (x: number, mu: number, sd: number) => Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));

/** Density of a two-component Gaussian mixture on GRID. */
export function mixtureDensity(sep: number, weight: number, sd = 0.6): number[] {
  return GRID.map((x) => weight * gaussian(x, -sep / 2, sd) + (1 - weight) * gaussian(x, sep / 2, sd));
}

/** KL between two densities on GRID, in bits (the integral approximated by a Riemann sum). */
export function klDensities(p: readonly number[], q: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) if (p[i] > 1e-300) s += p[i] * Math.log2(p[i] / Math.max(q[i], 1e-300)) * DX;
  return Math.max(0, s);
}

/**
 * The single Gaussian closest to p in each direction. Forward KL(p‖q) is minimised by matching
 * p's mean and variance; reverse KL(q‖p) has no closed form and is minimised by search.
 */
export function bestGaussians(p: readonly number[]): { forward: { mu: number; sd: number }; reverse: { mu: number; sd: number } } {
  let mass = 0;
  let m1 = 0;
  let m2 = 0;
  GRID.forEach((x, i) => {
    mass += p[i] * DX;
    m1 += x * p[i] * DX;
    m2 += x * x * p[i] * DX;
  });
  const mu = m1 / mass;
  const forward = { mu, sd: Math.sqrt(Math.max(1e-6, m2 / mass - mu * mu)) };
  const rev = (m: number, s: number) =>
    klDensities(
      GRID.map((x) => gaussian(x, m, s)),
      p,
    );
  let best = { mu: 0, sd: 1, v: Infinity };
  for (let m = -4; m <= 4; m += 0.1)
    for (let s = 0.2; s <= 3; s += 0.1) {
      const v = rev(m, s);
      if (v < best.v) best = { mu: m, sd: s, v };
    }
  // Refine by shrinking coordinate steps.
  for (let step = 0.05; step > 1e-4; step /= 2) {
    let moved = true;
    while (moved) {
      moved = false;
      for (const [dm, ds] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ]) {
        const m = best.mu + dm;
        const s = Math.max(0.05, best.sd + ds);
        const v = rev(m, s);
        if (v < best.v - 1e-12) {
          best = { mu: m, sd: s, v };
          moved = true;
        }
      }
    }
  }
  return { forward, reverse: { mu: best.mu, sd: best.sd } };
}

/**
 * Codeword lengths of a Huffman code for p (Huffman, 1952): repeatedly merge the two least likely
 * symbols. Its average length L satisfies H(p) ≤ L < H(p) + 1, the best any symbol-by-symbol
 * prefix code can do. Symbols with zero probability get no codeword (length 0).
 */
export function huffmanLengths(p: readonly number[]): number[] {
  const lengths = p.map(() => 0);
  let nodes = p.flatMap((w, i) => (w > 0 ? [{ w, symbols: [i] }] : []));
  if (nodes.length === 1) lengths[nodes[0].symbols[0]] = 1;
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.w - b.w);
    const [a, b] = nodes;
    for (const s of [...a.symbols, ...b.symbols]) lengths[s]++;
    nodes = [{ w: a.w + b.w, symbols: [...a.symbols, ...b.symbols] }, ...nodes.slice(2)];
  }
  return lengths;
}

/** Counts of the letters a–z and the space in text (other characters ignored), in that order. */
export const LETTERS = 'abcdefghijklmnopqrstuvwxyz ';
export function letterCounts(text: string): number[] {
  const counts = new Array<number>(LETTERS.length).fill(0);
  for (const c of text.toLowerCase()) {
    const i = LETTERS.indexOf(c);
    if (i >= 0) counts[i]++;
  }
  return counts;
}

/** Add-k smoothed probabilities from counts. With k = 0 an unseen symbol gets probability 0. */
export function smoothed(counts: readonly number[], k: number): number[] {
  const total = counts.reduce((a, b) => a + b, 0) + k * counts.length;
  return total > 0 ? counts.map((c) => (c + k) / total) : counts.map(() => 1 / counts.length);
}

/** p raised to the power 1/T and renormalised; T → 0 keeps only the likeliest symbol. */
export function sharpen(p: readonly number[], T: number): number[] {
  if (T <= 1e-3) {
    const m = p.indexOf(Math.max(...p));
    return p.map((_, i) => (i === m ? 1 : 0));
  }
  const logs = p.map((v) => (v > 0 ? Math.log(v) / T : -Infinity));
  const mx = Math.max(...logs);
  return normalise(logs.map((l) => Math.exp(l - mx)));
}
