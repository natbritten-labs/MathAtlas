/**
 * The compact simple Lie groups, computed from their Cartan matrices: positive roots, dimension,
 * the order of the centre, the dual Coxeter number and the one-loop coefficient that makes every
 * one of them asymptotically free. Used for the clause "for any compact simple gauge group" in the
 * official problem statement.
 */

export type Family = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

/** Ranks at which each family gives a simple group not already listed in another family. */
export const RANKS: Record<Family, readonly number[]> = {
  A: [1, 2, 3, 4, 5, 6, 7],
  B: [2, 3, 4, 5, 6],
  C: [3, 4, 5, 6],
  D: [4, 5, 6, 7],
  E: [6, 7, 8],
  F: [4],
  G: [2],
};

/** Cartan matrix a[i][j] = 2(αᵢ, αⱼ)/(αⱼ, αⱼ), Bourbaki numbering of the Dynkin diagram. */
export function cartanMatrix(family: Family, rank: number): number[][] {
  const a = Array.from({ length: rank }, (_, i) => Array.from({ length: rank }, (_, j): number => (i === j ? 2 : 0)));
  const bond = (i: number, j: number, ij = -1, ji = -1) => {
    a[i][j] = ij;
    a[j][i] = ji;
  };
  if (family === 'E') {
    bond(0, 2);
    bond(1, 3);
    for (let i = 2; i < rank - 1; i++) bond(i, i + 1);
    return a;
  }
  if (family === 'G') {
    bond(0, 1, -1, -3);
    return a;
  }
  for (let i = 0; i < rank - 1; i++) bond(i, i + 1);
  if (family === 'B' && rank > 1) bond(rank - 2, rank - 1, -2, -1);
  if (family === 'C' && rank > 1) bond(rank - 2, rank - 1, -1, -2);
  if (family === 'D') {
    bond(rank - 2, rank - 1, 0, 0);
    bond(rank - 3, rank - 1);
  }
  if (family === 'F') bond(1, 2, -2, -1);
  return a;
}

/** Positive roots in the basis of simple roots, grown level by level with root strings. */
export function positiveRoots(cartan: number[][]): number[][] {
  const n = cartan.length;
  const key = (r: number[]) => r.join(',');
  const roots: number[][] = [];
  const seen = new Set<string>();
  for (let i = 0; i < n; i++) {
    const r = Array.from({ length: n }, (_, j) => (i === j ? 1 : 0));
    roots.push(r);
    seen.add(key(r));
  }
  for (let k = 0; k < roots.length; k++) {
    const r = roots[k];
    for (let i = 0; i < n; i++) {
      // r + αᵢ is a root when the αᵢ-string through r still has room above r: q = p − ⟨r, αᵢ⟩ > 0.
      let p = 0;
      const down = r.slice();
      for (;;) {
        down[i]--;
        if (!seen.has(key(down))) break;
        p++;
      }
      let pairing = 0;
      for (let j = 0; j < n; j++) pairing += r[j] * cartan[j][i];
      if (p - pairing <= 0) continue;
      const up = r.slice();
      up[i]++;
      if (!seen.has(key(up))) {
        seen.add(key(up));
        roots.push(up);
      }
    }
  }
  return roots;
}

/** Determinant by fraction-free elimination; exact for the small integer matrices used here. */
export function determinant(m: number[][]): number {
  const a = m.map((r) => r.slice());
  const n = a.length;
  let sign = 1;
  let prev = 1;
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === 0) {
      const s = a.findIndex((row, i) => i > k && row[k] !== 0);
      if (s < 0) return 0;
      [a[k], a[s]] = [a[s], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / prev;
    prev = a[k][k];
  }
  return sign * a[n - 1][n - 1];
}

/** Squared lengths of the simple roots, scaled so that the long ones have length² 2. */
function rootLengths(cartan: number[][]): number[] {
  const n = cartan.length;
  const len = new Array<number>(n).fill(0);
  len[0] = 1;
  const queue = [0];
  while (queue.length) {
    const i = queue.shift()!;
    for (let j = 0; j < n; j++) {
      if (len[j] || cartan[i][j] === 0) continue;
      // a[i][j]/a[j][i] = (αᵢ, αᵢ)/(αⱼ, αⱼ)
      len[j] = (len[i] * cartan[j][i]) / cartan[i][j];
      queue.push(j);
    }
  }
  const max = Math.max(...len);
  return len.map((l) => (2 * l) / max);
}

export interface GroupFacts {
  family: Family;
  rank: number;
  name: string;
  /** Number of positive roots. */
  positive: number;
  /** Dimension of the group: how many kinds of gluon the theory has. */
  dimension: number;
  /** Order of the centre of the simply connected group, det of the Cartan matrix. */
  centre: number;
  /** Dual Coxeter number h∨, the quadratic Casimir C_A of the gluons. */
  dualCoxeter: number;
  /** 11 C_A / 3, the one-loop coefficient: positive means asymptotically free. */
  b0: number;
}

export function groupName(family: Family, rank: number): string {
  if (family === 'A') return `SU(${rank + 1})`;
  if (family === 'B') return `Spin(${2 * rank + 1})`;
  if (family === 'C') return `Sp(${rank})`;
  if (family === 'D') return `Spin(${2 * rank})`;
  return `${family}${'₀₁₂₃₄₅₆₇₈₉'[rank]}`;
}

export function groupFacts(family: Family, rank: number): GroupFacts {
  const cartan = cartanMatrix(family, rank);
  const roots = positiveRoots(cartan);
  const highest = roots.reduce((best, r) => (r.reduce((s, x) => s + x, 0) > best.reduce((s, x) => s + x, 0) ? r : best));
  const len = rootLengths(cartan);
  // h∨ = 1 + Σ (comarks), with comark = mark × (αᵢ, αᵢ)/2 when long roots have length² 2.
  const dualCoxeter = Math.round(1 + highest.reduce((s, m, i) => s + (m * len[i]) / 2, 0));
  return {
    family,
    rank,
    name: groupName(family, rank),
    positive: roots.length,
    dimension: 2 * roots.length + rank,
    centre: Math.round(determinant(cartan)),
    dualCoxeter,
    b0: (11 * dualCoxeter) / 3,
  };
}

/** Project a root on two directions, for drawing: the Coxeter plane of the root system. */
export function coxeterProjection(family: Family, rank: number): { x: number; y: number; long: boolean }[] {
  const cartan = cartanMatrix(family, rank);
  const roots = positiveRoots(cartan);
  if (rank === 1)
    return [
      { x: 1, y: 0, long: true },
      { x: -1, y: 0, long: true },
    ];
  const len = rootLengths(cartan);
  // Gram matrix (αᵢ, αⱼ) and a Cholesky factor: rows of L are the simple roots in ℝⁿ.
  const n = rank;
  const gram = cartan.map((row) => row.map((v, j) => (v * len[j]) / 2));
  const L = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = gram[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(Math.max(s, 0)) : s / L[j][j];
    }
  }
  // Coxeter element: the product of the simple reflections. Its invariant plane for the eigenvalue
  // e^{2πi/h} is found by averaging e^{−2πik/h} cᵏ v over the orbit of a vector.
  const reflect = (v: number[], i: number) => {
    let d = 0;
    for (let k = 0; k < n; k++) d += v[k] * L[i][k];
    const f = (2 * d) / len[i];
    return v.map((x, k) => x - f * L[i][k]);
  };
  const h = (2 * roots.length) / n;
  const re = new Array<number>(n).fill(0);
  const im = new Array<number>(n).fill(0);
  let v = L[0].map((x, k) => x + 0.37 * L[n - 1][k] + 0.11 * k);
  for (let k = 0; k < h; k++) {
    const c = Math.cos((2 * Math.PI * k) / h);
    const s = Math.sin((2 * Math.PI * k) / h);
    for (let a = 0; a < n; a++) {
      re[a] += c * v[a];
      im[a] += s * v[a];
    }
    for (let i = 0; i < n; i++) v = reflect(v, i);
  }
  const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
  const nr = Math.sqrt(dot(re, re)) || 1;
  const e1 = re.map((x) => x / nr);
  const proj = dot(im, e1);
  const o = im.map((x, i) => x - proj * e1[i]);
  const no = Math.sqrt(dot(o, o)) || 1;
  const e2 = o.map((x) => x / no);
  const out: { x: number; y: number; long: boolean }[] = [];
  for (const r of roots) {
    const vec = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) vec[k] += r[i] * L[i][k];
    const x = dot(vec, e1);
    const y = dot(vec, e2);
    const long = dot(vec, vec) > 1.99;
    out.push({ x, y, long }, { x: -x, y: -y, long });
  }
  // Turn the picture so that its first root points straight up.
  const size = Math.hypot(out[0].x, out[0].y);
  const [c, s] = [out[0].y / size, out[0].x / size];
  return out.map((p) => ({ x: c * p.x - s * p.y, y: s * p.x + c * p.y, long: p.long }));
}
