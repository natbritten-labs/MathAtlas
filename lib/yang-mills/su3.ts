/**
 * SU(3) arithmetic: complex 3 × 3 matrices as flat arrays [re, im, re, im, …] in row order, the
 * Gell-Mann matrices, the exponential map, and structure constants computed from commutators.
 */

export type Mat3 = Float64Array;

export const zero3 = (): Mat3 => new Float64Array(18);

export function identity3(): Mat3 {
  const m = zero3();
  m[0] = m[8] = m[16] = 1;
  return m;
}

export function mul3(a: Mat3, b: Mat3): Mat3 {
  const out = zero3();
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let re = 0;
      let im = 0;
      for (let k = 0; k < 3; k++) {
        const p = 2 * (3 * i + k);
        const q = 2 * (3 * k + j);
        re += a[p] * b[q] - a[p + 1] * b[q + 1];
        im += a[p] * b[q + 1] + a[p + 1] * b[q];
      }
      out[2 * (3 * i + j)] = re;
      out[2 * (3 * i + j) + 1] = im;
    }
  }
  return out;
}

export function combine3(a: Mat3, b: Mat3, x: number, y: number): Mat3 {
  const out = zero3();
  for (let i = 0; i < 18; i++) out[i] = x * a[i] + y * b[i];
  return out;
}

export function dagger3(a: Mat3): Mat3 {
  const out = zero3();
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      out[2 * (3 * j + i)] = a[2 * (3 * i + j)];
      out[2 * (3 * j + i) + 1] = -a[2 * (3 * i + j) + 1];
    }
  }
  return out;
}

export const trace3 = (a: Mat3): [number, number] => [a[0] + a[8] + a[16], a[1] + a[9] + a[17]];

/** The largest entry of a − b in absolute value. */
export function distance3(a: Mat3, b: Mat3): number {
  let d = 0;
  for (let i = 0; i < 18; i += 2) d = Math.max(d, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1]));
  return d;
}

/** The Gell-Mann matrices λ₁ … λ₈, with Tr λ_a λ_b = 2δ_ab. */
export const GELL_MANN: readonly Mat3[] = (() => {
  const make = (entries: [number, number, number, number][]) => {
    const m = zero3();
    for (const [i, j, re, im] of entries) {
      m[2 * (3 * i + j)] = re;
      m[2 * (3 * i + j) + 1] = im;
    }
    return m;
  };
  const off = (i: number, j: number) => [
    make([[i, j, 1, 0], [j, i, 1, 0]]),
    make([[i, j, 0, -1], [j, i, 0, 1]]),
  ];
  const s = 1 / Math.sqrt(3);
  return [
    ...off(0, 1),
    make([[0, 0, 1, 0], [1, 1, -1, 0]]),
    ...off(0, 2),
    ...off(1, 2),
    make([[0, 0, s, 0], [1, 1, s, 0], [2, 2, -2 * s, 0]]),
  ];
})();

/** Matrix exponential by scaling and squaring of the Taylor series. */
export function expm3(a: Mat3): Mat3 {
  let size = 0;
  for (let i = 0; i < 18; i++) size = Math.max(size, Math.abs(a[i]));
  const squarings = size > 0.1 ? Math.ceil(Math.log2(size / 0.1)) : 0;
  const x = combine3(a, a, 1 / 2 ** squarings, 0);
  let term = identity3();
  let sum = identity3();
  for (let k = 1; k <= 14; k++) {
    term = combine3(mul3(term, x), x, 1 / k, 0);
    sum = combine3(sum, term, 1, 1);
  }
  for (let k = 0; k < squarings; k++) sum = mul3(sum, sum);
  return sum;
}

/** The link exp(i Σ θ_a λ_a/2). */
export function su3Link(theta: readonly number[]): Mat3 {
  const a = zero3();
  for (let c = 0; c < 8; c++) {
    const t = theta[c] ?? 0;
    if (!t) continue;
    const g = GELL_MANN[c];
    for (let k = 0; k < 18; k += 2) {
      a[k] -= (t / 2) * g[k + 1];
      a[k + 1] += (t / 2) * g[k];
    }
  }
  return expm3(a);
}

/** Act on a colour vector [r, g, b] of complex numbers stored as six reals. */
export function act3(u: Mat3, v: readonly number[]): number[] {
  const out = new Array<number>(6).fill(0);
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 3; k++) {
      const p = 2 * (3 * i + k);
      out[2 * i] += u[p] * v[2 * k] - u[p + 1] * v[2 * k + 1];
      out[2 * i + 1] += u[p] * v[2 * k + 1] + u[p + 1] * v[2 * k];
    }
  }
  return out;
}

const commutator3 = (a: Mat3, b: Mat3): Mat3 => combine3(mul3(a, b), mul3(b, a), 1, -1);

/**
 * f_abc from [λ_a/2, λ_b/2] = i f_abc λ_c/2, so f_abc = −(i/4) Tr([λ_a, λ_b] λ_c). Indices run
 * from 0.
 */
export function structureConstant(a: number, b: number, c: number): number {
  const t = trace3(mul3(commutator3(GELL_MANN[a], GELL_MANN[b]), GELL_MANN[c]));
  const f = t[1] / 4;
  return Math.abs(f) < 1e-14 ? 0 : f;
}

/** Every f_abc, as f[a][b][c]. */
export function structureConstants(): number[][][] {
  return Array.from({ length: 8 }, (_, a) =>
    Array.from({ length: 8 }, (_, b) => Array.from({ length: 8 }, (_, c) => structureConstant(a, b, c))),
  );
}
