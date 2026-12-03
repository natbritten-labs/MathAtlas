/**
 * The three ideas of Perelman’s proof, computed on the rotationally symmetric flows of `ricci.ts`.
 *
 * ## 1. A quantity that only goes up: Perelman’s λ
 *
 * Perelman’s F-functional is F(g, f) = ∫ (R + |∇f|²) e^{−f} dV. Writing u = e^{−f/2} it becomes
 * ∫ (4|∇u|² + R u²) dV, and minimising over u with ∫ u² dV = 1 gives
 *
 *     λ(g) = the smallest eigenvalue of −4Δ + R,
 *
 * which Perelman proved never decreases under Ricci flow: dλ/dt ≥ (2/3)λ² on a 3-manifold when λ > 0,
 * and in general dλ/dt = 2∫|Ric + Hess f|² e^{−f} dV ≥ 0 for the minimiser f.
 *
 * On the warped product g = ds² + ψ(s)² g_{Sⁿ} the isometry group SO(n + 1) rotates every slice. The
 * smallest eigenvalue of a Schrödinger operator on a connected closed manifold is simple and its
 * eigenfunction can be taken positive; an isometry maps it to another positive eigenfunction for the
 * same eigenvalue, hence to itself. So the minimiser is radial, u = u(s), and λ is the smallest
 * eigenvalue of the weighted Sturm–Liouville problem
 *
 *     −4 ψ⁻ⁿ (ψⁿ u_s)_s + R u = λ u,     with Rayleigh quotient ∫ (4u_s² + R u²) ψⁿ ds / ∫ u² ψⁿ ds.
 *
 * It is discretised by linear finite elements on the solver’s own nodes (poles included, where the
 * weight ψⁿ vanishes and no boundary condition is needed) with a lumped mass matrix: edge stiffness
 * 4·mean(ψⁿ)/ℓ, node mass ∫ ψⁿ ds over the half edges beside it (both integrals exact for ψ linear on
 * each edge). Symmetrised by the masses this is a symmetric tridiagonal matrix, whose smallest
 * eigenvalue is found by Sturm-sequence bisection and whose eigenvector by inverse iteration. On a
 * round sphere R is constant, the constant function is the minimiser and λ = R exactly
 * (n(n + 1)/r²: 2/r² on S², 6/r² on S³).
 *
 * ## 2. No local collapsing
 *
 * At the curvature scale r = |Rm|^{−1/2} (|Rm| the largest |sectional curvature| at the point) Perelman
 * proved that Vol B(x, r)/r³ ≥ κ > 0 along any Ricci flow on a closed 3-manifold, for finite time.
 * `neckRatio` measures it at a point of the thinnest neck. The geodesic ball is computed exactly in
 * the following sense: for x = (s₀, p₀), the map (s, p) ↦ (s, θ = angle from p₀ on Sⁿ) is
 * 1-Lipschitz onto the half-strip with metric ds² + ψ(s)² dθ² and is the identity on the half-plane
 * through p₀, so the distance from x to (s, p) is the distance from (s₀, 0) to (s, θ) in that 2D
 * metric. That distance is found by the fast marching method on an (s, θ) grid, and the volume of
 * {d < r} is ∫∫ ω_{n−1} ψⁿ sinⁿ⁻¹θ ds dθ.
 *
 * Berger spheres are the opposite: S³ with the Hopf circles shrunk by a factor ε (g_ε = ε²σ₁² + σ₂² +
 * σ₃²). The Hopf map to the 2-sphere of radius ½ is a Riemannian submersion with totally geodesic
 * fibres of length 2πε; the sectional curvatures are ε² (planes containing the fibre) and 4 − 3ε²
 * (the horizontal plane), so for ε ≤ 1 the curvature stays at most 4 while the volume 2π²ε goes to 0.
 * A ball B(x, r) lies inside the preimage of the base disc of radius r and contains the preimage of
 * the base disc of radius r − πε (go along the fibre at most half its length), which gives tight
 * bounds on Vol B(x, r)/r³ as ε → 0: both are linear in ε. That is collapsing with bounded curvature.
 *
 * ## 3. Extinction
 *
 * Exact Ricci flows of four model spaces (round S³, round S² × S¹, a flat 3-torus, a hyperbolic
 * manifold), and a simple surgery run on a 3-sphere dumbbell: flow until a neck is thin, cut it,
 * cap both sides with round hemispheres, and keep flowing every piece until it vanishes.
 */

import {
  advance,
  cloneState,
  embedProfile,
  fromProfile,
  profile,
  thinnestNeck,
  volume,
  type FlowStatus,
  type RicciState,
} from './ricci';

// ---------------------------------------------------------------------------------------------------
// λ: the smallest eigenvalue of −4Δ + R

/** Mean of ψⁿ over an edge on which ψ runs linearly from a to b: ∫₀¹ (a + (b − a)τ)ⁿ dτ. */
function meanPower(a: number, b: number, n: number): number {
  const d = b - a;
  if (Math.abs(d) < 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1e-300)) return ((a + b) / 2) ** n;
  return (b ** (n + 1) - a ** (n + 1)) / ((n + 1) * d);
}

export interface LambdaResult {
  /** λ of the true (unrescaled) metric. */
  lambda: number;
  /** Arclength of each node from the first pole, in the stored metric (as `profile` gives it). */
  s: Float64Array;
  /** The minimiser u (the ground state of −4Δ + R), positive, scaled so its largest value is 1. */
  u: Float64Array;
  /** Scalar curvature at each node, in the stored metric. */
  scalar: Float64Array;
}

/** Number of eigenvalues of the symmetric tridiagonal matrix (diag a, off-diagonal b) below x. */
function sturmCount(a: Float64Array, b: Float64Array, x: number): number {
  let count = 0;
  let q = 1;
  for (let i = 0; i < a.length; i++) {
    q = a[i] - x - (i > 0 ? (b[i - 1] * b[i - 1]) / q : 0);
    if (q === 0) q = -1e-300;
    if (q < 0) count++;
  }
  return count;
}

/** Solve (T − σI) y = rhs for symmetric tridiagonal T by the Thomas algorithm. Null if it breaks down. */
function solveShifted(a: Float64Array, b: Float64Array, sigma: number, rhs: Float64Array): Float64Array | null {
  const m = a.length;
  const c = new Float64Array(m);
  const d = new Float64Array(m);
  let denom = a[0] - sigma;
  if (denom === 0) return null;
  c[0] = m > 1 ? b[0] / denom : 0;
  d[0] = rhs[0] / denom;
  for (let i = 1; i < m; i++) {
    denom = a[i] - sigma - b[i - 1] * c[i - 1];
    if (denom === 0 || !Number.isFinite(denom)) return null;
    c[i] = i < m - 1 ? b[i] / denom : 0;
    d[i] = (rhs[i] - b[i - 1] * d[i - 1]) / denom;
  }
  const y = new Float64Array(m);
  y[m - 1] = d[m - 1];
  for (let i = m - 2; i >= 0; i--) y[i] = d[i] - c[i] * y[i + 1];
  return y;
}

/**
 * Perelman’s λ for a rotationally symmetric metric, with its minimiser, or null for a degenerate state
 * (non-finite curvature, a non-positive radius or edge, too few nodes).
 */
export function perelmanLambda(state: RicciState): LambdaResult | null {
  const { n, psi, len } = state;
  const N = len.length;
  if (N < 4 || psi.length !== N + 1) return null;
  for (let i = 0; i < N; i++) if (!(len[i] > 0) || !Number.isFinite(len[i])) return null;
  for (let i = 1; i < N; i++) if (!(psi[i] > 0) || !Number.isFinite(psi[i])) return null;
  const p = profile(state);
  if (!Array.from(p.scalar).every(Number.isFinite)) return null;

  const mass = new Float64Array(N + 1);
  const stiff = new Float64Array(N);
  for (let e = 0; e < N; e++) {
    const a = psi[e];
    const b = psi[e + 1];
    const mid = (a + b) / 2;
    stiff[e] = (4 * meanPower(a, b, n)) / len[e];
    mass[e] += (len[e] / 2) * meanPower(a, mid, n);
    mass[e + 1] += (len[e] / 2) * meanPower(mid, b, n);
  }
  for (let i = 0; i <= N; i++) if (!(mass[i] > 0)) return null;

  const diag = new Float64Array(N + 1);
  const off = new Float64Array(N);
  for (let i = 0; i <= N; i++) {
    const k = (i > 0 ? stiff[i - 1] : 0) + (i < N ? stiff[i] : 0);
    diag[i] = k / mass[i] + p.scalar[i];
  }
  for (let e = 0; e < N; e++) off[e] = -stiff[e] / Math.sqrt(mass[e] * mass[e + 1]);

  // Gershgorin bounds, then bisection on the Sturm count for the smallest eigenvalue.
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= N; i++) {
    const r = (i > 0 ? Math.abs(off[i - 1]) : 0) + (i < N ? Math.abs(off[i]) : 0);
    lo = Math.min(lo, diag[i] - r);
    hi = Math.max(hi, diag[i] + r);
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  for (let it = 0; it < 200; it++) {
    const mid = (lo + hi) / 2;
    if (sturmCount(diag, off, mid) >= 1) hi = mid;
    else lo = mid;
    if (hi - lo <= 1e-14 * Math.max(1, Math.abs(hi))) break;
  }
  const lam = (lo + hi) / 2;

  // Inverse iteration just below λ: T − σI is positive definite there, so Thomas is stable.
  const sigma = lam - 1e-7 * Math.max(1, Math.abs(lam));
  let y: Float64Array | null = new Float64Array(N + 1).fill(1);
  for (let it = 0; it < 4 && y; it++) {
    y = solveShifted(diag, off, sigma, y);
    if (!y) break;
    let norm = 0;
    for (let i = 0; i <= N; i++) norm = Math.max(norm, Math.abs(y[i]));
    if (!(norm > 0) || !Number.isFinite(norm)) return null;
    for (let i = 0; i <= N; i++) y[i] /= norm;
  }
  if (!y) return null;
  const u = new Float64Array(N + 1);
  let umax = 0;
  for (let i = 0; i <= N; i++) {
    u[i] = Math.abs(y[i]) / Math.sqrt(mass[i]);
    umax = Math.max(umax, u[i]);
  }
  if (!(umax > 0)) return null;
  for (let i = 0; i <= N; i++) u[i] /= umax;
  const lambda = lam * state.scale * state.scale;
  if (!Number.isFinite(lambda)) return null;
  return { lambda, s: p.s, u, scalar: p.scalar };
}

/**
 * The F-functional’s Rayleigh quotient ∫ (4u_s² + R u²) ψⁿ ds / ∫ u² ψⁿ ds for a trial function u on
 * the nodes (same discretisation as `perelmanLambda`; true metric). Every trial gives at least λ.
 * Null for a degenerate state or a zero trial.
 */
export function rayleighQuotient(state: RicciState, u: ArrayLike<number>): number | null {
  const { n, psi, len } = state;
  const N = len.length;
  if (u.length !== N + 1) return null;
  const p = profile(state);
  let num = 0;
  let den = 0;
  for (let e = 0; e < N; e++) {
    const a = psi[e];
    const b = psi[e + 1];
    const mid = (a + b) / 2;
    const du = u[e + 1] - u[e];
    num += (4 * meanPower(a, b, n) * du * du) / len[e];
    const m0 = (len[e] / 2) * meanPower(a, mid, n);
    const m1 = (len[e] / 2) * meanPower(mid, b, n);
    num += p.scalar[e] * u[e] * u[e] * m0 + p.scalar[e + 1] * u[e + 1] * u[e + 1] * m1;
    den += u[e] * u[e] * m0 + u[e + 1] * u[e + 1] * m1;
  }
  const q = (num / den) * state.scale * state.scale;
  return den > 0 && Number.isFinite(q) ? q : null;
}

// ---------------------------------------------------------------------------------------------------
// Geodesic balls and the κ-noncollapsing ratio

/** Volume of a geodesic ball of radius ρ in the unit round 3-sphere: π(2ρ − sin 2ρ) for ρ ≤ π. */
export function unitS3BallVolume(rho: number): number | null {
  if (!(rho >= 0) || !Number.isFinite(rho)) return null;
  const r = Math.min(rho, Math.PI);
  return Math.PI * (2 * r - Math.sin(2 * r));
}

/** Area of the unit sphere S^{k} (k = 0: 2 points, 1: 2π, 2: 4π). */
function sphereArea(k: number): number {
  return k === 0 ? 2 : k === 1 ? 2 * Math.PI : k === 2 ? 4 * Math.PI : 2 * Math.PI ** 2;
}

/** A tiny binary min-heap of grid indices keyed by a distance array. */
class Heap {
  private items: number[] = [];
  constructor(private key: Float64Array) {}
  get size() {
    return this.items.length;
  }
  push(i: number) {
    const a = this.items;
    a.push(i);
    let k = a.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (this.key[a[p]] <= this.key[a[k]]) break;
      [a[p], a[k]] = [a[k], a[p]];
      k = p;
    }
  }
  pop(): number {
    const a = this.items;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < a.length && this.key[a[l]] < this.key[a[m]]) m = l;
        if (r < a.length && this.key[a[r]] < this.key[a[m]]) m = r;
        if (m === k) break;
        [a[m], a[k]] = [a[k], a[m]];
        k = m;
      }
    }
    return top;
  }
}

/**
 * Volume of the geodesic ball of radius `radius` about a point on the slice at node `index`, in the
 * stored metric of `state`, by fast marching on an (s, θ) grid (see the header). `grid` is the number
 * of cells along each side. First order: about 2.5% low on 120 cells, converging slowly; it is the
 * independent check on `ballVolumeByShooting` and its fallback. Null for a bad index (a pole) or
 * radius, or a degenerate state.
 */
export function ballVolumeByMarching(state: RicciState, index: number, radius: number, grid = 120): number | null {
  const { n, psi, len } = state;
  const N = len.length;
  if (!Number.isInteger(index) || index < 1 || index >= N || !(radius > 0) || !Number.isFinite(radius)) return null;
  if (!Number.isInteger(grid) || grid < 8 || grid > 1000) return null;
  for (let i = 1; i < N; i++) if (!(psi[i] > 0) || !Number.isFinite(psi[i])) return null;
  const s = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) s[i + 1] = s[i] + len[i];
  const L = s[N];
  const s0 = s[index];
  const sLo = Math.max(0, s0 - radius);
  const sHi = Math.min(L, s0 + radius);
  // ψ by linear interpolation along the meridian.
  let k = 0;
  const psiAt = (x: number) => {
    while (k > 0 && s[k] > x) k--;
    while (k < N - 1 && s[k + 1] < x) k++;
    const u = Math.min(1, Math.max(0, (x - s[k]) / (s[k + 1] - s[k])));
    return psi[k] + u * (psi[k + 1] - psi[k]);
  };
  const ms = grid;
  const hs = (sHi - sLo) / ms;
  // The source sits on a grid node.
  const i0 = Math.round((s0 - sLo) / hs);
  const sGrid = new Float64Array(ms + 1);
  for (let i = 0; i <= ms; i++) sGrid[i] = Math.min(sHi, Math.max(sLo, s0 + (i - i0) * hs));
  const psiGrid = new Float64Array(ms + 1);
  let psiMin = Infinity;
  for (let i = 0; i <= ms; i++) {
    psiGrid[i] = psiAt(sGrid[i]);
    psiMin = Math.min(psiMin, psiGrid[i]);
  }
  const thetaMax = psiMin > 0 ? Math.min(Math.PI, (1.05 * radius) / psiMin) : Math.PI;
  const mt = grid;
  const ht = thetaMax / mt;
  const W = mt + 1;
  const T = new Float64Array((ms + 1) * W).fill(Infinity);
  const frozen = new Uint8Array((ms + 1) * W);
  const heap = new Heap(T);
  // Seed a small neighbourhood with the local (nearly Euclidean) distance.
  const seedR = 2;
  for (let di = -seedR; di <= seedR; di++)
    for (let j = 0; j <= seedR; j++) {
      const i = i0 + di;
      if (i < 0 || i > ms || j > mt) continue;
      const ds = sGrid[i] - s0;
      const pm = (psiGrid[i] + psiGrid[i0]) / 2;
      const d = Math.hypot(ds, pm * j * ht);
      const id = i * W + j;
      T[id] = d;
      heap.push(id);
    }
  const update = (i: number, j: number) => {
    const id = i * W + j;
    if (frozen[id]) return;
    const a = Math.min(i > 0 ? T[id - W] : Infinity, i < ms ? T[id + W] : Infinity);
    const b = Math.min(j > 0 ? T[id - 1] : Infinity, j < mt ? T[id + 1] : Infinity);
    const kt = psiGrid[i] * ht;
    let t: number;
    if (!(kt > 1e-14)) t = Math.min(a + hs, b);
    else if (!Number.isFinite(b)) t = a + hs;
    else if (!Number.isFinite(a)) t = b + kt;
    else {
      // ((t − a)/hs)² + ((t − b)/kt)² = 1, taking the larger root if it is upwind of both.
      const A = 1 / (hs * hs) + 1 / (kt * kt);
      const B = -2 * (a / (hs * hs) + b / (kt * kt));
      const C = (a * a) / (hs * hs) + (b * b) / (kt * kt) - 1;
      const disc = B * B - 4 * A * C;
      const root = disc >= 0 ? (-B + Math.sqrt(disc)) / (2 * A) : NaN;
      t = Number.isFinite(root) && root >= Math.max(a, b) ? root : Math.min(a + hs, b + kt);
    }
    if (t < T[id]) {
      T[id] = t;
      heap.push(id);
    }
  };
  while (heap.size) {
    const id = heap.pop();
    if (frozen[id]) continue;
    frozen[id] = 1;
    if (T[id] > 1.5 * radius) break;
    const i = Math.floor(id / W);
    const j = id - i * W;
    if (i > 0) update(i - 1, j);
    if (i < ms) update(i + 1, j);
    if (j > 0) update(i, j - 1);
    if (j < mt) update(i, j + 1);
  }
  // Integrate ω_{n−1} ψⁿ sinⁿ⁻¹θ over {T < radius}, cell by cell with 4 × 4 sub-samples of bilinear T.
  const sub = 4;
  let vol = 0;
  for (let i = 0; i < ms; i++) {
    const cellS = sGrid[i + 1] - sGrid[i];
    if (!(cellS > 0)) continue;
    for (let j = 0; j < mt; j++) {
      const t00 = T[i * W + j];
      const t10 = T[(i + 1) * W + j];
      const t01 = T[i * W + j + 1];
      const t11 = T[(i + 1) * W + j + 1];
      if (Math.min(t00, t10, t01, t11) >= radius) continue;
      for (let a = 0; a < sub; a++)
        for (let b = 0; b < sub; b++) {
          const u = (a + 0.5) / sub;
          const v = (b + 0.5) / sub;
          const tt = (1 - u) * (1 - v) * t00 + u * (1 - v) * t10 + (1 - u) * v * t01 + u * v * t11;
          if (!(tt < radius)) continue;
          const pv = psiGrid[i] + u * (psiGrid[i + 1] - psiGrid[i]);
          const th = (j + v) * ht;
          vol += (cellS / sub) * (ht / sub) * pv ** n * Math.sin(th) ** (n - 1);
        }
    }
  }
  vol *= sphereArea(n - 1);
  return Number.isFinite(vol) && vol > 0 ? vol : null;
}

/**
 * Volume of the same geodesic ball by shooting geodesics: in the half-strip with metric ds² + ψ²dθ²,
 * geodesics leave (s₀, 0) at every angle α ∈ [0, π] (s̈ = ψψ′θ̇², θ̈ = −2(ψ′/ψ)ṡθ̇, RK4, ψ and ψ′
 * interpolated from the nodes), and the ball is swept out by them up to length `radius`, with 2D area
 * element ψ|ṡ ∂_αθ − θ̇ ∂_α s| dσ dα and volume weight ω_{n−1}(ψ sin θ)^{n−1} on top. Second order
 * accurate. Valid while no two of these geodesics cross before `radius` (no cut point), and while they
 * stay away from the poles and from θ = π (where the half-strip folds); returns null if any of that
 * fails, or for a bad index, radius or state.
 */
export function ballVolumeByShooting(state: RicciState, index: number, radius: number, rays = 240, steps = 160): number | null {
  const { n, psi, len } = state;
  const N = len.length;
  if (!Number.isInteger(index) || index < 1 || index >= N || !(radius > 0) || !Number.isFinite(radius)) return null;
  if (!Number.isInteger(rays) || rays < 8 || !Number.isInteger(steps) || steps < 8) return null;
  for (let i = 1; i < N; i++) if (!(psi[i] > 0) || !Number.isFinite(psi[i])) return null;
  const p = profile(state);
  const s = p.s;
  const dpsi = p.psiS;
  if (!Array.from(dpsi).every(Number.isFinite)) return null;
  // Stay a few edges clear of the poles, where ψ → 0 and the polar coordinates on the slice degenerate.
  const sMin = s[Math.min(2, N)];
  const sMax = s[Math.max(N - 2, 0)];
  let k = 0;
  const at = (x: number): [number, number] => {
    while (k > 0 && s[k] > x) k--;
    while (k < N - 1 && s[k + 1] < x) k++;
    const u = Math.min(1, Math.max(0, (x - s[k]) / (s[k + 1] - s[k])));
    return [psi[k] + u * (psi[k + 1] - psi[k]), dpsi[k] + u * (dpsi[k + 1] - dpsi[k])];
  };
  const h = radius / steps;
  const s0 = s[index];
  const psi0 = psi[index];
  // Positions (s, θ) and velocities along each ray at the midpoints of the σ steps.
  const M = rays + 1;
  const S = new Float64Array(M * steps);
  const TH = new Float64Array(M * steps);
  const SD = new Float64Array(M * steps);
  const THD = new Float64Array(M * steps);
  const f = (y: number[]): number[] => {
    const [ps, pd] = at(y[0]);
    return [y[2], y[3], ps * pd * y[3] * y[3], (-2 * pd * y[2] * y[3]) / ps];
  };
  const rk4 = (y: number[], dt: number): number[] => {
    const k1 = f(y);
    const k2 = f(y.map((v, i) => v + (dt / 2) * k1[i]));
    const k3 = f(y.map((v, i) => v + (dt / 2) * k2[i]));
    const k4 = f(y.map((v, i) => v + dt * k3[i]));
    return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  };
  for (let a = 0; a < M; a++) {
    const alpha = (Math.PI * a) / rays;
    // Unit speed: ṡ² + ψ²θ̇² = 1.
    let y = [s0, 0, Math.cos(alpha), Math.sin(alpha) / psi0];
    for (let j = 0; j < steps; j++) {
      const mid = rk4(y, h / 2);
      const id = a * steps + j;
      S[id] = mid[0];
      TH[id] = mid[1];
      SD[id] = mid[2];
      THD[id] = mid[3];
      if (!(mid[0] > sMin && mid[0] < sMax) || !(mid[1] >= -1e-12 && mid[1] < Math.PI - 1e-9)) return null;
      y = rk4(y, h);
      if (!y.every(Number.isFinite)) return null;
    }
  }
  const da = Math.PI / rays;
  let vol = 0;
  for (let a = 0; a < M; a++) {
    const lo = Math.max(0, a - 1);
    const hi = Math.min(rays, a + 1);
    const w = a === 0 || a === rays ? 0.5 : 1;
    for (let j = 0; j < steps; j++) {
      const id = a * steps + j;
      const dS = (S[hi * steps + j] - S[lo * steps + j]) / ((hi - lo) * da);
      const dT = (TH[hi * steps + j] - TH[lo * steps + j]) / ((hi - lo) * da);
      const [ps] = at(S[id]);
      const cross = SD[id] * dT - THD[id] * dS;
      // The rays sweep θ upward as α grows; a sign change means two rays have crossed (a cut point).
      if (j > 0 && cross < -1e-9 * radius) return null;
      const area = ps * Math.abs(cross);
      vol += w * area * (ps * Math.sin(TH[id])) ** (n - 1) * h * da;
    }
  }
  vol *= sphereArea(n - 1);
  return Number.isFinite(vol) && vol > 0 ? vol : null;
}

/** The geodesic ball volume: by shooting where that is valid, by fast marching otherwise. */
export function geodesicBallVolume(state: RicciState, index: number, radius: number): number | null {
  return ballVolumeByShooting(state, index, radius) ?? ballVolumeByMarching(state, index, radius);
}

export interface NoncollapsingReading {
  /** Node of the neck (or of the chosen slice). */
  index: number;
  /** Slice radius there (true metric). */
  sliceRadius: number;
  /** |Rm| there: the largest |sectional curvature| (true metric). */
  curvature: number;
  /** Curvature scale r = |Rm|^{−1/2} (true metric). */
  scale: number;
  /** Vol B(x, r) (true metric). */
  ballVolume: number;
  /** Vol B(x, r)/r³: scale-free. */
  ratio: number;
}

/**
 * The noncollapsing ratio Vol B(x, r)/r³ at the curvature scale r = |Rm(x)|^{−1/2}, for x on the slice
 * at `index` (default: the thinnest neck). Only for the 3-sphere (n = 2). Null if there is no neck and
 * no index, or the state is degenerate.
 */
export function noncollapsingRatio(state: RicciState, index?: number): NoncollapsingReading | null {
  if (state.n !== 2) return null;
  const at = index ?? thinnestNeck(state)?.index;
  if (at === undefined || !Number.isInteger(at) || at < 1 || at >= state.len.length) return null;
  const p = profile(state);
  const kStored = Math.max(Math.abs(p.kRad[at]), Math.abs(p.kTan[at]));
  if (!(kStored > 0) || !Number.isFinite(kStored)) return null;
  const rStored = 1 / Math.sqrt(kStored);
  const vStored = geodesicBallVolume(state, at, rStored);
  if (vStored === null) return null;
  const sc = state.scale;
  const ratio = vStored / rStored ** 3;
  return {
    index: at,
    sliceRadius: state.psi[at] / sc,
    curvature: kStored * sc * sc,
    scale: rStored / sc,
    ballVolume: vStored / sc ** 3,
    ratio,
  };
}

/** The noncollapsing ratio on a round cylinder S²(1) × ℝ at r = 1, the limit of a thinning neck. */
export function cylinderRatio(): number {
  // ∫_{−1}^{1} 2π(1 − cos √(1 − z²)) dz by Simpson’s rule (the integrand is smooth).
  const M = 2000;
  let sum = 0;
  for (let k = 0; k <= M; k++) {
    const z = -1 + (2 * k) / M;
    const f = 2 * Math.PI * (1 - Math.cos(Math.sqrt(Math.max(0, 1 - z * z))));
    sum += (k === 0 || k === M ? 1 : k % 2 ? 4 : 2) * f;
  }
  return (sum * (2 / M)) / 3;
}

export interface BergerReading {
  eps: number;
  /** Total volume 2π²ε. */
  volume: number;
  /** Length of each Hopf circle, 2πε. */
  fibreLength: number;
  /** Sectional curvature of planes containing the fibre: ε². */
  kVertical: number;
  /** Sectional curvature of the horizontal plane: 4 − 3ε². */
  kHorizontal: number;
  /** Curvature scale r = |Rm|^{−1/2}. */
  scale: number;
  /** Bounds on Vol B(x, r)/r³ from the submersion (lower is 0 while πε ≥ r). */
  ratioLower: number;
  ratioUpper: number;
}

/** Area of a geodesic disc of radius ρ on the 2-sphere of radius ½. */
function halfSphereDisc(rho: number): number {
  if (!(rho > 0)) return 0;
  return (Math.PI / 2) * (1 - Math.cos(Math.min(2 * rho, Math.PI)));
}

/** The Berger sphere with Hopf circles shrunk by ε ∈ (0, 1] (ε = 1 is the round unit S³). Null otherwise. */
export function bergerSphere(eps: number): BergerReading | null {
  if (!(eps > 0) || !(eps <= 1)) return null;
  const kV = eps * eps;
  const kH = 4 - 3 * eps * eps;
  const r = 1 / Math.sqrt(Math.max(kV, kH));
  const fibre = 2 * Math.PI * eps;
  const vol = 2 * Math.PI ** 2 * eps;
  const upper = Math.min(fibre * halfSphereDisc(r), vol) / r ** 3;
  const lower = (fibre * halfSphereDisc(r - Math.PI * eps)) / r ** 3;
  return { eps, volume: vol, fibreLength: fibre, kVertical: kV, kHorizontal: kH, scale: r, ratioLower: lower, ratioUpper: upper };
}

// ---------------------------------------------------------------------------------------------------
// Extinction: four model spaces

export type ModelSpace = 'sphere' | 'sphereCircle' | 'torus' | 'hyperbolic';

export interface ModelReading {
  /** Length scale relative to the start (lengths are multiplied by this). */
  scale: number;
  volume: number;
}

/**
 * Exact Ricci flow of a model space at time t ≥ 0, or null once it has vanished.
 *  - sphere: round S³ of radius `size`; r² = size² − 4t; volume 2π²r³.
 *  - sphereCircle: S²(ψ) × S¹ with ψ₀ = `size` and a circle of length 2π; ψ² = size² − 2t (the circle
 *    is flat and keeps its length); volume 4πψ² · 2π.
 *  - torus: a flat cube of side `size` with opposite faces glued; Ric = 0, static; volume size³.
 *  - hyperbolic: sectional curvature −1/size² and starting volume 1; Ric = −(2/size²) g, so
 *    g(t) = (1 + 4t/size²) g₀ and the volume grows as (1 + 4t/size²)^{3/2}.
 */
export function modelFlow(kind: ModelSpace, t: number, size: number): ModelReading | null {
  if (!(t >= 0) || !Number.isFinite(t) || !(size > 0) || !Number.isFinite(size)) return null;
  switch (kind) {
    case 'sphere': {
      const r2 = size * size - 4 * t;
      if (!(r2 > 0)) return null;
      const r = Math.sqrt(r2);
      return { scale: r / size, volume: 2 * Math.PI ** 2 * r ** 3 };
    }
    case 'sphereCircle': {
      const p2 = size * size - 2 * t;
      if (!(p2 > 0)) return null;
      return { scale: Math.sqrt(p2) / size, volume: 4 * Math.PI * p2 * 2 * Math.PI };
    }
    case 'torus':
      return { scale: 1, volume: size ** 3 };
    case 'hyperbolic': {
      const f = 1 + (4 * t) / (size * size);
      return { scale: Math.sqrt(f), volume: f ** 1.5 };
    }
    default:
      return null;
  }
}

/** When a model space vanishes under Ricci flow, or null if it lives for ever. */
export function modelExtinctionTime(kind: ModelSpace, size: number): number | null {
  if (!(size > 0) || !Number.isFinite(size)) return null;
  if (kind === 'sphere') return (size * size) / 4;
  if (kind === 'sphereCircle') return (size * size) / 2;
  return null;
}

// ---------------------------------------------------------------------------------------------------
// A simple surgery run

/**
 * Cut a rotationally symmetric 3-sphere at slice `index` and cap each side with a round hemisphere of
 * the slice’s radius, giving two smaller spheres (each resampled to the same number of edges, with the
 * same flow time). A cartoon of Hamilton–Perelman surgery: the real one cuts at a precise scale inside
 * a region that is nearly a round neck and glues in a standard cap. Null for a bad index or state.
 */
export function capOffAt(state: RicciState, index: number): [RicciState, RicciState] | null {
  const { n, psi, len } = state;
  const N = len.length;
  if (!Number.isInteger(index) || index < 2 || index > N - 2) return null;
  const s = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) s[i + 1] = s[i] + len[i];
  const rk = psi[index];
  if (!(rk > 0) || !Number.isFinite(rk)) return null;
  const J = 24;
  const capLength = (Math.PI / 2) * rk;
  // Both pieces keep the parent’s orientation: the first runs from the top pole to its cap, the second
  // from its cap to the bottom pole.
  const piece = (fromStart: boolean): RicciState | null => {
    const ss: number[] = [];
    const rr: number[] = [];
    if (fromStart) {
      for (let i = 0; i <= index; i++) {
        ss.push(s[i]);
        rr.push(psi[i]);
      }
      for (let j = 1; j <= J; j++) {
        const sigma = (capLength * j) / J;
        ss.push(s[index] + sigma);
        rr.push(j === J ? 0 : rk * Math.cos(sigma / rk));
      }
    } else {
      for (let j = J; j >= 1; j--) {
        const sigma = (capLength * j) / J;
        ss.push(capLength - sigma);
        rr.push(j === J ? 0 : rk * Math.cos(sigma / rk));
      }
      for (let i = index; i <= N; i++) {
        ss.push(capLength + s[i] - s[index]);
        rr.push(psi[i]);
      }
    }
    const out = fromProfile(n, ss, rr, N);
    if (!out) return null;
    // Same clock and same scale as the parent; true lengths are psi/scale.
    out.t = state.t;
    out.scale = state.scale;
    out.size0 = state.size0;
    return out;
  };
  const a = piece(true);
  const b = piece(false);
  return a && b ? [a, b] : null;
}

interface SurgerySample {
  t: number;
  volume: number;
  shapes: { r: Float64Array; z: Float64Array }[];
}

function outline(state: RicciState): { r: Float64Array; z: Float64Array } {
  const e = embedProfile(state);
  return { r: e.r.map((v) => v / state.scale), z: e.z.map((v) => v / state.scale) };
}

export interface SurgeryRun {
  /** The pieces still alive. */
  pieces: RicciState[];
  /** Common flow time. */
  t: number;
  /** Surgeries done so far, with their times. */
  surgeries: number[];
  /** Times at which pieces vanished. */
  extinctions: number[];
  /** Samples of the run: time, total true volume, and each live piece’s outline from `embedProfile` (true lengths). */
  history: SurgerySample[];
  /** Neck ratio (neck radius ÷ smaller bulb) at which to operate. */
  cutRatio: number;
  /** Clock step between history samples. */
  dt: number;
  status: 'running' | 'extinct' | 'failed';
}

function trueVolume(state: RicciState): number {
  return volume(state) / state.scale ** (state.n + 1);
}

/** Start a surgery run from a 3-sphere (n = 2). `samples` sets the clock step from a rough lifetime. */
export function startSurgeryRun(state: RicciState, { cutRatio = 0.12, lifetime = 0.5, samples = 240 } = {}): SurgeryRun | null {
  if (state.n !== 2 || !(cutRatio > 0 && cutRatio < 1) || !(lifetime > 0) || !(samples >= 10)) return null;
  const start = cloneState(state);
  return {
    pieces: [start],
    t: state.t,
    surgeries: [],
    extinctions: [],
    history: [{ t: state.t, volume: trueVolume(start), shapes: [outline(start)] }],
    cutRatio,
    dt: lifetime / samples,
    status: 'running',
  };
}

/**
 * Advance a surgery run by at most `maxSteps` solver steps in total, in place: every piece is flowed to
 * the next clock tick; a piece whose neck reaches `cutRatio` is cut and capped (`capOffAt`) and both
 * halves continue; a piece that shrinks to almost nothing is removed. Returns the run’s status.
 */
export function advanceSurgeryRun(run: SurgeryRun, maxSteps = 2000): SurgeryRun['status'] {
  let budget = maxSteps;
  while (run.status === 'running' && budget > 0) {
    const target = run.t + run.dt;
    const next: RicciState[] = [];
    const queue = [...run.pieces];
    let outOfBudget = false;
    while (queue.length) {
      const piece = queue.shift()!;
      if (outOfBudget || piece.t >= target) {
        next.push(piece);
        continue;
      }
      const before = piece.steps;
      const status: FlowStatus = advance(piece, { untilTime: target, maxSteps: budget, neckRatio: run.cutRatio, extinctRatio: 0.03 });
      budget -= piece.steps - before;
      if (status === 'neckPinch') {
        const neck = thinnestNeck(piece);
        const halves = neck && capOffAt(piece, neck.index);
        if (!halves) {
          run.status = 'failed';
          return run.status;
        }
        run.surgeries.push(piece.t);
        queue.push(...halves);
      } else if (status === 'extinct') {
        run.extinctions.push(piece.t);
      } else if (status === 'failed') {
        run.status = 'failed';
        return run.status;
      } else {
        if (piece.t < target - 1e-15) outOfBudget = true;
        next.push(piece);
      }
      if (budget <= 0) outOfBudget = true;
    }
    run.pieces = next;
    if (outOfBudget && next.some((p) => p.t < target - 1e-15)) return run.status;
    run.t = target;
    run.history.push({ t: target, volume: next.reduce((v, p) => v + trueVolume(p), 0), shapes: next.map(outline) });
    if (!next.length) run.status = 'extinct';
  }
  return run.status;
}

/** Total volume of a surgery run at time t, interpolated from its history; 0 after extinction, null before the start. */
export function surgeryVolumeAt(run: SurgeryRun, t: number): number | null {
  const h = run.history;
  if (!h.length || !(t >= h[0].t)) return null;
  if (t >= h[h.length - 1].t) return run.status === 'extinct' ? 0 : null;
  let lo = 0;
  let hi = h.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (h[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const u = (t - h[lo].t) / (h[hi].t - h[lo].t);
  return h[lo].volume + u * (h[hi].volume - h[lo].volume);
}
