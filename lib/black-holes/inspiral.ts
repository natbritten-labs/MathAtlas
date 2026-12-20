import { C, G, M_SUN, PARSEC } from './units';

/**
 * Two black holes spiralling together, at leading (quadrupole, "Newtonian") order.
 *
 * Einstein's quadrupole formula gives the power radiated by a circular binary; feeding it back
 * into the orbit's energy makes the gravitational-wave frequency f (twice the orbital frequency)
 * rise as
 *   df/dt = (96/5) π^(8/3) (G𝓜/c³)^(5/3) f^(11/3),
 * where 𝓜 = (m₁m₂)^(3/5)/(m₁ + m₂)^(1/5) is the chirp mass. Integrating, with τ the time left
 * before the two would meet,
 *   f(τ) = (1/π) (5/(256 τ))^(3/8) (G𝓜/c³)^(−5/8).
 * Only the chirp mass enters, which is why it is the best-measured number of every event.
 */

/** Chirp mass (m₁m₂)^(3/5)/(m₁ + m₂)^(1/5), in whatever unit the masses are in. */
export function chirpMass(m1: number, m2: number): number {
  return (m1 * m2) ** 0.6 / (m1 + m2) ** 0.2;
}

/** G𝓜/c³ in seconds for a chirp mass in solar masses. */
export function chirpTime(mcSolar: number): number {
  return (G * mcSolar * M_SUN) / C ** 3;
}

/** Gravitational-wave frequency τ seconds before coalescence (Hz). */
export function frequencyAt(tau: number, mcSolar: number): number {
  if (!(tau > 0)) return Infinity;
  return (1 / Math.PI) * (5 / (256 * tau)) ** 0.375 * chirpTime(mcSolar) ** -0.625;
}

/** Time left before coalescence once the wave frequency reaches f (inverse of frequencyAt). */
export function timeToMerger(f: number, mcSolar: number): number {
  return (5 / 256) * (Math.PI * f) ** (-8 / 3) * chirpTime(mcSolar) ** (-5 / 3);
}

/** df/dt at frequency f. */
export function chirpRate(f: number, mcSolar: number): number {
  return (96 / 5) * Math.PI ** (8 / 3) * chirpTime(mcSolar) ** (5 / 3) * f ** (11 / 3);
}

/** Chirp mass from a measured frequency and its rate of change: inverts chirpRate. */
export function chirpMassFromRate(f: number, fdot: number): number {
  const t = ((5 / 96) * Math.PI ** (-8 / 3) * f ** (-11 / 3) * fdot) ** (3 / 5);
  return (t * C ** 3) / (G * M_SUN);
}

/**
 * Integrate df/dt from f0 with RK4 for `duration` seconds or until f reaches fMax. Used to check
 * the closed form, and as the frequency track for sound.
 */
export function integrateChirp(f0: number, mcSolar: number, duration: number, steps = 4000, fMax = Infinity): { t: number; f: number }[] {
  const h = duration / steps;
  const out = [{ t: 0, f: f0 }];
  let f = f0;
  let t = 0;
  for (let i = 0; i < steps; i++) {
    const k1 = chirpRate(f, mcSolar);
    const k2 = chirpRate(f + (h / 2) * k1, mcSolar);
    const k3 = chirpRate(f + (h / 2) * k2, mcSolar);
    const k4 = chirpRate(f + h * k3, mcSolar);
    f += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    t += h;
    if (!Number.isFinite(f) || f > fMax) break;
    out.push({ t, f });
  }
  return out;
}

/** Wave frequency at the Schwarzschild ISCO of total mass M (solar masses): c³/(6^(3/2) π G M). */
export function iscoFrequency(totalSolar: number): number {
  return C ** 3 / (6 ** 1.5 * Math.PI * G * totalSolar * M_SUN);
}

/**
 * Strain amplitude of the leading-order wave from a face-on binary at distance D (megaparsecs):
 *   h = (4/D) (G𝓜/c²)^(5/3) (πf/c)^(2/3).
 */
export function strainAmplitude(f: number, mcSolar: number, distanceMpc: number): number {
  const D = distanceMpc * 1e6 * PARSEC;
  const gm = (G * mcSolar * M_SUN) / (C * C);
  return (4 / D) * gm ** (5 / 3) * ((Math.PI * f) / C) ** (2 / 3);
}

/**
 * The leading-order waveform h(t) for t < t_c, sampled at `rate` Hz from frequency fLow until it
 * reaches fCut: amplitude ∝ f^(2/3), phase Φ = 2π∫f dt from the closed form
 *   Φ(τ) = Φc − 2 (5G𝓜/c³)^(−5/8) τ^(5/8).
 * Times are relative to the coalescence time t_c.
 */
export function chirpWaveform(mcSolar: number, rate: number, fLow: number, fCut: number, distanceMpc = 410, phaseC = 0): { t: number[]; h: number[]; f: number[] } {
  const tau0 = timeToMerger(fLow, mcSolar);
  const tauEnd = timeToMerger(fCut, mcSolar);
  const n = Math.min(400_000, Math.max(2, Math.floor((tau0 - tauEnd) * rate)));
  const t: number[] = [];
  const h: number[] = [];
  const fs: number[] = [];
  const k = (5 * chirpTime(mcSolar)) ** -0.625;
  for (let i = 0; i < n; i++) {
    const tau = tau0 - i / rate;
    if (tau <= tauEnd) break;
    const f = frequencyAt(tau, mcSolar);
    const phase = phaseC - 2 * k * tau ** 0.625;
    t.push(-tau);
    fs.push(f);
    h.push(strainAmplitude(f, mcSolar, distanceMpc) * Math.cos(phase));
  }
  return { t, h, f: fs };
}

/**
 * Ringdown of the final hole, from the fits of E. Berti, V. Cardoso and C. M. Will,
 * Phys. Rev. D 73, 064030 (2006), for the dominant ℓ = m = 2 mode:
 *   f = (c³/(2πGM)) [1.5251 − 1.1568 (1 − χ)^0.1292],  Q = 0.7000 + 1.4187 (1 − χ)^(−0.4990),
 * with damping time τ = Q/(πf).
 */
export function ringdown(finalSolar: number, chi: number): { f: number; q: number; tau: number } {
  const f = (C ** 3 / (2 * Math.PI * G * finalSolar * M_SUN)) * (1.5251 - 1.1568 * (1 - chi) ** 0.1292);
  const q = 0.7 + 1.4187 * (1 - chi) ** -0.499;
  return { f, q, tau: q / (Math.PI * f) };
}

/**
 * Frequency track of a measured signal from its zero crossings: half a cycle between consecutive
 * crossings, so f ≈ 1/(2Δt) at the midpoint. Crossings are located by linear interpolation.
 */
export function zeroCrossingFrequencies(t: readonly number[], x: readonly number[]): { t: number; f: number }[] {
  const crossings: number[] = [];
  for (let i = 1; i < x.length; i++) {
    if ((x[i - 1] < 0 && x[i] >= 0) || (x[i - 1] >= 0 && x[i] < 0)) {
      const s = x[i - 1] / (x[i - 1] - x[i]);
      crossings.push(t[i - 1] + s * (t[i] - t[i - 1]));
    }
  }
  const out: { t: number; f: number }[] = [];
  for (let i = 1; i < crossings.length; i++) {
    const dt = crossings[i] - crossings[i - 1];
    if (dt > 0) out.push({ t: (crossings[i] + crossings[i - 1]) / 2, f: 1 / (2 * dt) });
  }
  return out;
}

/**
 * Fit the chirp to a frequency track: f^(−8/3) falls linearly in time,
 *   f^(−8/3) = (256/5) π^(8/3) (G𝓜/c³)^(5/3) (t_c − t),
 * so a least-squares line through (t, f^(−8/3)) gives the chirp mass from its slope and the
 * coalescence time from where it reaches zero.
 */
export function fitChirpMass(track: readonly { t: number; f: number }[]): { mc: number; tc: number; rms: number } | null {
  const pts = track.filter((p) => Number.isFinite(p.f) && p.f > 0);
  if (pts.length < 3) return null;
  const ys = pts.map((p) => p.f ** (-8 / 3));
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.t, 0) / n;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (pts[i].t - mx) * (ys[i] - my);
    sxx += (pts[i].t - mx) ** 2;
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  if (!(slope < 0)) return null;
  const intercept = my - slope * mx;
  const k = -slope / ((256 / 5) * Math.PI ** (8 / 3));
  const tm = k ** (3 / 5);
  let rms = 0;
  for (let i = 0; i < n; i++) rms += (ys[i] - (intercept + slope * pts[i].t)) ** 2;
  return { mc: (tm * C ** 3) / (G * M_SUN), tc: -intercept / slope, rms: Math.sqrt(rms / n) };
}

/** Horizon area of a Kerr hole, 8π(GM/c²)²(1 + √(1 − χ²)), in km², for a mass in M☉. */
export function horizonAreaKm2(massSolar: number, chi: number): number {
  const rg = massSolar * 1.4766250385; // GM☉/c² in km
  return 8 * Math.PI * rg * rg * (1 + Math.sqrt(Math.max(0, 1 - chi * chi)));
}

/**
 * Spin of the hole left by merging two non-spinning holes, estimated as in A. Buonanno,
 * L. E. Kidder and L. Lehner, Phys. Rev. D 77, 026004 (2008): the final hole keeps the orbital
 * angular momentum of a particle of the reduced mass at the innermost stable orbit of the final
 * hole itself, χ = η L̃_ISCO(χ) with η = m₁m₂/(m₁ + m₂)², solved by iteration. Gives about 0.69 for
 * equal masses, close to numerical relativity's 0.686.
 */
export function finalSpinEstimate(m1: number, m2: number): number {
  const eta = (m1 * m2) / (m1 + m2) ** 2;
  let chi = 0.5;
  for (let k = 0; k < 200; k++) {
    // Prograde ISCO of spin χ (Bardeen–Press–Teukolsky) and the specific angular momentum there.
    const z1 = 1 + Math.cbrt(1 - chi * chi) * (Math.cbrt(1 + chi) + Math.cbrt(1 - chi));
    const z2 = Math.sqrt(3 * chi * chi + z1 * z1);
    const r = 3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
    const sq = Math.sqrt(r);
    const L = (r * r - 2 * chi * sq + chi * chi) / (r ** 0.75 * Math.sqrt(r ** 1.5 - 3 * sq + 2 * chi));
    const next = Math.min(0.998, eta * L);
    if (Math.abs(next - chi) < 1e-12) return next;
    chi = next;
  }
  return chi;
}
