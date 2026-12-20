/**
 * Spinning (Kerr) black holes, in units G = c = M = 1 with spin parameter a = J/M ∈ [0, 1).
 * Formulas from J. M. Bardeen, W. H. Press and S. A. Teukolsky, "Rotating black holes: locally
 * nonrotating frames, energy extraction, and scalar synchrotron radiation", ApJ 178, 347 (1972),
 * and J. M. Bardeen, "Timelike and null geodesics in the Kerr metric", in Black Holes
 * (Les Houches 1972), for the shadow.
 */

/** Outer and inner horizons r± = 1 ± √(1 − a²). */
export function horizons(a: number): { outer: number; inner: number } {
  const s = Math.sqrt(Math.max(0, 1 - a * a));
  return { outer: 1 + s, inner: 1 - s };
}

/** Outer edge of the ergosphere at polar angle θ: r = 1 + √(1 − a² cos²θ). It touches the horizon at the poles. */
export function ergosphere(a: number, theta: number): number {
  return 1 + Math.sqrt(Math.max(0, 1 - a * a * Math.cos(theta) ** 2));
}

/** Innermost stable circular orbit (Bardeen–Press–Teukolsky). Prograde orbits go round with the spin. */
export function iscoRadius(a: number, prograde = true): number {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const s = Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
  return prograde ? 3 + z2 - s : 3 + z2 + s;
}

/** Radius of the circular photon orbit in the equatorial plane: 2{1 + cos[(2/3) arccos(∓a)]}. */
export function photonOrbitRadius(a: number, prograde = true): number {
  return 2 * (1 + Math.cos((2 / 3) * Math.acos(prograde ? -a : a)));
}

/** Energy per unit mass of the equatorial circular orbit at r (BPT eq. 2.12). */
export function circularEnergy(a: number, r: number, prograde = true): number {
  const s = prograde ? 1 : -1;
  const sq = Math.sqrt(r);
  return (r ** 1.5 - 2 * sq + s * a) / (r ** 0.75 * Math.sqrt(r ** 1.5 - 3 * sq + 2 * s * a));
}

/** Angular velocity dφ/dt of the equatorial circular orbit at r. */
export function circularOmega(a: number, r: number, prograde = true): number {
  const s = prograde ? 1 : -1;
  return s / (r ** 1.5 + s * a);
}

/** Radiative efficiency of a thin disk ending at the ISCO: 1 − E_ISCO. 5.7% at a = 0, 42% as a → 1. */
export function efficiency(a: number, prograde = true): number {
  return 1 - circularEnergy(a, iscoRadius(a, prograde), prograde);
}

/**
 * Frame-dragging angular velocity ω = −g_tφ/g_φφ = 2ar / ((r² + a²)² − a²Δ sin²θ), the rate at
 * which a zero-angular-momentum observer is carried round. At the horizon it is Ω_H = a/(2r₊).
 */
export function frameDragging(a: number, r: number, theta = Math.PI / 2): number {
  const delta = r * r - 2 * r + a * a;
  return (2 * a * r) / ((r * r + a * a) ** 2 - a * a * delta * Math.sin(theta) ** 2);
}

/** Angular velocity of the horizon, a/(2r₊) = a/(r₊² + a²). */
export function horizonOmega(a: number): number {
  const rp = horizons(a).outer;
  return a / (rp * rp + a * a);
}

/** Horizon area 8π(1 + √(1 − a²)) M², in units of M². */
export function horizonArea(a: number): number {
  return 8 * Math.PI * (1 + Math.sqrt(Math.max(0, 1 - a * a)));
}

/** Irreducible mass √(A/16π): the part of the mass that no process can extract. */
export function irreducibleMass(a: number): number {
  return Math.sqrt(horizonArea(a) / (16 * Math.PI));
}

/**
 * The outline of the shadow seen by a distant observer at inclination θₒ from the spin axis, as
 * celestial coordinates (α, β) in units of M (Bardeen 1973). Spherical photon orbits at radius r
 * between the prograde and retrograde equatorial photon orbits have constants
 *   ξ = [r²(3 − r) − a²(r + 1)] / [a(r − 1)],
 *   η = r³[4a² − r(r − 3)²] / [a²(r − 1)²],
 * and appear at α = −ξ/sin θₒ, β = ±√(η + a² cos²θₒ − ξ² cot²θₒ).
 * At a → 0 the outline is the circle of radius √27. Returns a closed loop of points.
 */
export function shadowOutline(a: number, inclination: number, n = 400): [number, number][] {
  const inc = Math.max(1e-3, Math.min(Math.PI - 1e-3, inclination));
  if (a < 1e-6) {
    const R = Math.sqrt(27);
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = (2 * Math.PI * i) / n;
      return [R * Math.cos(t), R * Math.sin(t)];
    });
  }
  const r1 = photonOrbitRadius(a, true);
  const r2 = photonOrbitRadius(a, false);
  const upper: [number, number][] = [];
  const sin = Math.sin(inc);
  const cot = Math.cos(inc) / sin;
  // Sample r densely near the ends, where β goes to zero like a square root.
  for (let i = 0; i <= n; i++) {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / n);
    const r = r1 + (r2 - r1) * t;
    const xi = (r * r * (3 - r) - a * a * (r + 1)) / (a * (r - 1));
    const eta = (r ** 3 * (4 * a * a - r * (r - 3) ** 2)) / (a * a * (r - 1) ** 2);
    const b2 = eta + a * a * Math.cos(inc) ** 2 - xi * xi * cot * cot;
    if (b2 < 0) continue;
    upper.push([-xi / sin, Math.sqrt(b2)]);
  }
  const lower = upper.slice().reverse().map(([x, y]) => [x, -y] as [number, number]);
  return [...upper, ...lower, upper[0]];
}

/**
 * The Penrose process in the equatorial plane. A particle of unit rest mass falls from rest at
 * infinity (E₀ = 1) and, at its turning point r, splits into two pieces. The first piece is given
 * rest mass μ₁ and angular momentum L₁ and is also at a turning point there, which fixes its
 * energy E₁; the second takes the rest, E₂ = E₀ − E₁, L₂ = L₀ − L₁, and its rest mass follows
 * from conservation of four-momentum. If E₁ < 0 (possible only inside the ergosphere), the second
 * piece leaves with more energy than the particle brought in.
 */
export interface PenroseResult {
  ok: boolean;
  reason?: string;
  L0: number;
  E1: number;
  E2: number;
  L2: number;
  /** Rest mass of the escaping piece (from its four-momentum). */
  mu2: number;
  /** Energy gained, (E₂ − E₀)/E₀. */
  gain: number;
}

/** Coefficients of the equatorial turning-point condition A E² − 2B E − C = 0 for rest mass μ. */
function turningEnergy(a: number, r: number, L: number, mu: number, branch: 1 | -1 = 1): number {
  const delta = r * r - 2 * r + a * a;
  const A = r ** 3 + a * a * r + 2 * a * a;
  const B = 2 * a * L;
  const C = (r - 2) * L * L + delta * r * mu * mu;
  const disc = B * B + A * C;
  if (disc < 0) return NaN;
  return (B + branch * Math.sqrt(disc)) / A;
}

/** Angular momentum of a particle with E = 1 that has a turning point at r (prograde branch). */
function turningMomentum(a: number, r: number): number {
  // (r³ + a²r + 2a²) − 4aL − (r − 2)L² − Δr = 0, solved for L > 0.
  const delta = r * r - 2 * r + a * a;
  const A = r - 2;
  const k = r ** 3 + a * a * r + 2 * a * a - delta * r;
  if (Math.abs(A) < 1e-12) return k / (4 * a);
  const disc = 16 * a * a + 4 * A * k;
  return (-4 * a + Math.sqrt(Math.max(0, disc))) / (2 * A);
}

export function penroseSplit(a: number, r: number, L1: number, mu1 = 0): PenroseResult {
  const bad = (reason: string): PenroseResult => ({ ok: false, reason, L0: NaN, E1: NaN, E2: NaN, L2: NaN, mu2: NaN, gain: NaN });
  const { outer } = horizons(a);
  if (!(r > outer)) return bad('The split must happen outside the horizon.');
  const L0 = turningMomentum(a, r);
  if (!Number.isFinite(L0)) return bad('No infalling orbit turns at this radius.');
  const E1 = turningEnergy(a, r, L1, mu1, 1);
  if (!Number.isFinite(E1)) return bad('No orbit with this angular momentum can turn here.');
  const E2 = 1 - E1;
  const L2 = L0 - L1;
  const delta = r * r - 2 * r + a * a;
  // Inverse metric in the equatorial plane, applied to the covariant (p_t, p_φ) = (−E, L).
  const gtt = -(r ** 3 + a * a * r + 2 * a * a) / (r * delta);
  const gtp = -(2 * a) / (r * delta);
  const gpp = (r - 2) / (r * delta);
  const norm2 = gtt * E2 * E2 - 2 * gtp * E2 * L2 + gpp * L2 * L2;
  // For a timelike momentum p·p = −μ², so μ² = −norm2.
  const mu2sq = -norm2;
  if (mu2sq < -1e-9) return bad('The pieces would need to move faster than light.');
  const pt2 = -gtt * E2 + gtp * L2;
  if (pt2 <= 0) return bad('The second piece would have to move backwards in time.');
  const pt1 = -gtt * E1 + gtp * L1;
  if (pt1 <= 0) return bad('The first piece would have to move backwards in time.');
  const mu2 = Math.sqrt(Math.max(0, mu2sq));
  if (mu1 + mu2 > 1 + 1e-9) return bad('The pieces would weigh more than the original particle.');
  return { ok: true, L0, E1, E2, L2, mu2, gain: E2 - 1 };
}

/** The most energy one split can extract for an extremal hole, at the horizon: (√2 − 1)/2 ≈ 20.7%. */
export const PENROSE_MAX_GAIN = (Math.SQRT2 - 1) / 2;

/** The range of L₁ (photon fragment) for which a split at radius r is physically possible, or null. */
export function penroseRange(a: number, r: number, mu1 = 0): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let L = -10; L <= 10; L += 0.02) {
    if (penroseSplit(a, r, L, mu1).ok) {
      lo = Math.min(lo, L);
      hi = Math.max(hi, L);
    }
  }
  if (!Number.isFinite(lo)) return null;
  // Refine both ends by bisection.
  const edge = (inside: number, outside: number) => {
    for (let i = 0; i < 40; i++) {
      const mid = (inside + outside) / 2;
      if (penroseSplit(a, r, mid, mu1).ok) inside = mid;
      else outside = mid;
    }
    return inside;
  };
  return [edge(lo, lo - 0.02), edge(hi, hi + 0.02)];
}

/**
 * Clock rate dτ/dt of a prograde circular equatorial orbit at Boyer–Lindquist radius r around a
 * Kerr hole of spin a, compared with a clock far away (G = c = M = 1):
 *   dt/dτ = (r^(3/2) + a) / (r^(3/4) √(r^(3/2) − 3r^(1/2) + 2a)).
 */
export function orbitClockRateKerr(a: number, r: number): number {
  const s = r ** 1.5 - 3 * Math.sqrt(r) + 2 * a;
  if (!(s > 0)) return 0;
  return (r ** 0.75 * Math.sqrt(s)) / (r ** 1.5 + a);
}

/**
 * The spin at which a planet on the innermost stable prograde orbit ages `factor` times more slowly
 * than a clock far away, found by bisection on log(1 − a). Returns 1 − a, which is tiny.
 */
export function spinDeficitForSlowdown(factor: number): number {
  let lo = -20; // log10(1 − a)
  let hi = -0.01;
  const slow = (k: number) => {
    const a = 1 - 10 ** k;
    return 1 / orbitClockRateKerr(a, iscoRadius(a, true));
  };
  if (slow(hi) >= factor) return 10 ** hi;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (slow(mid) > factor) lo = mid;
    else hi = mid;
  }
  return 10 ** ((lo + hi) / 2);
}

/**
 * Change in horizon area when the hole (M = 1, J = a) swallows a small piece of rest mass m with
 * energy E and angular momentum L per unit mass, per unit m: from A = 8π(M² + √(M⁴ − J²)),
 *   dA/m = 8π[(2 + 2/s)E − (a/s)L] = (16π(1 + s)/s)(E − Ω_H L),   s = √(1 − a²).
 * Anything that can cross the horizon has E ≥ Ω_H L, so the area never shrinks.
 */
export function areaChange(a: number, E: number, L: number): number {
  const s = Math.sqrt(Math.max(1e-12, 1 - a * a));
  return 8 * Math.PI * ((2 + 2 / s) * E - (a / s) * L);
}

/** The split angular momentum L₁ in the allowed range that gives the captured piece the least energy. */
export function bestPenroseSplit(a: number, r: number, mu1 = 0): { L1: number; result: PenroseResult } | null {
  const range = penroseRange(a, r, mu1);
  if (!range) return null;
  let best: { L1: number; result: PenroseResult } | null = null;
  const n = 400;
  for (let i = 0; i <= n; i++) {
    const L1 = range[0] + ((range[1] - range[0]) * i) / n;
    const result = penroseSplit(a, r, L1, mu1);
    if (result.ok && (!best || result.E1 < best.result.E1)) best = { L1, result };
  }
  return best;
}
