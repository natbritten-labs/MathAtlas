/**
 * Sound: the speed of sound in air, loudness in decibels, beats, the Doppler effect for a moving
 * source and a moving listener, the wavefronts a moving source leaves behind, and the Mach cone.
 */

/** Speed of sound in dry air at temperature θ °C: 331.3 √(1 + θ/273.15) m/s (ideal gas, γ = 1.4). */
export function speedOfSoundAir(celsius: number): number {
  return 331.3 * Math.sqrt(Math.max(0, 1 + celsius / 273.15));
}

/** Speed of sound in an ideal gas: √(γRT/M), T in kelvin, M in kg/mol. */
export function speedOfSoundIdealGas(gamma: number, kelvin: number, molarMass: number): number {
  return Math.sqrt((gamma * 8.314462618 * kelvin) / molarMass);
}

/** Sound pressure level in decibels for an RMS pressure in pascals (reference 20 µPa). */
export function decibels(pressurePa: number): number {
  return 20 * Math.log10(pressurePa / 20e-6);
}

/** RMS pressure in pascals of a sound at this level in decibels. */
export function pressureFromDecibels(db: number): number {
  return 20e-6 * 10 ** (db / 20);
}

/** Two tones f₁ and f₂ sound like their average, swelling and fading |f₁ − f₂| times a second. */
export function beatFrequency(f1: number, f2: number): number {
  return Math.abs(f1 - f2);
}

/** The sum sin(2πf₁t) + sin(2πf₂t), and its envelope 2|cos(π(f₁ − f₂)t)|. */
export function beatSignal(f1: number, f2: number, t: number): { value: number; envelope: number } {
  return {
    value: Math.sin(2 * Math.PI * f1 * t) + Math.sin(2 * Math.PI * f2 * t),
    envelope: 2 * Math.abs(Math.cos(Math.PI * (f1 - f2) * t)),
  };
}

/**
 * Frequency heard by a listener when source and listener move along the line joining them.
 * Speeds are positive when moving towards the other: f' = f (c + v_listener) / (c − v_source).
 * Infinite (a shock) when the source meets its own sound at v_source = c, and not physical beyond
 * it for a source approaching: the sound then arrives after the source, in reverse order.
 */
export function dopplerShift(f: number, c: number, vSource: number, vListener = 0): number {
  return (f * (c + vListener)) / (c - vSource);
}

/**
 * Frequency heard at angle θ from the source's direction of motion (for a distant listener at
 * rest): f / (1 − M cos θ), with M the source's Mach number.
 */
export function dopplerAtAngle(f: number, mach: number, theta: number): number {
  return f / (1 - mach * Math.cos(theta));
}

/** Half-angle of the Mach cone, sin α = 1/M, for M > 1; undefined (NaN) below the speed of sound. */
export function machAngle(mach: number): number {
  return mach > 1 ? Math.asin(1 / mach) : NaN;
}

/**
 * Wavefronts left by a source moving along x at speed v from x = 0 at t = 0, emitting crests at
 * frequency f: the crest emitted at time tₖ = k/f is, at time t, a circle centred where the source
 * was, of radius c(t − tₖ).
 */
export function wavefronts(v: number, c: number, f: number, t: number, maxCrests = 200): { x: number; r: number }[] {
  const out: { x: number; r: number }[] = [];
  if (!(f > 0)) return out;
  const first = Math.max(0, Math.ceil((t - maxCrests / f) * f));
  for (let k = first; k / f <= t; k++) {
    const tk = k / f;
    out.push({ x: v * tk, r: c * (t - tk) });
  }
  return out;
}

/**
 * Crest spacing measured along the line of motion, ahead of and behind the source, from the
 * wavefront circles: the gap between consecutive fronts' leading (or trailing) edges.
 */
export function measuredWavelengths(v: number, c: number, f: number): { ahead: number; behind: number } {
  const t = 10 / f;
  const fronts = wavefronts(v, c, f, t);
  const a = fronts[fronts.length - 3];
  const b = fronts[fronts.length - 2];
  return { ahead: Math.abs(a.x + a.r - (b.x + b.r)), behind: Math.abs(a.x - a.r - (b.x - b.r)) };
}

/** Musical name of a frequency in twelve-tone equal temperament (A4 = 440 Hz), with cents off. */
export function noteName(f: number): { name: string; cents: number } {
  if (!(f > 0) || !Number.isFinite(f)) return { name: '—', cents: 0 };
  const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const semis = 12 * Math.log2(f / 440) + 57;
  const nearest = Math.round(semis);
  const octave = Math.floor(nearest / 12);
  const name = `${names[((nearest % 12) + 12) % 12]}${octave}`;
  return { name, cents: Math.round((semis - nearest) * 100) };
}

/**
 * Emission times τ of the sound that reaches a listener at (along, side) at time t, from a source
 * moving along x with position vτ: the solutions of t = τ + r(τ)/c with τ ≤ t. One below the speed
 * of sound; none or two above it (before and after the boom).
 */
export function emissionTimes(t: number, v: number, along: number, side: number, c: number): number[] {
  // (c(t − τ))² = (along − vτ)² + side², a quadratic in τ with the causal condition τ ≤ t.
  const A = c * c - v * v;
  const B = -2 * (c * c * t - v * along);
  const K = c * c * t * t - along * along - side * side;
  if (Math.abs(A) < 1e-9) {
    const tau = -K / B;
    return tau <= t && Number.isFinite(tau) ? [tau] : [];
  }
  const disc2 = B * B - 4 * A * K;
  if (disc2 < 0) return [];
  const s = Math.sqrt(disc2);
  return [(-B - s) / (2 * A), (-B + s) / (2 * A)].filter((tau) => tau <= t + 1e-12);
}

/** Frequency heard divided by frequency sent, for sound that left at τ. */
export function heardRatio(tau: number, v: number, along: number, side: number, c: number): number {
  const dx = along - v * tau;
  const r = Math.hypot(dx, side);
  return 1 / Math.abs(1 - (v / c) * (dx / Math.max(r, 1e-9)));
}
