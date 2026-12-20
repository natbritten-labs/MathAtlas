import { C, G, HBAR, M_SUN } from './units';

/**
 * How stars become black holes: hydrostatic equilibrium, white dwarfs and the Chandrasekhar limit,
 * neutron stars and the Tolman–Oppenheimer–Volkoff limit.
 */

/* ---------------- Lane–Emden polytropes ---------------- */

/**
 * Solve the Lane–Emden equation θ″ + (2/ξ)θ′ + θⁿ = 0, θ(0) = 1, θ′(0) = 0, by RK4 from a series
 * start. Returns the first zero ξ₁ and −ξ₁²θ′(ξ₁), the two numbers that fix a polytrope's
 * radius and mass.
 */
export function laneEmden(n: number, h = 1e-3): { xi1: number; massConstant: number } {
  let xi = 1e-4;
  // Series: θ ≈ 1 − ξ²/6 + nξ⁴/120.
  let th = 1 - (xi * xi) / 6 + (n * xi ** 4) / 120;
  let dth = -xi / 3 + (n * xi ** 3) / 30;
  const acc = (x: number, t: number, dt: number) => -(t > 0 ? t ** n : 0) - (2 / x) * dt;
  for (let i = 0; i < 2e6; i++) {
    const k1t = dth;
    const k1d = acc(xi, th, dth);
    const k2t = dth + (h / 2) * k1d;
    const k2d = acc(xi + h / 2, th + (h / 2) * k1t, dth + (h / 2) * k1d);
    const k3t = dth + (h / 2) * k2d;
    const k3d = acc(xi + h / 2, th + (h / 2) * k2t, dth + (h / 2) * k2d);
    const k4t = dth + h * k3d;
    const k4d = acc(xi + h, th + h * k3t, dth + h * k3d);
    const nth = th + (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
    const ndth = dth + (h / 6) * (k1d + 2 * k2d + 2 * k3d + k4d);
    if (nth <= 0) {
      const s = th / (th - nth);
      const xi1 = xi + s * h;
      const d1 = dth + s * (ndth - dth);
      return { xi1, massConstant: -xi1 * xi1 * d1 };
    }
    xi += h;
    th = nth;
    dth = ndth;
  }
  return { xi1: Infinity, massConstant: NaN };
}

/** Mass of a hydrogen atom (the atomic mass unit is close enough for μₑ), kg. */
const M_U = 1.66053906660e-27;

/**
 * The Chandrasekhar mass for an ultra-relativistic electron gas, from the n = 3 polytrope:
 *   M_Ch = (√(3π)/2) · ω₃ · (ħc/G)^(3/2) / (μₑ m_u)²,
 * with ω₃ = −ξ₁²θ′(ξ₁) = 2.01824 and μₑ = 2 nucleons per electron for carbon or oxygen.
 * S. Chandrasekhar, "The maximum mass of ideal white dwarfs", ApJ 74, 81 (1931).
 */
export function chandrasekharMass(mu_e = 2, omega3 = laneEmden(3).massConstant): number {
  return ((Math.sqrt(3 * Math.PI) / 2) * omega3 * ((HBAR * C) / G) ** 1.5) / (mu_e * M_U) ** 2;
}

/* ---------------- White dwarfs with the full degenerate-electron pressure ---------------- */

const M_E = 9.1093837015e-31;

/** Pressure of a zero-temperature electron gas with Fermi momentum x = p_F/(m_e c). Pa. */
export function electronPressure(x: number): number {
  const k = (M_E ** 4 * C ** 5) / (24 * Math.PI ** 2 * HBAR ** 3);
  return k * (x * (2 * x * x - 3) * Math.sqrt(1 + x * x) + 3 * Math.asinh(x));
}

/** Mass density for Fermi momentum x, with μₑ nucleons per electron. kg/m³. */
export function electronDensity(x: number, mu_e = 2): number {
  return (mu_e * M_U * (M_E * C) ** 3 * x ** 3) / (3 * Math.PI ** 2 * HBAR ** 3);
}

/**
 * Integrate Newtonian hydrostatic equilibrium dP/dr = −Gmρ/r², dm/dr = 4πr²ρ outward from central
 * Fermi momentum xc, using x as the variable (dP/dx is analytic). Returns mass (M☉) and radius (km).
 */
export function whiteDwarf(xc: number, mu_e = 2): { mass: number; radiusKm: number } {
  const dPdx = (x: number) => (M_E ** 4 * C ** 5) / (3 * Math.PI ** 2 * HBAR ** 3) * (x ** 4 / Math.sqrt(1 + x * x));
  const rho0 = electronDensity(xc, mu_e);
  // Natural length scale for the step.
  const scale = Math.sqrt(electronPressure(xc) / (G * rho0 * rho0));
  let r = scale * 1e-4;
  let m = ((4 / 3) * Math.PI * r ** 3 * rho0);
  let x = xc;
  const deriv = (rr: number, mm: number, xx: number): [number, number] => {
    const rho = electronDensity(Math.max(xx, 0), mu_e);
    return [(-G * mm * rho) / (rr * rr) / dPdx(Math.max(xx, 1e-12)), 4 * Math.PI * rr * rr * rho];
  };
  for (let i = 0; i < 200_000; i++) {
    const h = scale * 2e-3;
    const [a1, b1] = deriv(r, m, x);
    const [a2, b2] = deriv(r + h / 2, m + (h / 2) * b1, x + (h / 2) * a1);
    const [a3, b3] = deriv(r + h / 2, m + (h / 2) * b2, x + (h / 2) * a2);
    const [a4, b4] = deriv(r + h, m + h * b3, x + h * a3);
    const nx = x + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    if (nx <= 0 || !Number.isFinite(nx)) {
      const s = x / (x - nx);
      return { mass: (m + s * (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4)) / M_SUN, radiusKm: (r + s * h) / 1000 };
    }
    x = nx;
    m += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    r += h;
  }
  return { mass: m / M_SUN, radiusKm: r / 1000 };
}

/* ---------------- Neutron stars: Newton against Tolman–Oppenheimer–Volkoff ---------------- */

/**
 * A polytropic neutron-star model P = Kρ^Γ in units G = c = M☉ = 1 (lengths in units of
 * GM☉/c² = 1.477 km). K = 100, Γ = 2 is a standard test model in numerical relativity, whose
 * maximum gravitational mass is about 1.64 M☉.
 *
 * TOV (R. C. Tolman, Phys. Rev. 55, 364; J. R. Oppenheimer and G. M. Volkoff, Phys. Rev. 55, 374;
 * both 1939):
 *   dP/dr = −(ε + P)(m + 4πr³P) / (r(r − 2m)),  dm/dr = 4πr²ε,
 * where ε = ρ + P/(Γ − 1) is the total energy density. Newton keeps only dP/dr = −ρm/r².
 */
export interface StarModel {
  mass: number;
  radiusKm: number;
  /** Compactness 2Gm/(Rc²): a star is a black hole when this reaches 1. */
  compactness: number;
}

export const NS_K = 100;
export const NS_GAMMA = 2;
const KM_PER_UNIT = 1.4766250385;

export function neutronStar(rhoC: number, relativistic = true, K = NS_K, gamma = NS_GAMMA): StarModel {
  const P = (rho: number) => K * rho ** gamma;
  const rhoOf = (p: number) => (p > 0 ? (p / K) ** (1 / gamma) : 0);
  let r = 1e-6;
  let p = P(rhoC);
  const eps0 = rhoC + P(rhoC) / (gamma - 1);
  let m = (4 / 3) * Math.PI * r ** 3 * (relativistic ? eps0 : rhoC);
  const deriv = (rr: number, mm: number, pp: number): [number, number] => {
    const rho = rhoOf(pp);
    if (relativistic) {
      const eps = rho + pp / (gamma - 1);
      return [(-(eps + pp) * (mm + 4 * Math.PI * rr ** 3 * pp)) / (rr * (rr - 2 * mm)), 4 * Math.PI * rr * rr * eps];
    }
    return [(-rho * mm) / (rr * rr), 4 * Math.PI * rr * rr * rho];
  };
  const h = 1e-3;
  for (let i = 0; i < 2_000_000; i++) {
    const [a1, b1] = deriv(r, m, p);
    const [a2, b2] = deriv(r + h / 2, m + (h / 2) * b1, Math.max(0, p + (h / 2) * a1));
    const [a3, b3] = deriv(r + h / 2, m + (h / 2) * b2, Math.max(0, p + (h / 2) * a2));
    const [a4, b4] = deriv(r + h, m + h * b3, Math.max(0, p + h * a3));
    const np = p + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    const nm = m + (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    if (!(np > 1e-14 * P(rhoC)) || !Number.isFinite(np)) {
      const s = np < p ? p / (p - np) : 1;
      const R = r + Math.max(0, Math.min(1, s)) * h;
      const M = m + Math.max(0, Math.min(1, s)) * (nm - m);
      return { mass: M, radiusKm: R * KM_PER_UNIT, compactness: (2 * M) / R };
    }
    p = np;
    m = nm;
    r += h;
  }
  return { mass: m, radiusKm: r * KM_PER_UNIT, compactness: (2 * m) / r };
}

/** Sweep central density on a log grid and report each model; used for mass–radius curves. */
export function massRadiusCurve(relativistic: boolean, rhoMin = 2e-4, rhoMax = 1e-2, count = 40): (StarModel & { rhoC: number })[] {
  const out: (StarModel & { rhoC: number })[] = [];
  for (let k = 0; k < count; k++) {
    const rhoC = rhoMin * (rhoMax / rhoMin) ** (k / (count - 1));
    out.push({ ...neutronStar(rhoC, relativistic), rhoC });
  }
  return out;
}

/* ---------------- Oppenheimer–Snyder collapse ---------------- */

/**
 * A ball of pressureless dust released from rest at radius R₀ (units of its mass M) collapses with
 * its surface following exactly the radial geodesic of a falling particle (see infallAt in
 * ./schwarzschild): r = (R₀/2)(1 + cos η), τ = √(R₀³/8)(η + sin η). J. R. Oppenheimer and
 * H. Snyder, "On continued gravitational contraction", Phys. Rev. 56, 455 (1939).
 * Inside, every shell reaches r = 0 at the same proper time π√(R₀³/8), the free-fall time.
 */
export function freeFallTime(R0: number): number {
  return Math.PI * Math.sqrt(R0 ** 3 / 8);
}

/** Free-fall time in seconds for a uniform ball of mean density ρ (kg/m³): π/2 · √(3/(8πGρ)) · … = √(3π/(32Gρ)). */
export function freeFallTimeSI(density: number): number {
  return Math.sqrt((3 * Math.PI) / (32 * G * density));
}

export interface CollapseSample {
  /** Cycloid angle η, shared by every shell of the dust ball. */
  eta: number;
  /** Proper time of the dust (the same on every shell), in units of M. */
  tau: number;
  /** Areal radius of the surface. */
  surface: number;
  /** Areal radius of the event horizon, or NaN before it forms. */
  horizon: number;
}

/**
 * Oppenheimer–Snyder collapse of a dust ball of mass M = 1 released from rest at surface radius R₀.
 * Inside is a closed dust universe with scale factor a(η) = (a_m/2)(1 + cos η), where the surface
 * sits at comoving angle χ₀ with sin²χ₀ = 2/R₀ and a_m = R₀/sin χ₀; areal radius is a(η) sin χ.
 * The event horizon is the outgoing light ray (dχ/dη = 1) that reaches the surface just as the
 * surface crosses r = 2: it starts at the centre at η_h − χ₀ and grows to 2.
 */
export function osCollapse(R0: number, samples = 400): { samples: CollapseSample[]; etaHorizon: number; etaBirth: number; chi0: number } {
  const chi0 = Math.asin(Math.sqrt(2 / R0));
  const am = R0 / Math.sin(chi0);
  const etaHorizon = Math.acos(4 / R0 - 1);
  const etaBirth = etaHorizon - chi0;
  const k = Math.sqrt(R0 ** 3 / 8);
  const out: CollapseSample[] = [];
  for (let i = 0; i <= samples; i++) {
    const eta = (Math.PI * i) / samples;
    const scale = (am / 2) * (1 + Math.cos(eta));
    const chi = chi0 - (etaHorizon - eta);
    let horizon = NaN;
    if (eta >= etaHorizon) horizon = 2;
    else if (chi >= 0) horizon = scale * Math.sin(chi);
    out.push({ eta, tau: k * (eta + Math.sin(eta)), surface: scale * Math.sin(chi0), horizon });
  }
  return { samples: out, etaHorizon, etaBirth, chi0 };
}
