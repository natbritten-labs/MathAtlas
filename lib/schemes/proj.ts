/**
 * Proj of a graded ring, in its smallest interesting case: a conic in P²
 * given by a homogeneous quadratic F(x₀, x₁, x₂). The chart D₊(x_i) is
 * Spec k[x₀/x_i, x₁/x_i, x₂/x_i]/(F/x_i²), the affine conic you get by setting
 * x_i = 1. Over R the cone F = 0 in R³ meets the plane x_i = 1 in that conic,
 * and the lines of the cone lying in x_i = 0 are its points at infinity.
 */

/** A real ternary quadratic form as a symmetric 3×3 matrix: F(v) = vᵀ A v. */
export type QuadForm = [[number, number, number], [number, number, number], [number, number, number]];

export function evalForm(A: QuadForm, v: [number, number, number]): number {
  let s = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += A[i][j] * v[i] * v[j];
  return s;
}

/**
 * Dehomogenise in chart i: the affine quadratic in the two other coordinates
 * u, v (in increasing index order), as coefficients of
 * a·u² + b·uv + c·v² + d·u + e·v + f.
 */
export function dehomogenise(A: QuadForm, i: number) {
  const [j, k] = [0, 1, 2].filter((m) => m !== i);
  return {
    vars: [j, k] as [number, number],
    a: A[j][j],
    b: 2 * A[j][k],
    c: A[k][k],
    d: 2 * A[i][j],
    e: 2 * A[i][k],
    f: A[i][i],
  };
}

/** Name of the real affine conic a·u² + b·uv + c·v² + … by its discriminant b² − 4ac. */
export function affineConicType(A: QuadForm, i: number): 'ellipse' | 'parabola' | 'hyperbola' {
  const { a, b, c } = dehomogenise(A, i);
  const disc = b * b - 4 * a * c;
  if (Math.abs(disc) < 1e-12) return 'parabola';
  return disc < 0 ? 'ellipse' : 'hyperbola';
}

/**
 * Real points at infinity of chart i: directions in the plane x_i = 0 on the
 * cone, i.e. real roots of the binary form F restricted to x_i = 0. Returns
 * the count (0, 1 or 2) — the same as the number of asymptotic directions.
 */
export function pointsAtInfinity(A: QuadForm, i: number): number {
  const { a, b, c } = dehomogenise(A, i);
  const disc = b * b - 4 * a * c;
  if (Math.abs(disc) < 1e-12) return a === 0 && b === 0 && c === 0 ? Infinity : 1;
  return disc > 0 ? 2 : 0;
}

export interface ConicPreset {
  id: string;
  label: string;
  formula: string;
  A: QuadForm;
}

export const CONICS: ConicPreset[] = [
  { id: 'circle', label: 'x² + y² = z²', formula: 'x² + y² − z²', A: [[1, 0, 0], [0, 1, 0], [0, 0, -1]] },
  { id: 'parabola', label: 'xz = y²', formula: 'xz − y²', A: [[0, 0, 0.5], [0, -1, 0], [0.5, 0, 0]] },
  { id: 'hyperbola', label: 'xy = z²', formula: 'xy − z²', A: [[0, 0.5, 0], [0.5, 0, 0], [0, 0, -1]] },
];

/**
 * Points on the real cone F = 0 as a family of lines through the origin:
 * a unit direction for each sample angle, found by intersecting the cone with
 * the unit sphere. Works for any indefinite non-degenerate form (signature
 * (2,1) or (1,2)): each direction is found by solving F(cosθ·e₁ + sinθ·e₂ + s·e₃) = 0
 * in the eigenbasis of A.
 */
export function coneDirections(A: QuadForm, samples: number): [number, number, number][] {
  const eig = symmetricEigen(A);
  const { vectors } = eig;
  // F and −F cut out the same cone, so flip the sign to get two positive eigenvalues and one negative
  const values = eig.values.filter((v) => v < 0).length >= 2 ? eig.values.map((v) => -v) : eig.values;
  const neg = values.findIndex((v) => v < 0);
  const pos = [0, 1, 2].filter((m) => m !== neg);
  if (neg < 0 || pos.some((m) => values[m] <= 0)) return [];
  const out: [number, number, number][] = [];
  for (let k = 0; k < samples; k++) {
    const th = (2 * Math.PI * k) / samples;
    // λ₁ (cos θ / √λ₁)² + λ₂ (sin θ / √λ₂)² = 1 = −λ₃ s² ⇒ s = 1/√(−λ₃)
    const c1 = Math.cos(th) / Math.sqrt(values[pos[0]]);
    const c2 = Math.sin(th) / Math.sqrt(values[pos[1]]);
    const c3 = 1 / Math.sqrt(-values[neg]);
    const v: [number, number, number] = [0, 0, 0];
    for (let r = 0; r < 3; r++) v[r] = c1 * vectors[r][pos[0]] + c2 * vectors[r][pos[1]] + c3 * vectors[r][neg];
    const len = Math.hypot(...v);
    out.push([v[0] / len, v[1] / len, v[2] / len]);
  }
  return out;
}

/** Jacobi eigenvalue algorithm for a symmetric 3×3 matrix; eigenvectors are columns. */
export function symmetricEigen(A: QuadForm): { values: number[]; vectors: number[][] } {
  const a = A.map((row) => [...row]);
  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let sweep = 0; sweep < 50; sweep++) {
    let off = 0;
    for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) off += a[p][q] ** 2;
    if (off < 1e-20) break;
    for (let p = 0; p < 3; p++) {
      for (let q = p + 1; q < 3; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < 3; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < 3; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < 3; k++) {
          const vkp = v[k][p];
          const vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  return { values: [a[0][0], a[1][1], a[2][2]], vectors: v };
}
