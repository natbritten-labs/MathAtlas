/**
 * Entanglement entropy of random quantum states, the toy model behind the Page curve.
 *
 * D. N. Page, "Average entropy of a subsystem", Phys. Rev. Lett. 71, 1291 (1993), showed that for a
 * random pure state of a system split into parts of dimensions m ≤ n, the average entanglement
 * entropy of the smaller part is
 *   S(m, n) = Σ_{k = n+1}^{mn} 1/k − (m − 1)/(2n)  ≈  ln m − m/(2n),
 * nearly the largest possible, ln m. In "Information in black hole radiation" (PRL 71, 3743, 1993)
 * he used this to argue that if evaporation preserves information, the radiation's entropy must
 * rise and then fall back to zero: the Page curve.
 *
 * The functions below draw random states of a few qubits and measure that entropy directly.
 */

/** Page's average entropy (nats) of the smaller part of a random pure state on dimensions m × n. */
export function pageEntropy(dA: number, dB: number): number {
  const m = Math.min(dA, dB);
  const n = Math.max(dA, dB);
  let s = 0;
  for (let k = n + 1; k <= m * n; k++) s += 1 / k;
  return s - (m - 1) / (2 * n);
}

/** A small seeded random number generator (mulberry32), so demos and tests repeat exactly. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal sample by Box–Muller. */
export function gaussian(rand: () => number): number {
  const u = Math.max(1e-300, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** A random pure state on `qubits` qubits (Haar-random up to normalisation): [re, im] arrays. */
export function randomState(qubits: number, rand: () => number): { re: Float64Array; im: Float64Array } {
  const d = 2 ** qubits;
  const re = new Float64Array(d);
  const im = new Float64Array(d);
  let norm = 0;
  for (let k = 0; k < d; k++) {
    re[k] = gaussian(rand);
    im[k] = gaussian(rand);
    norm += re[k] ** 2 + im[k] ** 2;
  }
  const s = 1 / Math.sqrt(norm);
  for (let k = 0; k < d; k++) {
    re[k] *= s;
    im[k] *= s;
  }
  return { re, im };
}

/**
 * Eigenvalues of a Hermitian matrix H = A + iB (A symmetric, B antisymmetric), via the real
 * symmetric 2d × 2d matrix [[A, −B], [B, A]], whose eigenvalues are H's, each twice. Cyclic Jacobi.
 */
export function hermitianEigenvalues(A: number[][], B: number[][]): number[] {
  const d = A.length;
  const n = 2 * d;
  const M = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      const a = A[i % d][j % d];
      const b = B[i % d][j % d];
      if (i < d && j < d) return a;
      if (i >= d && j >= d) return a;
      if (i < d && j >= d) return -b;
      return b;
    }),
  );
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += M[p][q] ** 2;
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(M[p][q]) < 1e-300) continue;
        const theta = (M[q][q] - M[p][p]) / (2 * M[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const mkp = M[k][p];
          const mkq = M[k][q];
          M[k][p] = c * mkp - s * mkq;
          M[k][q] = s * mkp + c * mkq;
        }
        for (let k = 0; k < n; k++) {
          const mpk = M[p][k];
          const mqk = M[q][k];
          M[p][k] = c * mpk - s * mqk;
          M[q][k] = s * mpk + c * mqk;
        }
      }
    }
  }
  const ev = M.map((row, i) => row[i]).sort((x, y) => y - x);
  // Each eigenvalue appears twice; take every other one.
  return ev.filter((_, i) => i % 2 === 0);
}

/**
 * Entanglement entropy (nats) between the first k qubits and the rest, for a pure state on
 * `qubits` qubits. The reduced density matrix of the smaller side is built and diagonalised.
 */
export function entanglementEntropy(state: { re: Float64Array; im: Float64Array }, qubits: number, k: number): number {
  if (k <= 0 || k >= qubits) return 0;
  const small = Math.min(k, qubits - k);
  const dS = 2 ** small;
  const dL = 2 ** (qubits - small);
  // Amplitude ψ[a, b] with a the first k qubits (high bits).
  const amp = (a: number, b: number, part: 're' | 'im') => {
    const dK = 2 ** (qubits - k);
    return state[part][a * dK + b];
  };
  const A = Array.from({ length: dS }, () => new Array(dS).fill(0));
  const B = Array.from({ length: dS }, () => new Array(dS).fill(0));
  for (let i = 0; i < dS; i++) {
    for (let j = 0; j < dS; j++) {
      let re = 0;
      let im = 0;
      for (let l = 0; l < dL; l++) {
        // ρ_ij = Σ_l ψ_il ψ*_jl on the small side.
        const [ir, ii] = k <= qubits - k ? [amp(i, l, 're'), amp(i, l, 'im')] : [amp(l, i, 're'), amp(l, i, 'im')];
        const [jr, ji] = k <= qubits - k ? [amp(j, l, 're'), amp(j, l, 'im')] : [amp(l, j, 're'), amp(l, j, 'im')];
        re += ir * jr + ii * ji;
        im += ii * jr - ir * ji;
      }
      A[i][j] = re;
      B[i][j] = im;
    }
  }
  const ev = hermitianEigenvalues(A, B);
  let s = 0;
  for (const p of ev) if (p > 1e-15) s -= p * Math.log(p);
  return s;
}

/** The Page curve of one random state: entropy of the first k qubits for k = 0 … qubits. */
export function pageCurve(qubits: number, seed: number): number[] {
  const state = randomState(qubits, rng(seed));
  return Array.from({ length: qubits + 1 }, (_, k) => entanglementEntropy(state, qubits, k));
}

/** Hawking's answer: if radiation is exactly thermal, its entropy just keeps growing, ln 2 per qubit radiated. */
export function hawkingCurve(qubits: number): number[] {
  return Array.from({ length: qubits + 1 }, (_, k) => k * Math.LN2);
}
