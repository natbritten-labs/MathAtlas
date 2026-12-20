/**
 * Geodesics of the Schwarzschild spacetime, in geometric units with G = c = M = 1, so the horizon
 * is at r = 2, the photon sphere at r = 3 and the innermost stable circular orbit at r = 6.
 *
 *   ds² = −f dt² + dr²/f + r² dΩ²,  f(r) = 1 − 2/r.
 *
 * A free particle moving in the equatorial plane has two conserved quantities per unit mass, the
 * energy E = f dt/dτ and the angular momentum L = r² dφ/dτ, and its radius obeys
 *
 *   (dr/dτ)² = E² − V(r),  V(r) = f (1 + L²/r²),
 *   d²r/dτ² = −1/r² + L²/r³ − 3L²/r⁴.
 *
 * The last term is the whole difference from Newton. For light, u = 1/r obeys the Binet equation
 * u″ + u = 3u² (with ′ = d/dφ) and (u′)² = 1/b² − u²(1 − 2u), where b = L/E is the impact parameter.
 */

export const HORIZON = 2;
export const PHOTON_SPHERE = 3;
export const ISCO = 6;
/** The innermost bound circular orbit, where a circular orbit has E = 1. */
export const MARGINALLY_BOUND = 4;
/** Critical impact parameter √27: light aimed closer than this falls in. */
export const B_CRIT = Math.sqrt(27);

export const f = (r: number) => 1 - 2 / r;

/** Effective potential for a massive particle with angular momentum L per unit mass. */
export function vTimelike(r: number, L: number): number {
  return f(r) * (1 + (L * L) / (r * r));
}

/** Effective potential for light, f/r²: (du/dφ)² + u²f = 1/b². Its peak is 1/27 at r = 3. */
export function vNull(r: number): number {
  return f(r) / (r * r);
}

export interface CircularOrbit {
  r: number;
  /** Energy per unit mass at infinity. */
  E: number;
  /** Angular momentum per unit mass. */
  L: number;
  /** Angular velocity dφ/dt seen from far away: Kepler's √(M/r³), exactly. */
  omega: number;
  /** dt/dτ: how many far-away seconds pass per second on the orbiting clock. */
  ut: number;
  /** Orbital speed measured by a static observer at r. */
  speed: number;
  stable: boolean;
}

/** The circular geodesic at radius r (> 3). */
export function circularOrbit(r: number): CircularOrbit {
  if (!(r > 3)) throw new RangeError('Circular orbits exist only outside the photon sphere, r > 3M');
  const q = 1 - 3 / r;
  return {
    r,
    E: f(r) / Math.sqrt(q),
    L: r / Math.sqrt(r - 3),
    omega: Math.sqrt(1 / r ** 3),
    ut: 1 / Math.sqrt(q),
    speed: 1 / Math.sqrt(r - 2),
    stable: r >= ISCO,
  };
}

/** Binding energy 1 − E of a circular orbit: the fraction of rest mass radiated reaching it. */
export function bindingEnergy(r: number): number {
  return 1 - circularOrbit(r).E;
}

/** Radii of the circular orbits with angular momentum L: [unstable, stable], or null if L² < 12. */
export function circularRadii(L: number): [number, number] | null {
  let d = L * L - 12;
  if (d < -1e-12) return null;
  d = Math.max(0, d);
  const s = Math.sqrt(L * L * d);
  return [(L * L - s) / 2, (L * L + s) / 2];
}

/* ---------------- Timelike orbits ---------------- */

export interface OrbitSample {
  tau: number;
  t: number;
  r: number;
  phi: number;
}

export interface OrbitResult {
  samples: OrbitSample[];
  E: number;
  L: number;
  /** 'plunged' if the particle crossed r = 2.0001, 'escaped' past rMax, else 'running'. */
  fate: 'plunged' | 'escaped' | 'running';
  /** Largest |E(τ) − E(0)| seen, a check on the integrator. */
  energyDrift: number;
}

/**
 * Integrate a timelike equatorial geodesic from radius r0 with radial velocity dr/dτ = vr0 and
 * angular momentum L, by RK4 on (t, r, dr/dτ, φ) with a step that shrinks near the hole.
 */
export function integrateOrbit(
  r0: number,
  vr0: number,
  L: number,
  { maxTau = 5000, maxSteps = 40_000, rMax = 400, step = 0.5, sampleEvery = 1 } = {},
): OrbitResult {
  if (!(r0 > 2)) throw new RangeError('Start outside the horizon, r0 > 2M');
  const E = Math.sqrt(vr0 * vr0 + vTimelike(r0, L));
  const deriv = (r: number, vr: number): [number, number, number, number] => {
    const fr = f(r);
    return [E / fr, vr, -1 / (r * r) + (L * L) / r ** 3 - (3 * L * L) / r ** 4, L / (r * r)];
  };
  let t = 0;
  let r = r0;
  let vr = vr0;
  let phi = 0;
  let tau = 0;
  const samples: OrbitSample[] = [{ tau, t, r, phi }];
  let drift = 0;
  let fate: OrbitResult['fate'] = 'running';
  for (let i = 0; i < maxSteps && tau < maxTau; i++) {
    const h = step * Math.min(1, ((r - 2) / 4) ** 1.5 + 0.02) * Math.min(4, Math.max(1, (r / 20) ** 1.5));
    const k1 = deriv(r, vr);
    const k2 = deriv(r + (h / 2) * k1[1], vr + (h / 2) * k1[2]);
    const k3 = deriv(r + (h / 2) * k2[1], vr + (h / 2) * k2[2]);
    const k4 = deriv(r + h * k3[1], vr + h * k3[2]);
    t += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    r += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    vr += (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    phi += (h / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
    tau += h;
    if (!(r > 2.0001) || !Number.isFinite(r)) {
      fate = 'plunged';
      samples.push({ tau, t: Number.isFinite(t) ? t : samples[samples.length - 1].t, r: Math.max(2, Number.isFinite(r) ? r : 2), phi });
      break;
    }
    if (r > rMax) {
      fate = 'escaped';
      samples.push({ tau, t, r, phi });
      break;
    }
    drift = Math.max(drift, Math.abs(Math.sqrt(Math.max(0, vr * vr + vTimelike(r, L))) - E));
    if (i % sampleEvery === 0) samples.push({ tau, t, r, phi });
  }
  return { samples, E, L, fate, energyDrift: drift };
}

/**
 * The same start under Newton's gravity, r̈ = −1/r² + L²/r³ in absolute time, for comparison.
 * Returns samples with tau = t.
 */
export function integrateNewtonOrbit(r0: number, vr0: number, L: number, { maxT = 5000, maxSteps = 40_000, rMax = 400, step = 0.5 } = {}): OrbitSample[] {
  let r = r0;
  let vr = vr0;
  let phi = 0;
  let t = 0;
  const out: OrbitSample[] = [{ tau: 0, t: 0, r, phi }];
  const acc = (x: number) => -1 / (x * x) + (L * L) / x ** 3;
  for (let i = 0; i < maxSteps && t < maxT; i++) {
    const h = step * Math.min(1, (r / 6) ** 1.5) * Math.min(4, Math.max(1, (r / 20) ** 1.5));
    const k1r = vr;
    const k1v = acc(r);
    const k2r = vr + (h / 2) * k1v;
    const k2v = acc(r + (h / 2) * k1r);
    const k3r = vr + (h / 2) * k2v;
    const k3v = acc(r + (h / 2) * k2r);
    const k4r = vr + h * k3v;
    const k4v = acc(r + h * k3r);
    const k1p = L / (r * r);
    const k2p = L / (r + (h / 2) * k1r) ** 2;
    const k3p = L / (r + (h / 2) * k2r) ** 2;
    const k4p = L / (r + h * k3r) ** 2;
    r += (h / 6) * (k1r + 2 * k2r + 2 * k3r + k4r);
    vr += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    phi += (h / 6) * (k1p + 2 * k2p + 2 * k3p + k4p);
    t += h;
    if (!(r > 0.05) || r > rMax) break;
    out.push({ tau: t, t, r, phi });
  }
  return out;
}

/** Angles φ of successive closest approaches, interpolated with a parabola through each minimum. */
export function periapsisAngles(samples: readonly OrbitSample[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < samples.length - 1; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    const c = samples[i + 1];
    if (b.r <= a.r && b.r < c.r) {
      // Fit r(φ) through the three points and take the vertex.
      const x0 = a.phi - b.phi;
      const x2 = c.phi - b.phi;
      const d0 = a.r - b.r;
      const d2 = c.r - b.r;
      const denom = x0 * x2 * (x0 - x2);
      if (denom === 0) {
        out.push(b.phi);
        continue;
      }
      const A = (x2 * d0 - x0 * d2) / denom;
      const B = (x0 * x0 * d2 - x2 * x2 * d0) / denom;
      out.push(A !== 0 ? b.phi - B / (2 * A) : b.phi);
    }
  }
  return out;
}

/** Energy and angular momentum of the bound orbit with periapsis rp and apoapsis ra (exact). */
export function orbitFromTurningPoints(rp: number, ra: number): { E: number; L: number } | null {
  if (!(rp > 2 && ra >= rp)) return null;
  if (ra === rp) {
    if (rp <= 3) return null;
    const c = circularOrbit(rp);
    return { E: c.E, L: c.L };
  }
  const L2 = (f(ra) - f(rp)) / (f(rp) / (rp * rp) - f(ra) / (ra * ra));
  if (!(L2 > 0)) return null;
  const E2 = f(rp) * (1 + L2 / (rp * rp));
  // The orbit is bound between rp and ra only if the third root of the cubic lies inside rp.
  const u1 = 1 / ra;
  const u2 = 1 / rp;
  const u3 = 0.5 - u1 - u2;
  if (!(u3 > u2)) return null;
  return { E: Math.sqrt(E2), L: Math.sqrt(L2) };
}

/** Complete elliptic integral of the first kind K(k), by the arithmetic–geometric mean. */
export function ellipticK(k: number): number {
  if (!(k >= 0 && k < 1)) return Infinity;
  let a = 1;
  let b = Math.sqrt(1 - k * k);
  for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15 * a; i++) {
    const m = (a + b) / 2;
    b = Math.sqrt(a * b);
    a = m;
  }
  return Math.PI / (2 * a);
}

/**
 * Angle swept from one periapsis to the next for the bound orbit between rp and ra, exactly, as
 * a complete elliptic integral: Δφ = 4K(k)/√(2(u₃ − u₁)), k² = (u₂ − u₁)/(u₃ − u₁).
 * Subtract 2π for the precession per orbit.
 */
export function periapsisAdvanceExact(rp: number, ra: number): number {
  const u1 = 1 / ra;
  const u2 = 1 / rp;
  const u3 = 0.5 - u1 - u2;
  if (!(u3 > u2)) return Infinity;
  const k = Math.sqrt((u2 - u1) / (u3 - u1));
  return (4 * ellipticK(k)) / Math.sqrt(2 * (u3 - u1));
}

/** Einstein's weak-field precession per orbit, 6πM/(a(1 − e²)). */
export function precessionWeakField(a: number, e: number): number {
  return (6 * Math.PI) / (a * (1 - e * e));
}

/* ---------------- Light ---------------- */

/** Smallest positive root u₀ of u²(1 − 2u) = 1/b²: the closest approach is 1/u₀. Null if captured. */
export function turningU(b: number): number | null {
  if (!(b > B_CRIT)) return null;
  const target = 1 / (b * b);
  let lo = 0;
  let hi = 1 / 3;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (mid * mid * (1 - 2 * mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Closest approach of light with impact parameter b, or null if it is captured. */
export function closestApproach(b: number): number | null {
  const u0 = turningU(b);
  return u0 === null ? null : 1 / u0;
}

/** 64-point Gauss–Legendre nodes and weights on [0, 1], built once. */
export const GL = gaussLegendre(64);

function gaussLegendre(n: number): { x: number[]; w: number[] } {
  const x: number[] = [];
  const w: number[] = [];
  for (let i = 1; i <= n; i++) {
    let z = Math.cos((Math.PI * (i - 0.25)) / (n + 0.5));
    let dp = 0;
    for (let it = 0; it < 100; it++) {
      let p0 = 1;
      let p1 = z;
      for (let k = 2; k <= n; k++) {
        const p2 = ((2 * k - 1) * z * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      dp = (n * (z * p1 - p0)) / (z * z - 1);
      const dz = p1 / dp;
      z -= dz;
      if (Math.abs(dz) < 1e-15) break;
    }
    x.push((1 - z) / 2);
    w.push(1 / ((1 - z * z) * dp * dp));
  }
  return { x, w };
}

/**
 * ∫ du/√(1/b² − u² + 2u³) from u = u₀(1 − s²) to u₀, as an integral over s ∈ [0, sMax] with the
 * endpoint singularity removed: the integrand becomes 2√(u₀/Q(u)), with Q the quadratic left after
 * dividing out (u₀ − u).
 */
function sweptToTurning(u0: number, sMax: number): number {
  let sum = 0;
  for (let i = 0; i < GL.x.length; i++) {
    const s = GL.x[i] * sMax;
    const u = u0 * (1 - s * s);
    const Q = (1 - 2 * u0) * (u + u0) - 2 * u * u;
    sum += GL.w[i] * 2 * Math.sqrt(u0 / Q);
  }
  return sum * sMax;
}

/** Exact bending angle of light passing at impact parameter b (radians); Infinity if captured. */
export function deflectionExact(b: number): number {
  const u0 = turningU(b);
  if (u0 === null) return Infinity;
  return 2 * sweptToTurning(u0, 1) - Math.PI;
}

/** Einstein's weak-field bending 4M/b, plus the second-order term 15πM²/(4b²) if asked. */
export function deflectionWeak(b: number, secondOrder = false): number {
  return 4 / b + (secondOrder ? (15 * Math.PI) / (4 * b * b) : 0);
}

/** Angle φ swept by light from radius rObs, inward past its turning point, out to infinity. */
export function sweptFrom(rObs: number, b: number): number {
  const u0 = turningU(b);
  if (u0 === null) return Infinity;
  const uObs = 1 / rObs;
  if (uObs >= u0) return NaN; // the observer is inside the closest approach: no such inward ray
  const sObs = Math.sqrt(1 - uObs / u0);
  return sweptToTurning(u0, sObs) + sweptToTurning(u0, 1);
}

/** Angle from the direction of the hole at which a static observer at r sees light of impact parameter b. */
export function viewAngle(rObs: number, b: number): number {
  const s = (b * Math.sqrt(f(rObs))) / rObs;
  return s >= 1 ? Math.PI / 2 : Math.asin(s);
}

/** Impact parameter of the ray a static observer at r sends out at angle ψ from the hole's direction. */
export function impactFromAngle(rObs: number, psi: number): number {
  return (rObs * Math.sin(psi)) / Math.sqrt(f(rObs));
}

/** Angular radius of the shadow for a static observer at r: sin ψ = √27 √(1 − 2/r) / r (outside r = 3). */
export function shadowAngle(rObs: number): number {
  const s = (B_CRIT * Math.sqrt(f(rObs))) / rObs;
  if (rObs <= 3) return Math.PI - Math.asin(Math.min(1, s));
  return Math.asin(Math.min(1, s));
}

/**
 * The Einstein ring of a point source at infinity directly behind the hole, seen by a static
 * observer at rObs: the impact parameter whose light sweeps φ = (2n + 1)π, and the angle at which
 * it is seen. n = 0 is the primary ring; n ≥ 1 are the thin rings of light that loop round first.
 */
export function einsteinRing(rObs: number, n = 0): { b: number; angle: number } | null {
  if (!(rObs > 3)) return null;
  const target = (2 * n + 1) * Math.PI;
  let lo = B_CRIT * (1 + 1e-12);
  let hi = rObs / Math.sqrt(f(rObs)) * 0.999999;
  const g = (b: number) => sweptFrom(rObs, b) - target;
  if (!(g(lo) > 0) || !(g(hi) < 0)) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const v = g(mid);
    if (Number.isNaN(v) || v < 0) hi = mid;
    else lo = mid;
  }
  const b = (lo + hi) / 2;
  return { b, angle: viewAngle(rObs, b) };
}

/** Weak-field Einstein ring angle √(4M/D) for a lens at distance D and a source far behind it. */
export function einsteinRingWeak(rObs: number): number {
  return Math.sqrt(4 / rObs);
}

export interface RayPath {
  /** Points (x, y) in units of M; the hole is at the origin and the light starts at the left. */
  points: [number, number][];
  fate: 'captured' | 'escaped' | 'orbiting';
  /** Total angle swept round the hole. */
  swept: number;
  /** Deflection: swept angle minus π, for light that escapes. */
  deflection: number;
}

/**
 * Light from far to the left (x = −rStart) moving right with impact parameter b (y = b), traced by
 * integrating the Binet equation u″ = −u + 3u² with fixed-step RK4 in φ. This is the integrator the
 * ray tracer uses.
 */
export function traceLight(b: number, { rStart = 40, h = 0.01, maxSwept = 8 * Math.PI } = {}): RayPath {
  const bb = Math.abs(b);
  if (bb < 1e-9) return { points: [[-rStart, 0], [-2, 0]], fate: 'captured', swept: 0, deflection: Infinity };
  const sign = Math.sign(b);
  // Start on the line y = b at radius rStart. φ is measured from the +x axis; incoming light has φ → π.
  const x0 = -Math.sqrt(Math.max(0, rStart * rStart - bb * bb));
  const phi0 = Math.atan2(bb, x0);
  let u = 1 / rStart;
  // ψ = φ₀ − φ is the angle swept since the start; u increases at first.
  let du = Math.sqrt(Math.max(0, 1 / (bb * bb) - u * u * (1 - 2 * u)));
  const at = (psi: number, uu: number): [number, number] => {
    const phi = phi0 - psi;
    return [Math.cos(phi) / uu, (sign * Math.sin(phi)) / uu];
  };
  const points: [number, number][] = [at(0, u)];
  let psi = 0;
  let fate: RayPath['fate'] = 'orbiting';
  const acc = (x: number) => -x + 3 * x * x;
  while (psi < maxSwept) {
    const k1u = du;
    const k1v = acc(u);
    const k2u = du + (h / 2) * k1v;
    const k2v = acc(u + (h / 2) * k1u);
    const k3u = du + (h / 2) * k2v;
    const k3v = acc(u + (h / 2) * k2u);
    const k4u = du + h * k3v;
    const k4v = acc(u + h * k3u);
    const nu = u + (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
    const ndu = du + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    if (nu <= 0) {
      psi += h * (u / (u - nu));
      fate = 'escaped';
      break;
    }
    u = nu;
    du = ndu;
    psi += h;
    points.push(at(psi, u));
    if (u >= 0.5) {
      fate = 'captured';
      break;
    }
  }
  const swept = Math.PI - phi0 + psi;
  if (fate === 'escaped') {
    const phi = phi0 - psi;
    const last = points[points.length - 1];
    const far = rStart * 1.6;
    points.push([last[0] + Math.cos(phi) * far, last[1] + sign * Math.sin(phi) * far]);
  }
  return { points, fate, swept, deflection: fate === 'escaped' ? swept - Math.PI : Infinity };
}

/* ---------------- Falling in ---------------- */

export interface Infall {
  /** Proper time on the falling clock. */
  tau: number;
  /** Schwarzschild time, the time of a distant observer's clock. */
  t: number;
  r: number;
}

/** Proper time to fall from rest at R to the singularity: π√(R³/8). */
export function properFallTime(R: number): number {
  return Math.PI * Math.sqrt(R ** 3 / 8);
}

/**
 * Radial fall from rest at R, parametrised by the cycloid angle η ∈ [0, π]:
 *   r = (R/2)(1 + cos η),  τ = √(R³/8)(η + sin η),
 *   t = 2 ln|(√(R/2 − 1) + tan(η/2)) / (√(R/2 − 1) − tan(η/2))| + 2√(R/2 − 1)(η + (R/4)(η + sin η)).
 * t is infinite at the horizon (tan(η/2) = √(R/2 − 1)) and is only given outside it.
 */
export function infallAt(R: number, eta: number): Infall {
  const r = (R / 2) * (1 + Math.cos(eta));
  const tau = Math.sqrt(R ** 3 / 8) * (eta + Math.sin(eta));
  const q = Math.sqrt(R / 2 - 1);
  const tn = Math.tan(eta / 2);
  const t = r > 2 ? 2 * Math.log(Math.abs((q + tn) / (q - tn))) + 2 * q * (eta + (R / 4) * (eta + Math.sin(eta))) : Infinity;
  return { tau, t, r };
}

/** The cycloid angle at which the fall from R reaches radius r. */
export function etaAtRadius(R: number, r: number): number {
  return Math.acos(Math.max(-1, Math.min(1, (2 * r) / R - 1)));
}

/** The cycloid angle at which the fall from R has used proper time tau (Newton's method). */
export function etaAtProperTime(R: number, tau: number): number {
  const k = Math.sqrt(R ** 3 / 8);
  const target = Math.max(0, Math.min(Math.PI, tau / k));
  let eta = target / 2;
  for (let i = 0; i < 60; i++) {
    const g = eta + Math.sin(eta) - target;
    const dg = 1 + Math.cos(eta);
    if (dg < 1e-12) break;
    const next = Math.max(0, Math.min(Math.PI, eta - g / dg));
    if (Math.abs(next - eta) < 1e-14) {
      eta = next;
      break;
    }
    eta = next;
  }
  // Near η = π the derivative vanishes; finish by bisection.
  if (Math.abs(eta + Math.sin(eta) - target) > 1e-9) {
    let lo = 0;
    let hi = Math.PI;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (mid + Math.sin(mid) < target) lo = mid;
      else hi = mid;
    }
    eta = (lo + hi) / 2;
  }
  return eta;
}

/**
 * Frequency received far away, divided by the frequency emitted, from a probe falling radially from
 * rest at R as it passes r: E − √(E² − f(r)) with E = √(1 − 2/R). It starts at the static redshift
 * √f(R) and goes to zero at the horizon.
 */
export function infallRedshift(R: number, r: number): number {
  const E = Math.sqrt(f(R));
  const fr = f(r);
  if (fr <= 0) return 0;
  // E − √(E² − f), written to avoid cancellation near the horizon.
  return fr / (E + Math.sqrt(Math.max(0, E * E - fr)));
}

/**
 * Arrival time far away of a signal sent from the falling probe at radius r, up to a constant:
 * t − r* with the tortoise coordinate r* = r + 2 ln(r/2 − 1). It grows without bound near r = 2.
 */
export function arrivalTime(R: number, r: number): number {
  const eta = etaAtRadius(R, r);
  const { t } = infallAt(R, eta);
  return t - tortoise(r);
}

/** Tortoise coordinate r* = r + 2 ln(r/2 − 1) (r > 2). */
export function tortoise(r: number): number {
  return r + 2 * Math.log(r / 2 - 1);
}

/** Clock rate of a static observer at r relative to one far away: √(1 − 2/r). */
export function staticClockRate(r: number): number {
  return Math.sqrt(Math.max(0, f(r)));
}

/** Clock rate dτ/dt of a circular orbit at r, relative to far away: √(1 − 3/r). */
export function orbitClockRate(r: number): number {
  return Math.sqrt(Math.max(0, 1 - 3 / r));
}

/** Tidal stretching per unit length along the radius, 2M/r³ (in units of 1/M²). */
export function tidalStretch(r: number): number {
  return 2 / r ** 3;
}

export interface FrozenStarSample {
  /** Arrival time far away, measured from the arrival of the first signal, in M. */
  u: number;
  r: number;
  /** Received over emitted frequency. */
  g: number;
}

/**
 * What a distant observer receives from a probe dropped from rest at R: for emission radii
 * approaching the horizon geometrically, the arrival time and the frequency ratio. Late on, g falls
 * as e^(−u/4M), the hole's surface gravity κ = 1/4M setting the rate.
 */
export function frozenStarTrack(R: number, samples = 400, closest = 1e-12): FrozenStarSample[] {
  const out: FrozenStarSample[] = [];
  const u0 = arrivalTime(R, R * (1 - 1e-9));
  for (let i = 0; i <= samples; i++) {
    // From r = R down to 2(1 + closest), geometric in r − 2.
    const s = (R - 2) * (closest * 2 / (R - 2)) ** (i / samples);
    const r = 2 + s;
    const rr = Math.min(r, R * (1 - 1e-9));
    out.push({ u: arrivalTime(R, rr) - u0, r: rr, g: infallRedshift(R, rr) });
  }
  return out;
}

/** The e-folding time of g over the last part of a frozen-star track (should approach 4M). */
export function redshiftEfoldTime(track: readonly FrozenStarSample[]): number {
  const a = track[Math.floor(track.length * 0.8)];
  const b = track[track.length - 1];
  return (b.u - a.u) / Math.log(a.g / b.g);
}

/**
 * Strong-deflection limit for light passing just outside the photon sphere (Bozza 2002, for
 * Schwarzschild): deflection ≈ −ln(b/b_c − 1) + ln(216(7 − 4√3)) − π. Each extra loop needs b
 * closer to b_c by a factor e^(2π) ≈ 535.
 */
export function deflectionStrong(b: number): number {
  return -Math.log(b / B_CRIT - 1) + Math.log(216 * (7 - 4 * Math.sqrt(3))) - Math.PI;
}

/**
 * The path of a light ray with impact parameter b > b_c that comes in from the left (from x → −∞
 * along y = b), integrated outwards from its closest approach in both directions, which avoids the
 * growth of errors near the unstable photon orbit. Points in units of M, up to radius rMax.
 */
export function lightPathFromTurning(b: number, { h = 0.005, rMax = 40 } = {}): { points: [number, number][]; swept: number } | null {
  const u0 = turningU(b);
  if (u0 === null) return null;
  const uEnd = 1 / rMax;
  // Integrate u'' = −u + 3u² from u = u0, u' = 0, while u decreases to uEnd.
  const half: { psi: number; u: number }[] = [{ psi: 0, u: u0 }];
  let u = u0;
  let du = 0;
  let psi = 0;
  const acc = (x: number) => -x + 3 * x * x;
  for (let i = 0; i < 400_000 && u > uEnd; i++) {
    const k1u = du;
    const k1v = acc(u);
    const k2u = du + (h / 2) * k1v;
    const k2v = acc(u + (h / 2) * k1u);
    const k3u = du + (h / 2) * k2v;
    const k3v = acc(u + (h / 2) * k2u);
    const k4u = du + h * k3v;
    const k4v = acc(u + h * k3u);
    u += (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
    du += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    psi += h;
    half.push({ psi, u: Math.max(u, uEnd) });
  }
  // Total angle swept between the two asymptotes, from the exact integral.
  const swept = deflectionExact(b) + Math.PI;
  const phiT = Math.PI - swept / 2;
  const points: [number, number][] = [];
  for (let i = half.length - 1; i >= 0; i--) {
    const p = phiT + half[i].psi;
    points.push([Math.cos(p) / half[i].u, Math.sin(p) / half[i].u]);
  }
  for (let i = 1; i < half.length; i++) {
    const p = phiT - half[i].psi;
    points.push([Math.cos(p) / half[i].u, Math.sin(p) / half[i].u]);
  }
  return { points, swept };
}
