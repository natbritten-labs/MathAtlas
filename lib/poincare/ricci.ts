/**
 * Ricci flow on rotationally symmetric spheres, and the heat equation on a ring.
 *
 * ## The metrics
 *
 * A rotationally symmetric metric on the sphere Sⁿ⁺¹ is a warped product
 *
 *     g = φ(x, t)² dx² + ψ(x, t)² g_{Sⁿ},       x ∈ [0, π],
 *
 * where g_{Sⁿ} is the round metric of the unit n-sphere and ψ = 0 at the two poles x = 0, π. Each
 * slice x = const is a round n-sphere of radius ψ, and ds = φ dx is arclength along a meridian.
 * n = 1 is a surface of revolution (the 2-sphere); n = 2 is a rotationally symmetric 3-sphere whose
 * slices are round 2-spheres.
 *
 * ## The equations (derived here, checked against the round sphere in the tests)
 *
 * For g = ds² + ψ(s)² g_{Sⁿ}, the sectional curvature of a plane containing ∂ₛ is K_rad = −ψ_ss/ψ, and
 * of a plane tangent to the slice it is K_tan = (1 − ψ_s²)/ψ². Ricci curvature averages (sums) the
 * sectional curvatures through a direction:
 *
 *     Ric(∂ₛ, ∂ₛ) = n K_rad = −n ψ_ss/ψ,
 *     Ric on the slice = [K_rad + (n − 1) K_tan] ψ² g_{Sⁿ} = [−ψ ψ_ss + (n − 1)(1 − ψ_s²)] g_{Sⁿ},
 *
 * and the scalar curvature is R = 2n K_rad + n(n − 1) K_tan. Ricci flow ∂g/∂t = −2 Ric, read off
 * component by component at a fixed coordinate x (so ∂/∂s = φ⁻¹ ∂/∂x):
 *
 *     dx² part:   ∂ₜ(φ²) = −2 φ² Ric(∂ₛ, ∂ₛ)  ⇒  φ_t = n (ψ_ss/ψ) φ,
 *     slice part: ∂ₜ(ψ²) = 2ψ ψ_ss − 2(n − 1)(1 − ψ_s²)  ⇒  ψ_t = ψ_ss − (n − 1)(1 − ψ_s²)/ψ.
 *
 * (This is the system Angenent and Knopf use for the neckpinch.) Check on the round sphere of radius
 * R: φ = R, ψ = R sin x gives ψ_ss/ψ = −1/R² and (1 − ψ_s²)/ψ = ψ/R², so φ_t = −n/R and
 * ψ_t = −n ψ/R²; both say Ṙ = −n/R, that is R(t)² = R₀² − 2n t. For Sᵐ with m = n + 1 this is
 * Ric = (m − 1)/R² g and d(R²)/dt = −2(m − 1): R² = R₀² − 2t on S² and R₀² − 4t on S³.
 *
 * ## The discretisation
 *
 * The coordinate x is fixed and never stored: node i sits at a fixed x, ψᵢ is the slice radius there,
 * and instead of φ we keep the meridian length ℓᵢ of each edge between nodes i and i + 1 (ℓ = φ Δx).
 * Then φ_t = n(ψ_ss/ψ)φ becomes ℓ_t = n (ψ_ss/ψ) ℓ on each edge (the average of its two end nodes), and
 * ψ_ss, ψ_s at interior nodes are the standard second-order differences on the non-uniform grid of
 * edge lengths. Everything is written in arclength, so the scheme sees only the geometry.
 *
 * Poles: ψ is odd in s about a pole and ψ_s = 1 there, so ψ = a₁s + a₃s³ + …, ψ_ss/ψ → 6a₃/a₁ and
 * (1 − ψ_s²)/ψ → 0. The pole nodes keep ψ = 0, and their ψ_ss/ψ (= −K_rad = −K_tan at the pole) comes
 * from fitting a₁s + a₃s³ through the two nearest nodes. The flow preserves ψ_s = 1 at the poles; the
 * tests check the scheme does too (`poleSlopes`).
 *
 * Time stepping is Heun's method (second-order Runge–Kutta) with a step chosen from the shortest edge
 * (diffusion: dt ∝ min ℓ²), the thinnest slice (the reaction term (n − 1)/ψ that pinches necks:
 * dt ∝ min ψ²) and the fastest edge stretching. Time `t` is always the time of the unrescaled flow,
 * even when the metric is rescaled to fixed volume between steps (see `rescaleToVolume`).
 *
 * ## Stopping
 *
 * `flowStatus` reports a neck pinching (an interior local minimum of ψ much thinner than the bulbs on
 * both sides of it), extinction (the whole sphere shrunk well below its starting size), or failure
 * (anything non-finite or a negative radius). `advance` stops on any of them.
 */

// ---------------------------------------------------------------------------------------------------
// Types and construction

/** A rotationally symmetric metric on Sⁿ⁺¹ under Ricci flow. Mutated in place by `step` and `advance`. */
export interface RicciState {
  /** Dimension of the round slices: the manifold is Sⁿ⁺¹ (n = 1 a surface, n = 2 a 3-sphere). */
  n: number;
  /** Slice radii at the N + 1 nodes; psi[0] = psi[N] = 0 are the poles. */
  psi: Float64Array;
  /** Meridian lengths of the N edges (len[i] joins node i to node i + 1); len[i] = φ Δx. */
  len: Float64Array;
  /** Time of the unrescaled Ricci flow. */
  t: number;
  /** Cumulative length factor applied by `rescaleToVolume` (1 if never rescaled). True lengths are psi/scale. */
  scale: number;
  /** Largest slice radius of the true (unrescaled) metric when the state was made: the yardstick for extinction. */
  size0: number;
  /** Steps taken. */
  steps: number;
}

const TAU = 2 * Math.PI;

/** Volume of the unit m-sphere Sᵐ ⊂ ℝᵐ⁺¹ (ω₀ = 2, ω₁ = 2π, ω₂ = 4π, ω₃ = 2π²). */
export function unitSphereVolume(m: number): number {
  if (!Number.isInteger(m) || m < 0) return NaN;
  let a = 2;
  let b = TAU;
  if (m === 0) return a;
  for (let k = 2; k <= m; k++) {
    const next = (TAU * a) / (k - 1);
    a = b;
    b = next;
  }
  return b;
}

function maxOf(a: ArrayLike<number>): number {
  let m = -Infinity;
  for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i];
  return m;
}

function makeState(n: number, psi: Float64Array, len: Float64Array): RicciState {
  enforcePoles(psi, len);
  return { n, psi, len, t: 0, scale: 1, size0: maxOf(psi), steps: 0 };
}

function validN(n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= 8;
}

/** The round sphere Sⁿ⁺¹ of radius R on N edges (φ = R, ψ = R sin x). Null for bad input. */
export function roundSphere(n: number, R: number, N = 120): RicciState | null {
  if (!validN(n) || !(R > 0) || !Number.isFinite(R) || !Number.isInteger(N) || N < 8) return null;
  const psi = new Float64Array(N + 1);
  const len = new Float64Array(N).fill((R * Math.PI) / N);
  for (let i = 1; i < N; i++) psi[i] = R * Math.sin((Math.PI * i) / N);
  return makeState(n, psi, len);
}

/**
 * A metric from a meridian profile: arclengths s₀ = 0 < s₁ < … < s_K and slice radii r₀ = 0, …, r_K = 0
 * (any spacing; a polyline from `polarProfile`, or a profile built by hand, or the pieces left after
 * surgery). It is resampled to N edges of equal length by linear interpolation. Returns null if the
 * profile is not a sphere profile (wrong lengths, non-increasing s, non-finite or negative r, an
 * interior zero, or fewer than three points).
 */
export function fromProfile(n: number, s: ArrayLike<number>, r: ArrayLike<number>, N = 120): RicciState | null {
  if (!validN(n) || !Number.isInteger(N) || N < 8) return null;
  const K = s.length - 1;
  if (K < 2 || r.length !== s.length) return null;
  for (let k = 0; k <= K; k++) if (!Number.isFinite(s[k]) || !Number.isFinite(r[k]) || r[k] < 0) return null;
  for (let k = 1; k <= K; k++) if (!(s[k] > s[k - 1])) return null;
  const L = s[K] - s[0];
  const psi = new Float64Array(N + 1);
  let k = 0;
  for (let i = 1; i < N; i++) {
    const target = s[0] + (L * i) / N;
    while (k < K - 1 && s[k + 1] < target) k++;
    const u = (target - s[k]) / (s[k + 1] - s[k]);
    psi[i] = r[k] + u * (r[k + 1] - r[k]);
    if (!(psi[i] > 0)) return null;
  }
  return makeState(n, psi, new Float64Array(N).fill(L / N));
}

/**
 * The meridian of a surface of revolution given in polar form about its centre: the point at polar
 * angle θ ∈ [0, π] from the top pole is at distance ρ(θ), so r = ρ sin θ (the slice radius) and
 * z = ρ cos θ. If ρ is even about both poles (ρ′(0) = ρ′(π) = 0, as any cosine series is) the surface is
 * smooth there. Returns arclength s, radius r and height z along the meridian, or null if ρ is not
 * positive and finite everywhere.
 */
export function polarProfile(rho: (theta: number) => number, samples = 1200): { s: number[]; r: number[]; z: number[] } | null {
  if (!Number.isInteger(samples) || samples < 8) return null;
  const s = [0];
  const r = [0];
  const z: number[] = [];
  let px = 0;
  let pz = 0;
  for (let j = 0; j <= samples; j++) {
    const th = (Math.PI * j) / samples;
    const p = rho(th);
    if (!Number.isFinite(p) || p <= 0) return null;
    const x = j === 0 || j === samples ? 0 : p * Math.sin(th);
    const y = p * Math.cos(th);
    if (j > 0) {
      s.push(s[j - 1] + Math.hypot(x - px, y - pz));
      r.push(x);
    }
    z.push(y);
    px = x;
    pz = y;
  }
  return { s, r, z };
}

/**
 * The smooth function through M + 1 values ρ₀ … ρ_M at the angles θⱼ = jπ/M, written as a cosine series
 * Σ cₖ cos kθ (k = 0 … M) — the discrete cosine transform of type I. It is even about θ = 0 and θ = π,
 * so a polar profile built from it is smooth at the poles. Null for fewer than two values.
 */
export function cosineInterpolant(values: readonly number[]): ((theta: number) => number) | null {
  const M = values.length - 1;
  if (M < 1 || !values.every(Number.isFinite)) return null;
  const c = new Float64Array(M + 1);
  for (let k = 0; k <= M; k++) {
    let sum = 0;
    for (let j = 0; j <= M; j++) {
      const w = j === 0 || j === M ? 0.5 : 1;
      sum += w * values[j] * Math.cos((Math.PI * k * j) / M);
    }
    c[k] = (2 / M) * sum;
  }
  return (theta: number) => {
    let v = 0;
    for (let k = 0; k <= M; k++) v += (k === 0 || k === M ? 0.5 : 1) * c[k] * Math.cos(k * theta);
    return v;
  };
}

/** A deep copy (for a reset button or for running a comparison without touching the original). */
export function cloneState(state: RicciState): RicciState {
  return { ...state, psi: new Float64Array(state.psi), len: new Float64Array(state.len) };
}

// ---------------------------------------------------------------------------------------------------
// Derivatives and curvature

interface Work {
  ratio: Float64Array;
  dpsi: Float64Array;
  dlen: Float64Array;
}

function makeWork(N: number): Work {
  return { ratio: new Float64Array(N + 1), dpsi: new Float64Array(N + 1), dlen: new Float64Array(N) };
}

/**
 * The odd fit ψ ≈ a₁s + a₃s³ through the two nodes nearest a pole, at distances s₁ < s₂ from it.
 * a₁ is the slope at the pole (1 for a smooth metric) and 6a₃/a₁ is the limit of ψ_ss/ψ there, minus
 * the common sectional curvature at the pole.
 */
function poleFit(psi1: number, s1: number, psi2: number, s2: number): { a1: number; a3: number } {
  const a3 = (psi2 / s2 - psi1 / s1) / (s2 * s2 - s1 * s1);
  return { a1: psi1 / s1 - a3 * s1 * s1, a3 };
}

function poleRatio(psi1: number, s1: number, psi2: number, s2: number): number {
  const { a1, a3 } = poleFit(psi1, s1, psi2, s2);
  return (6 * a3) / a1;
}

/**
 * Keep the poles smooth: choose the length of each end edge so the odd fit through the two nearest nodes
 * has slope exactly 1 at the pole. Pinning a pole at a fixed coordinate makes any small cone angle grow
 * (the term (n − 1)(1 − ψ_s²)/ψ blows up like 1/s at a cone and, with ψ = 0 held there, it sharpens the
 * cone instead of smoothing it); letting the pole sit where smoothness puts it removes that mode. In the
 * continuum this changes nothing, since the flow keeps ψ_s = 1 at the poles. Leaves an end edge alone if
 * no such length is found (a profile far from smooth at that pole).
 */
function enforcePoles(psi: Float64Array, len: Float64Array): void {
  const N = len.length;
  const fix = (psi1: number, psi2: number, inner: number): number | null => {
    if (!(psi1 > 0) || !(psi2 > 0)) return null;
    const g = (s1: number) => poleFit(psi1, s1, psi2, s1 + inner).a1 - 1;
    let lo = 0.25 * psi1;
    let hi = 4 * psi1;
    let glo = g(lo);
    const ghi = g(hi);
    if (!(glo > 0 && ghi < 0)) return null;
    for (let k = 0; k < 60; k++) {
      const mid = 0.5 * (lo + hi);
      const gm = g(mid);
      if (gm > 0) {
        lo = mid;
        glo = gm;
      } else hi = mid;
    }
    return 0.5 * (lo + hi);
  };
  const a = fix(psi[1], psi[2], len[1]);
  if (a !== null) len[0] = a;
  const b = fix(psi[N - 1], psi[N - 2], len[N - 2]);
  if (b !== null) len[N - 1] = b;
}

/** Second-order ψ_s and ψ_ss at interior node i. */
function nodeDerivs(psi: ArrayLike<number>, len: ArrayLike<number>, i: number): [number, number] {
  const hm = len[i - 1];
  const hp = len[i];
  const dp = (psi[i + 1] - psi[i]) / hp;
  const dm = (psi[i] - psi[i - 1]) / hm;
  return [(hm * dp + hp * dm) / (hm + hp), (2 * (dp - dm)) / (hm + hp)];
}

const STENCIL_X = new Float64Array(5);
const STENCIL_Y = new Float64Array(5);

/**
 * ψ_s at interior node i to fourth order: the derivative of the quartic through nodes i − 2 … i + 2,
 * with the odd reflection ψ(−s) = −ψ(s) supplying the missing nodes beyond a pole. The accuracy matters
 * near the poles, where K_tan = (1 − ψ_s²)/ψ² divides an error in ψ_s by ψ² ≈ s²: a second-order slope
 * makes K_tan wrong by about 1/(3i²) of itself at node i, at every resolution; this one by O(h²).
 */
function slopeAt(psi: ArrayLike<number>, len: ArrayLike<number>, s: ArrayLike<number>, i: number): number {
  const N = len.length;
  const L = s[N];
  const xs = STENCIL_X;
  const ys = STENCIL_Y;
  for (let k = i - 2, j = 0; k <= i + 2; k++, j++) {
    if (k < 0) {
      xs[j] = -s[-k];
      ys[j] = -psi[-k];
    } else if (k > N) {
      xs[j] = 2 * L - s[2 * N - k];
      ys[j] = -psi[2 * N - k];
    } else {
      xs[j] = s[k];
      ys[j] = psi[k];
    }
  }
  const x0 = xs[2];
  let d = 0;
  for (let k = 0; k < 5; k++) {
    let w: number;
    if (k === 2) {
      w = 0;
      for (let m = 0; m < 5; m++) if (m !== 2) w += 1 / (x0 - xs[m]);
    } else {
      let num = 1;
      let den = 1;
      for (let m = 0; m < 5; m++) {
        if (m === k) continue;
        den *= xs[k] - xs[m];
        if (m !== 2) num *= x0 - xs[m];
      }
      w = num / den;
    }
    d += w * ys[k];
  }
  return d;
}

/** Arclength of each node from the first pole. */
function arclengths(len: ArrayLike<number>): Float64Array {
  const s = new Float64Array(len.length + 1);
  for (let i = 0; i < len.length; i++) s[i + 1] = s[i] + len[i];
  return s;
}

/** ψ_s (fourth order) and ψ_ss (second order) at interior node i. */
function derivsAt(psi: ArrayLike<number>, len: ArrayLike<number>, s: ArrayLike<number>, i: number): [number, number] {
  return [slopeAt(psi, len, s, i), nodeDerivs(psi, len, i)[1]];
}

/** Fill w with the time derivatives of ψ (nodes) and ℓ (edges) for the given geometry. */
function rates(n: number, psi: Float64Array, len: Float64Array, w: Work): void {
  const N = len.length;
  const { ratio, dpsi, dlen } = w;
  const s = arclengths(len);
  for (let i = 1; i < N; i++) {
    const [ps, pss] = derivsAt(psi, len, s, i);
    ratio[i] = pss / psi[i];
    dpsi[i] = pss - ((n - 1) * (1 - ps * ps)) / psi[i];
  }
  ratio[0] = poleRatio(psi[1], len[0], psi[2], len[0] + len[1]);
  ratio[N] = poleRatio(psi[N - 1], len[N - 1], psi[N - 2], len[N - 1] + len[N - 2]);
  dpsi[0] = 0;
  dpsi[N] = 0;
  for (let i = 0; i < N; i++) dlen[i] = n * len[i] * 0.5 * (ratio[i] + ratio[i + 1]);
}

/** Geometry along the meridian, node by node (poles included). */
export interface Profile {
  /** Arclength from the first pole. */
  s: Float64Array;
  /** Slice radius ψ. */
  psi: Float64Array;
  /** ψ_s (1 at the first pole and −1 at the last for a smooth metric). */
  psiS: Float64Array;
  /** Sectional curvature of planes containing the meridian, −ψ_ss/ψ (the Gaussian curvature when n = 1). */
  kRad: Float64Array;
  /** Sectional curvature of planes tangent to the slice, (1 − ψ_s²)/ψ² (equal to kRad at the poles). */
  kTan: Float64Array;
  /** Scalar curvature 2n·kRad + n(n − 1)·kTan (twice the Gaussian curvature when n = 1). */
  scalar: Float64Array;
  /** Total meridian length, pole to pole. */
  length: number;
}

/**
 * Arclength, slope and curvatures of the metric as it is stored (rescaled, if it has been rescaled).
 * Divide lengths by `state.scale` and multiply curvatures by `state.scale²` for the true metric.
 */
export function profile(state: RicciState): Profile {
  const { n, psi, len } = state;
  const N = len.length;
  const s = arclengths(len);
  const psiS = new Float64Array(N + 1);
  const kRad = new Float64Array(N + 1);
  const kTan = new Float64Array(N + 1);
  const scalar = new Float64Array(N + 1);
  for (let i = 1; i < N; i++) {
    const [ps, pss] = derivsAt(psi, len, s, i);
    psiS[i] = ps;
    kRad[i] = -pss / psi[i];
    kTan[i] = (1 - ps * ps) / (psi[i] * psi[i]);
  }
  [psiS[0], psiS[N]] = poleSlopes(state);
  kRad[0] = kTan[0] = -poleRatio(psi[1], len[0], psi[2], len[0] + len[1]);
  kRad[N] = kTan[N] = -poleRatio(psi[N - 1], len[N - 1], psi[N - 2], len[N - 1] + len[N - 2]);
  for (let i = 0; i <= N; i++) scalar[i] = 2 * n * kRad[i] + n * (n - 1) * kTan[i];
  return { s, psi: new Float64Array(psi), psiS, kRad, kTan, scalar, length: s[N] };
}

/**
 * The slopes ψ_s at the two poles, from the odd fit through the nearest two nodes (1 and −1 for a smooth
 * metric; anything else is a cone point). `step` keeps them at ±1; this is the check.
 */
export function poleSlopes(state: RicciState): [number, number] {
  const { psi, len } = state;
  const N = len.length;
  return [poleFit(psi[1], len[0], psi[2], len[0] + len[1]).a1, -poleFit(psi[N - 1], len[N - 1], psi[N - 2], len[N - 1] + len[N - 2]).a1];
}

/** Volume of the stored metric: ω_n ∫ ψⁿ ds (the area when n = 1), by the trapezoid rule. */
export function volume(state: RicciState): number {
  const { n, psi, len } = state;
  let v = 0;
  for (let i = 0; i < len.length; i++) v += (len[i] * (psi[i] ** n + psi[i + 1] ** n)) / 2;
  return unitSphereVolume(n) * v;
}

/** The radius of the round Sⁿ⁺¹ with the given volume. */
export function equivalentRadius(n: number, vol: number): number | null {
  if (!validN(n) || !(vol > 0) || !Number.isFinite(vol)) return null;
  return (vol / unitSphereVolume(n + 1)) ** (1 / (n + 1));
}

/** Exact radius of a round Sⁿ⁺¹ of radius R₀ after Ricci flow for time t: √(R₀² − 2nt); null once it has vanished. */
export function roundRadius(n: number, R0: number, t: number): number | null {
  const sq = R0 * R0 - 2 * n * t;
  return validN(n) && sq > 0 ? Math.sqrt(sq) : null;
}

/**
 * When a round Sⁿ⁺¹ with this volume would shrink to a point: R²/(2n). On the 2-sphere this is A/8π and
 * is exact for every metric, since Gauss–Bonnet makes the area fall at the constant rate 8π.
 */
export function roundExtinctionTime(n: number, vol: number): number | null {
  const R = equivalentRadius(n, vol);
  return R === null ? null : (R * R) / (2 * n);
}

/**
 * The flow time at which this metric would vanish if from now on it shrank like a round sphere of its
 * current volume. Exact for n = 1 (every metric on S²) and for round spheres; an estimate otherwise
 * that becomes exact near extinction, where the shape is nearly round.
 */
export function predictedExtinction(state: RicciState): number | null {
  const left = roundExtinctionTime(state.n, volume(state));
  return left === null ? null : state.t + left / (state.scale * state.scale);
}

/** Smallest and largest of an array (ignoring non-finite entries); null if none are finite. */
export function range(a: ArrayLike<number>): { min: number; max: number } | null {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (!Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return min <= max ? { min, max } : null;
}

/**
 * How far from round the metric is: the largest sectional curvature divided by the smallest, over every
 * node and (when n ≥ 2) both kinds of plane. Exactly 1 for a round sphere. Null when some sectional
 * curvature is zero or negative, where the ratio means nothing.
 */
export function curvatureRatio(state: RicciState): number | null {
  const p = profile(state);
  const rad = range(p.kRad);
  if (!rad) return null;
  let { min, max } = rad;
  if (state.n >= 2) {
    const tan = range(p.kTan);
    if (!tan) return null;
    min = Math.min(min, tan.min);
    max = Math.max(max, tan.max);
  }
  return min > 0 ? max / min : null;
}

/**
 * The smallest Ricci curvature anywhere: the least eigenvalue of Ric, which is n·K_rad along the meridian
 * and K_rad + (n − 1)K_tan along the slice (both K for a surface). Positive means positive Ricci curvature,
 * the hypothesis of Hamilton's 1982 theorem.
 */
export function minRicci(state: RicciState): number {
  const { n } = state;
  const p = profile(state);
  let m = Infinity;
  for (let i = 0; i < p.kRad.length; i++) m = Math.min(m, n * p.kRad[i], p.kRad[i] + (n - 1) * p.kTan[i]);
  return m;
}

/**
 * The profile laid out as a surface of revolution in ℝⁿ⁺² (for n = 1, the actual surface in ℝ³; for
 * n ≥ 2 the picture of its meridian): slice radius r = ψ and height z, with dz = √(ℓ² − Δψ²) on each
 * edge, top pole first, centred so the poles are at ±(height/2). An edge with |Δψ| > ℓ (|ψ_s| > 1)
 * cannot be laid out: it gets dz = 0 and `embeddable` is false, with `worstSlope` the largest |Δψ|/ℓ.
 */
export function embedProfile(state: RicciState): { r: Float64Array; z: Float64Array; embeddable: boolean; worstSlope: number } {
  const { psi, len } = state;
  const N = len.length;
  const z = new Float64Array(N + 1);
  let worst = 0;
  for (let i = 0; i < N; i++) {
    const d = psi[i + 1] - psi[i];
    const slope = Math.abs(d) / len[i];
    worst = Math.max(worst, slope);
    z[i + 1] = z[i] - Math.sqrt(Math.max(0, len[i] * len[i] - d * d));
  }
  const mid = z[N] / 2;
  for (let i = 0; i <= N; i++) z[i] -= mid;
  return { r: new Float64Array(psi), z, embeddable: worst <= 1 + 1e-9, worstSlope: worst };
}

// ---------------------------------------------------------------------------------------------------
// Stepping

export interface StepOptions {
  /** Safety factor for the time step (default 0.2; the diffusion limit is 0.5). */
  cfl?: number;
  /** An upper bound on the step, in the stored metric's own time. */
  maxDt?: number;
}

/**
 * The time step `step` would take (in the stored metric's own time, before dividing by scale²): the
 * smallest of cfl·min ℓ² (diffusion), cfl·min ψ²/(n − 1) over interior nodes (the reaction term) and
 * cfl/(n·max|ψ_ss/ψ|) (edge stretching). Zero for a degenerate state.
 */
export function stableTimeStep(state: RicciState, cfl = 0.2): number {
  const { n, psi, len } = state;
  const N = len.length;
  let minLen = Infinity;
  for (let i = 0; i < N; i++) minLen = Math.min(minLen, len[i]);
  let dt = cfl * minLen * minLen;
  if (n > 1) {
    let minPsi = Infinity;
    for (let i = 1; i < N; i++) minPsi = Math.min(minPsi, psi[i]);
    dt = Math.min(dt, (cfl * minPsi * minPsi) / (n - 1));
  }
  const w = makeWork(N);
  rates(n, psi, len, w);
  let maxRatio = 0;
  for (let i = 0; i <= N; i++) maxRatio = Math.max(maxRatio, Math.abs(w.ratio[i]));
  if (maxRatio > 0) dt = Math.min(dt, cfl / (n * maxRatio));
  return Number.isFinite(dt) && dt > 0 ? dt : 0;
}

function healthy(psi: Float64Array, len: Float64Array): boolean {
  const N = len.length;
  for (let i = 0; i < N; i++) if (!(len[i] > 0) || !Number.isFinite(len[i])) return false;
  for (let i = 1; i < N; i++) if (!(psi[i] > 0) || !Number.isFinite(psi[i])) return false;
  return true;
}

/**
 * One Heun step of Ricci flow, in place. Returns the step taken in the stored metric's own time (the
 * unrescaled flow time advances by that divided by scale²), or 0 if the state is degenerate or the step
 * would make it so — then the state is left unchanged.
 */
export function step(state: RicciState, options: StepOptions = {}): number {
  return stepWith(state, options, makeWork(state.len.length), makeWork(state.len.length));
}

function stepWith(state: RicciState, { cfl = 0.2, maxDt = Infinity }: StepOptions, w1: Work, w2: Work): number {
  const { n, psi, len } = state;
  const N = len.length;
  if (N < 3 || !healthy(psi, len)) return 0;
  let dt = Math.min(stableTimeStep(state, cfl), maxDt);
  if (!(dt > 0)) return 0;
  rates(n, psi, len, w1);
  const psi1 = new Float64Array(N + 1);
  const len1 = new Float64Array(N);
  for (let attempt = 0; attempt < 6; attempt++) {
    for (let i = 0; i <= N; i++) psi1[i] = psi[i] + dt * w1.dpsi[i];
    for (let i = 0; i < N; i++) len1[i] = len[i] + dt * w1.dlen[i];
    if (healthy(psi1, len1)) {
      rates(n, psi1, len1, w2);
      const psi2 = new Float64Array(N + 1);
      const len2 = new Float64Array(N);
      for (let i = 0; i <= N; i++) psi2[i] = psi[i] + 0.5 * dt * (w1.dpsi[i] + w2.dpsi[i]);
      for (let i = 0; i < N; i++) len2[i] = len[i] + 0.5 * dt * (w1.dlen[i] + w2.dlen[i]);
      if (healthy(psi2, len2)) {
        psi2[0] = 0;
        psi2[N] = 0;
        enforcePoles(psi2, len2);
        state.psi.set(psi2);
        state.len.set(len2);
        state.t += dt / (state.scale * state.scale);
        state.steps++;
        return dt;
      }
    }
    dt /= 4;
  }
  return 0;
}

/**
 * Scale the stored metric so its volume is `target` (lengths × λ, curvatures ÷ λ²). The shape is
 * unchanged and so is `t`, which always measures the unrescaled flow: by parabolic scaling, flowing the
 * rescaled metric for time τ is flowing the true one for τ/scale². Rescaling after every step runs the
 * volume-normalised flow, which shows a shape becoming round rather than just small. Returns false
 * (and does nothing) for a bad target or a degenerate state.
 */
export function rescaleToVolume(state: RicciState, target: number): boolean {
  const v = volume(state);
  if (!(target > 0) || !Number.isFinite(target) || !(v > 0) || !Number.isFinite(v)) return false;
  const lambda = (target / v) ** (1 / (state.n + 1));
  for (let i = 0; i < state.psi.length; i++) state.psi[i] *= lambda;
  for (let i = 0; i < state.len.length; i++) state.len[i] *= lambda;
  state.scale *= lambda;
  return true;
}

/** The regridding density 1 + weight·m·√κ at each node (see `regrid`). */
function monitor(state: RicciState, weight: number): Float64Array {
  const N = state.len.length;
  const m = maxOf(state.psi);
  const p = profile(state);
  const w = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const kappa = Math.max(Math.abs(p.kRad[i]), state.n > 1 ? Math.abs(p.kTan[i]) : 0);
    w[i] = 1 + weight * m * Math.sqrt(Number.isFinite(kappa) ? kappa : 0);
  }
  return w;
}

/**
 * How unevenly the nodes are spread for this regridding weight: the largest over the smallest of
 * ℓ·w over the edges (w the density from `regrid`). 1 right after `regrid(state, weight)` (up to
 * interpolation); `advance` regrids when it passes `regridRatio`.
 */
export function gridSpread(state: RicciState, weight = 1): number {
  const w = monitor(state, weight);
  let lo = Infinity;
  let hi = 0;
  for (let i = 0; i < state.len.length; i++) {
    const v = (state.len[i] * (w[i] + w[i + 1])) / 2;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  return lo > 0 ? hi / lo : Infinity;
}

/**
 * Redistribute the nodes along the meridian, keeping N edges and both poles. This is a change of the
 * coordinate x, so the geometry is unchanged up to interpolation error (cubic Hermite with fourth-order
 * slopes, falling back to linear on any cell where the cubic would not stay positive).
 *
 * Node density is proportional to 1 + curvatureWeight·m·√κ, where κ is the largest |sectional curvature|
 * at that point and m the largest ψ (which makes the weight scale-free): 0 spaces the nodes evenly in
 * arclength, and a positive weight crowds them where the curvature is large — into a thin neck, where
 * K_tan ≈ 1/ψ², but not near the smooth poles. In the fixed coordinate the flow stretches edges where
 * curvature is negative (a neck) and shrinks them where it is positive, so long runs are regridded from
 * time to time (`advance` does it when the edge lengths spread too far). Returns false, leaving the
 * state alone, for a degenerate state or weight.
 */
export function regrid(state: RicciState, curvatureWeight = 1): boolean {
  const { psi, len } = state;
  const N = len.length;
  if (!healthy(psi, len) || !(curvatureWeight >= 0) || !Number.isFinite(curvatureWeight)) return false;
  const s = arclengths(len);
  const w = monitor(state, curvatureWeight);
  // Cumulative monitor ∫ w ds on the old nodes (trapezoid), and its inverse at equal steps.
  const W = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) W[i + 1] = W[i] + (len[i] * (w[i] + w[i + 1])) / 2;
  const slope = new Float64Array(N + 1);
  for (let i = 1; i < N; i++) slope[i] = slopeAt(psi, len, s, i);
  [slope[0], slope[N]] = poleSlopes(state);
  const newS = new Float64Array(N + 1);
  newS[N] = s[N];
  const newPsi = new Float64Array(N + 1);
  let k = 0;
  for (let j = 1; j < N; j++) {
    const target = (W[N] * j) / N;
    while (k < N - 1 && W[k + 1] < target) k++;
    const u = (target - W[k]) / (W[k + 1] - W[k]);
    newS[j] = s[k] + u * len[k];
    const h = len[k];
    const h00 = (1 + 2 * u) * (1 - u) ** 2;
    const h10 = u * (1 - u) ** 2;
    const h01 = u * u * (3 - 2 * u);
    const h11 = u * u * (u - 1);
    const cubic = h00 * psi[k] + h10 * h * slope[k] + h01 * psi[k + 1] + h11 * h * slope[k + 1];
    newPsi[j] = cubic > 0 ? cubic : psi[k] + u * (psi[k + 1] - psi[k]);
  }
  const newLen = new Float64Array(N);
  for (let j = 0; j < N; j++) newLen[j] = newS[j + 1] - newS[j];
  if (!healthy(newPsi, newLen)) return false;
  enforcePoles(newPsi, newLen);
  state.psi.set(newPsi);
  state.len.set(newLen);
  return true;
}

// ---------------------------------------------------------------------------------------------------
// Stopping and running

export type FlowStatus = 'running' | 'neckPinch' | 'extinct' | 'failed';

export interface StopRules {
  /**
   * A neck pinches when an interior minimum of ψ is below this fraction of the smaller bulb beside it
   * (default 0.03). Applies only for n ≥ 2: Ricci flow on a surface never pinches a neck (Hamilton 1988,
   * Chow 1991), however thin the waist starts.
   */
  neckRatio?: number;
  /** The sphere is extinct when its largest true slice radius is below this fraction of `size0` (default 0.02). */
  extinctRatio?: number;
}

/**
 * The thinnest neck: an interior node where ψ has a local minimum that is not next to a pole, with the
 * largest ψ on each side of it (the bulbs). Null if ψ has no interior local minimum (one bump).
 */
export function thinnestNeck(state: RicciState): { index: number; radius: number; bulbs: [number, number] } | null {
  const { psi } = state;
  const N = psi.length - 1;
  let best: { index: number; radius: number; bulbs: [number, number] } | null = null;
  // Running maxima from each end.
  const left = new Float64Array(N + 1);
  const right = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) left[i] = Math.max(left[i - 1], psi[i]);
  for (let i = N - 1; i >= 0; i--) right[i] = Math.max(right[i + 1], psi[i]);
  for (let i = 2; i < N - 1; i++) {
    if (!(psi[i] <= psi[i - 1] && psi[i] <= psi[i + 1])) continue;
    const bulbs: [number, number] = [left[i], right[i]];
    if (bulbs[0] <= psi[i] * (1 + 1e-9) || bulbs[1] <= psi[i] * (1 + 1e-9)) continue;
    const depth = psi[i] / Math.min(bulbs[0], bulbs[1]);
    if (!best || depth < best.radius / Math.min(best.bulbs[0], best.bulbs[1])) best = { index: i, radius: psi[i], bulbs };
  }
  return best;
}

/** What the flow is doing now: still running, a neck pinching, shrunk to (nearly) a point, or broken. */
export function flowStatus(state: RicciState, rules: StopRules = {}): FlowStatus {
  const { neckRatio = 0.03, extinctRatio = 0.02 } = rules;
  if (!healthy(state.psi, state.len) || !Number.isFinite(state.t)) return 'failed';
  // Necks pinch only from dimension 3 up (n ≥ 2): on a surface the flow always rounds a waist out.
  const neck = state.n >= 2 ? thinnestNeck(state) : null;
  if (neck && neck.radius < neckRatio * Math.min(neck.bulbs[0], neck.bulbs[1])) return 'neckPinch';
  if (maxOf(state.psi) / state.scale < extinctRatio * state.size0) return 'extinct';
  return 'running';
}

export interface AdvanceOptions extends StepOptions, StopRules {
  /** Stop after this many steps (default 1000). */
  maxSteps?: number;
  /** Stop on reaching this unrescaled flow time (the last step is shortened to land on it). */
  untilTime?: number;
  /** Rescale to this volume after every step (the volume-normalised flow); null or omitted for the plain flow. */
  fixedVolume?: number | null;
  /** Curvature weight for automatic regridding (default 1; see `regrid`). */
  regridWeight?: number;
  /** Regrid when `gridSpread` passes this (default 3; Infinity never regrids). */
  regridRatio?: number;
}

/**
 * Run the flow in place until a stopping rule fires, `untilTime` is reached, or `maxSteps` steps have
 * been taken. Returns the status at the end ('running' if it simply ran out of steps or time).
 */
export function advance(state: RicciState, options: AdvanceOptions = {}): FlowStatus {
  const { maxSteps = 1000, untilTime, fixedVolume = null, regridRatio = 3, regridWeight = 1, cfl, neckRatio, extinctRatio } = options;
  const rules = { neckRatio, extinctRatio };
  const N = state.len.length;
  const w1 = makeWork(N);
  const w2 = makeWork(N);
  let status = flowStatus(state, rules);
  for (let k = 0; k < maxSteps && status === 'running'; k++) {
    if (untilTime !== undefined && state.t >= untilTime) break;
    const maxDt = untilTime !== undefined ? (untilTime - state.t) * state.scale * state.scale : Infinity;
    if (k % 8 === 0 && Number.isFinite(regridRatio) && gridSpread(state, regridWeight) > regridRatio) regrid(state, regridWeight);
    const dt = stepWith(state, { cfl, maxDt }, w1, w2);
    if (dt === 0) return 'failed';
    if (fixedVolume !== null && !rescaleToVolume(state, fixedVolume)) return 'failed';
    status = flowStatus(state, rules);
  }
  return status;
}

/**
 * Run a copy of the state to the end and report when and how it ended: the flow time when a stopping
 * rule fired, which rule, and the steps it took. A run that hits `maxSteps` first reports 'running'.
 */
export function runToEnd(state: RicciState, options: AdvanceOptions = {}): { status: FlowStatus; time: number; steps: number } {
  const copy = cloneState(state);
  const status = advance(copy, { maxSteps: 400_000, ...options });
  return { status, time: copy.t, steps: copy.steps - state.steps };
}

// ---------------------------------------------------------------------------------------------------
// The heat equation on a ring, for comparison

/** The largest stable explicit time step for the heat equation on a ring of M cells of length dx: dx²/2. */
export function heatStableDt(dx: number): number {
  return (dx * dx) / 2;
}

/**
 * Temperatures u on a ring of circumference L (M equally spaced points) after the heat equation
 * u_t = u_xx has run for `time`, by explicit finite differences at 0.4 × the stability limit. Returns a
 * new array; the total heat (the mean) is conserved and the maximum never rises. Null for bad input.
 */
export function heatRing(u: ArrayLike<number>, L: number, time: number): Float64Array | null {
  const M = u.length;
  if (M < 3 || !(L > 0) || !(time >= 0) || !Number.isFinite(time)) return null;
  for (let i = 0; i < M; i++) if (!Number.isFinite(u[i])) return null;
  const dx = L / M;
  const stepsNeeded = Math.max(1, Math.ceil(time / (0.4 * heatStableDt(dx))));
  if (stepsNeeded > 2_000_000) return null;
  const dt = time / stepsNeeded;
  const c = dt / (dx * dx);
  let a = Float64Array.from(u);
  let b = new Float64Array(M);
  if (time === 0) return a;
  for (let k = 0; k < stepsNeeded; k++) {
    for (let i = 0; i < M; i++) {
      const l = a[i === 0 ? M - 1 : i - 1];
      const r = a[i === M - 1 ? 0 : i + 1];
      b[i] = a[i] + c * (l - 2 * a[i] + r);
    }
    [a, b] = [b, a];
  }
  return a;
}
