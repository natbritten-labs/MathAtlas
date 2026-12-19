/**
 * Instantons of SU(2) Yang–Mills theory on ℝ⁴ (Belavin, Polyakov, Schwartz and Tyupkin, 1975), in
 * units with g = 1: S = ¼∫F^a_{μν}F^a_{μν}, Q = (1/32π²)∫F^a_{μν}F̃^a_{μν}, so S ≥ 8π²|Q| with
 * equality for self-dual fields. Curvatures are computed from the potentials, not quoted.
 */

export type Vec4 = [number, number, number, number];

const EPS3 = (a: number, b: number, c: number) => ((a - b) * (b - c) * (c - a)) / 2;

/** 't Hooft's symbol η^a_{μν}, a = 0…2, μ, ν = 0…3 with 3 the time direction; `sign` −1 gives η̄. */
export function eta(a: number, mu: number, nu: number, sign: 1 | -1 = 1): number {
  if (mu < 3 && nu < 3) return EPS3(a, mu, nu);
  if (mu === 3 && nu === 3) return 0;
  if (nu === 3) return mu === a ? sign : 0;
  return nu === a ? -sign : 0;
}

/** A^a_μ(x) as potential[a][μ]. */
export type Potential = (x: Vec4) => number[][];

/** The one-instanton field of size ρ at the origin, in the gauge where it is smooth everywhere. */
export function bpst(rho: number): Potential {
  return (x) => {
    const r2 = x[0] ** 2 + x[1] ** 2 + x[2] ** 2 + x[3] ** 2;
    const f = 2 / (r2 + rho * rho);
    return [0, 1, 2].map((a) => [0, 1, 2, 3].map((mu) => f * [0, 1, 2, 3].reduce((s, nu) => s + eta(a, mu, nu) * x[nu], 0)));
  };
}

/** F^a_{μν} = ∂_μA^a_ν − ∂_νA^a_μ + ε^{abc}A^b_μA^c_ν, with fourth-order differences for the derivatives. */
export function fieldStrength(A: Potential, x: Vec4, h = 1e-3): number[][][] {
  const d: number[][][] = [];
  for (let mu = 0; mu < 4; mu++) {
    const at = (k: number) => {
      const y = [...x] as Vec4;
      y[mu] += k * h;
      return A(y);
    };
    const [p1, m1, p2, m2] = [at(1), at(-1), at(2), at(-2)];
    d.push(p1.map((row, a) => row.map((_, nu) => (8 * (p1[a][nu] - m1[a][nu]) - (p2[a][nu] - m2[a][nu])) / (12 * h))));
  }
  const A0 = A(x);
  return [0, 1, 2].map((a) => {
    const b = (a + 1) % 3;
    const c = (a + 2) % 3;
    return [0, 1, 2, 3].map((mu) =>
      [0, 1, 2, 3].map((nu) => d[mu][a][nu] - d[nu][a][mu] + A0[b][mu] * A0[c][nu] - A0[c][mu] * A0[b][nu]),
    );
  });
}

/** Action density ¼F² and charge density F·F̃/32π² at a point. */
export function densities(A: Potential, x: Vec4): { action: number; charge: number } {
  const F = fieldStrength(A, x);
  let s = 0;
  let q = 0;
  for (let a = 0; a < 3; a++) {
    for (let mu = 0; mu < 4; mu++) for (let nu = 0; nu < 4; nu++) s += F[a][mu][nu] ** 2;
    q += F[a][0][1] * F[a][2][3] + F[a][1][2] * F[a][0][3] + F[a][2][0] * F[a][1][3];
  }
  return { action: s / 4, charge: (4 * q) / (32 * Math.PI ** 2) };
}

/** Integrate the one-instanton densities over ℝ⁴ by shells: r = ρ tan φ, along a generic direction. */
export function integrateInstanton(rho: number, n = 60): { action: number; charge: number } {
  const unit = bpst(1);
  const dir: Vec4 = [0.5, 0.1, 0.7, 0.5];
  const len = Math.hypot(...dir);
  let action = 0;
  let charge = 0;
  const h = Math.PI / 2 / n;
  for (let i = 0; i < n; i++) {
    const phi = (i + 0.5) * h;
    const r = rho * Math.tan(phi);
    const jac = (2 * Math.PI ** 2 * r ** 3 * rho * h) / Math.cos(phi) ** 2;
    // Work at unit size, where the difference step is well scaled: densities scale as ρ⁻⁴.
    const d = densities(unit, dir.map((c) => ((c / len) * r) / rho) as Vec4);
    action += (jac * d.action) / rho ** 4;
    charge += (jac * d.charge) / rho ** 4;
  }
  return { action, charge };
}

// --- Several instantons on a line ('t Hooft's solution) ---------------------------------------------

export interface Lump {
  /** Position along the time axis, and size. */
  t: number;
  rho: number;
}

/**
 * Charge density of 't Hooft's multi-instanton field A^a_μ = −η̄^a_{μν}∂_ν ln φ with
 * φ = 1 + Σ ρᵢ²/|x − yᵢ|², centres on the time axis, at time t and distance r from the axis. For
 * this family the density is −□² ln φ/(16π²) away from the centres; it is computed here from the
 * derivatives of φ, whose own Laplacian vanishes.
 */
export function lumpDensity(lumps: readonly Lump[], t: number, r: number): number {
  // Jets of φ: value, gradient g, Hessian H and the contractions needed for □² ln φ when □φ = 0:
  // □ ln φ = −|g|²/φ², and □(|g|²/φ²) = 2|H|²/φ² − 8 gHg/φ³ + 6|g|⁴/φ⁴.
  let phi = 1;
  let gt = 0;
  let gr = 0;
  let htt = 0;
  let htr = 0;
  let hrr = 0;
  let hss = 0;
  for (const { t: t0, rho } of lumps) {
    const s = t - t0;
    const d2 = Math.max(s * s + r * r, 1e-5);
    const w = rho * rho;
    phi += w / d2;
    gt -= (2 * w * s) / d2 ** 2;
    gr -= (2 * w * r) / d2 ** 2;
    htt += (8 * w * s * s) / d2 ** 3 - (2 * w) / d2 ** 2;
    htr += (8 * w * s * r) / d2 ** 3;
    hrr += (8 * w * r * r) / d2 ** 3 - (2 * w) / d2 ** 2;
    hss -= (2 * w) / d2 ** 2;
  }
  const g2 = gt * gt + gr * gr;
  const H2 = htt * htt + 2 * htr * htr + hrr * hrr + 2 * hss * hss;
  const gHg = gt * gt * htt + 2 * gt * gr * htr + gr * gr * hrr;
  return (2 * H2 / phi ** 2 - (8 * gHg) / phi ** 3 + (6 * g2 * g2) / phi ** 4) / (16 * Math.PI ** 2);
}

/** ∫ of the density over ℝ⁴ (4π r² dr dt), mapped to a finite grid; tends to the number of lumps. */
export function lumpCharge(lumps: readonly Lump[], n = 220): number {
  const scale = 1.2;
  const h = 1 / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * ((i + 0.5) * h - 0.5);
    const t = scale * Math.tan(a);
    const wt = (scale * Math.PI * h) / Math.cos(a) ** 2;
    for (let j = 0; j < n; j++) {
      const b = (Math.PI / 2) * (j + 0.5) * h;
      const r = scale * Math.tan(b);
      const wr = (scale * (Math.PI / 2) * h) / Math.cos(b) ** 2;
      sum += lumpDensity(lumps, t, r) * 4 * Math.PI * r * r * wt * wr;
    }
  }
  return sum;
}
