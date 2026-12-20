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

/**
 * Entanglement entropy (nats) of any set of qubits, for a pure state on `qubits` qubits. Qubit 0 is
 * the most significant bit of the basis index, as in entanglementEntropy. The smaller of the set
 * and its complement is diagonalised: for a pure state they have the same entropy.
 */
export function subsetEntropy(state: { re: Float64Array; im: Float64Array }, qubits: number, subset: readonly number[]): number {
  const inSet = new Set(subset.filter((q) => q >= 0 && q < qubits));
  if (inSet.size === 0 || inSet.size === qubits) return 0;
  const keep = inSet.size <= qubits - inSet.size ? [...inSet].sort((a, b) => a - b) : Array.from({ length: qubits }, (_, q) => q).filter((q) => !inSet.has(q));
  const rest = Array.from({ length: qubits }, (_, q) => q).filter((q) => !keep.includes(q));
  const bit = (q: number) => 1 << (qubits - 1 - q);
  const index = (a: number, b: number) => {
    let x = 0;
    keep.forEach((q, i) => {
      if ((a >> (keep.length - 1 - i)) & 1) x |= bit(q);
    });
    rest.forEach((q, i) => {
      if ((b >> (rest.length - 1 - i)) & 1) x |= bit(q);
    });
    return x;
  };
  const dK = 2 ** keep.length;
  const dR = 2 ** rest.length;
  const idx: number[][] = Array.from({ length: dK }, (_, a) => Array.from({ length: dR }, (_, b) => index(a, b)));
  const A = Array.from({ length: dK }, () => new Array(dK).fill(0));
  const B = Array.from({ length: dK }, () => new Array(dK).fill(0));
  for (let i = 0; i < dK; i++) {
    for (let j = i; j < dK; j++) {
      let re = 0;
      let im = 0;
      for (let l = 0; l < dR; l++) {
        const x = idx[i][l];
        const y = idx[j][l];
        re += state.re[x] * state.re[y] + state.im[x] * state.im[y];
        im += state.im[x] * state.re[y] - state.re[x] * state.im[y];
      }
      A[i][j] = A[j][i] = re;
      B[i][j] = im;
      B[j][i] = -im;
    }
  }
  let s = 0;
  for (const p of hermitianEigenvalues(A, B)) if (p > 1e-15) s -= p * Math.log(p);
  return s;
}

/** A Haar-random d × d unitary: Gram–Schmidt on the columns of a complex Gaussian matrix. Rows of [re, im]. */
export function haarUnitary(d: number, rand: () => number): { re: number[][]; im: number[][] } {
  const re = Array.from({ length: d }, () => Array.from({ length: d }, () => gaussian(rand)));
  const im = Array.from({ length: d }, () => Array.from({ length: d }, () => gaussian(rand)));
  for (let c = 0; c < d; c++) {
    for (let p = 0; p < c; p++) {
      // ⟨u_p, u_c⟩ = Σ conj(u_p) u_c
      let dr = 0;
      let di = 0;
      for (let r = 0; r < d; r++) {
        dr += re[r][p] * re[r][c] + im[r][p] * im[r][c];
        di += re[r][p] * im[r][c] - im[r][p] * re[r][c];
      }
      for (let r = 0; r < d; r++) {
        re[r][c] -= dr * re[r][p] - di * im[r][p];
        im[r][c] -= dr * im[r][p] + di * re[r][p];
      }
    }
    let n = 0;
    for (let r = 0; r < d; r++) n += re[r][c] ** 2 + im[r][c] ** 2;
    const s = 1 / Math.sqrt(n);
    for (let r = 0; r < d; r++) {
      re[r][c] *= s;
      im[r][c] *= s;
    }
  }
  return { re, im };
}

/**
 * The Hayden–Preskill diary (Hayden and Preskill, JHEP 0709:120, 2007), as a computation on qubits.
 *
 * Qubit order: R (a reference that keeps a copy of the diary's information), E (the early
 * radiation, `holeQubits` qubits), then the black hole H (`holeQubits` qubits) and the diary D
 * (1 qubit). R and D start as a Bell pair. For an old hole, past its Page time, each qubit of H
 * starts in a Bell pair with a qubit of E; a young hole starts unentangled, all zeros. A Haar-random
 * unitary then scrambles H ∪ D, and its first k qubits are radiated.
 *
 * Returns, for k = 0 … holeQubits + 1, the mutual information I(R : E ∪ first k), in units of its
 * maximum 2 ln 2: 1 means the diary can be read from the radiation alone.
 */
export function haydenPreskill(holeQubits: number, old: boolean, seed: number): number[] {
  const nE = holeQubits;
  const nB = holeQubits + 1;
  const n = 1 + nE + nB;
  const dim = 2 ** n;
  const dB = 2 ** nB;
  const dE = 2 ** nE;
  // Initial state ψ0[r][e][b], with b = (h, d): D is the last qubit of the block.
  const re0 = new Float64Array(dim);
  for (let r = 0; r < 2; r++) {
    for (let e = 0; e < dE; e++) {
      const h = old ? e : 0;
      if (!old && e !== 0) continue;
      const b = (h << 1) | r;
      re0[(r * dE + e) * dB + b] = old ? 1 / Math.sqrt(2 * dE) : 1 / Math.SQRT2;
    }
  }
  const U = haarUnitary(dB, rng(seed));
  const state = { re: new Float64Array(dim), im: new Float64Array(dim) };
  for (let re = 0; re < 2 * dE; re++) {
    const base = re * dB;
    for (let b = 0; b < dB; b++) {
      let sr = 0;
      let si = 0;
      for (let c = 0; c < dB; c++) {
        const a = re0[base + c];
        if (a === 0) continue;
        sr += U.re[b][c] * a;
        si += U.im[b][c] * a;
      }
      state.re[base + b] = sr;
      state.im[base + b] = si;
    }
  }
  const R = [0];
  const E = Array.from({ length: nE }, (_, i) => 1 + i);
  const out: number[] = [];
  for (let k = 0; k <= nB; k++) {
    const emitted = Array.from({ length: k }, (_, i) => 1 + nE + i);
    const radiation = [...E, ...emitted];
    const sR = subsetEntropy(state, n, R);
    const sRad = subsetEntropy(state, n, radiation);
    const sBoth = subsetEntropy(state, n, [...R, ...radiation]);
    out.push((sR + sRad - sBoth) / (2 * Math.LN2));
  }
  return out;
}

/**
 * A model of the island rule for an evaporating Schwarzschild hole, with entropies in units of
 * the hole's initial entropy S₀ and time t in units of its lifetime τ.
 *
 * The hole's entropy is S₀(1 − t/τ)^(2/3), since S ∝ M² and M ∝ (1 − t/τ)^(1/3). Blackbody
 * radiation carries entropy 4/3 of its energy over its temperature, so radiation emitted into
 * empty space has (4/3)(S₀ − S_hole) of entropy: Hawking's answer, which grows to 4/3 of S₀. The
 * island rule takes the smaller of this and the saddle with an island, whose entropy is very nearly
 * the hole's own: S_rad = min(Hawking, S_hole). Greybody factors, which change the 4/3, are ignored.
 */
export function islandModel(t: number): { hawking: number; hole: number; radiation: number } {
  const u = Math.min(1, Math.max(0, t));
  const hole = (1 - u) ** (2 / 3);
  const hawking = (4 / 3) * (1 - hole);
  return { hawking, hole, radiation: Math.min(hawking, hole) };
}

/** Page time of islandModel, as a fraction of the lifetime: (4/3)(1 − h) = h at h = 4/7. */
export const PAGE_TIME_FRACTION = 1 - (4 / 7) ** 1.5;
