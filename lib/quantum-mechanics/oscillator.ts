/**
 * The harmonic oscillator V = ½mω²x², in its natural units: lengths q = x/ℓ with ℓ² = ħ/mω, time in
 * radians of the swing, energies in ħω.
 */
import { H2M } from './units';

/** The natural length √(ħ/mω) in nm, for a quantum ħω in eV. */
export const naturalLength = (quantum: number, mass = 1) => Math.sqrt((2 * H2M) / (mass * quantum));

/** Level n (0, 1, 2, …) at q, normalised so that ∫ψ² dq = 1. */
export function oscillatorState(n: number, q: number): number {
  let prev = 0;
  let cur = Math.PI ** -0.25 * Math.exp((-q * q) / 2);
  for (let k = 1; k <= n; k++) [prev, cur] = [cur, Math.sqrt(2 / k) * q * cur - Math.sqrt((k - 1) / k) * prev];
  return cur;
}

/** Chance density for a ball of the same energy swinging in the same bowl. Its turning points are ±√(2n + 1). */
export function swingingBall(n: number, q: number): number {
  const a2 = 2 * n + 1;
  return q * q < a2 ? 1 / (Math.PI * Math.sqrt(a2 - q * q)) : 0;
}

/** Chance of finding the particle in level n beyond the point where a ball would turn back. */
export function beyondTurning(n: number): number {
  const a = Math.sqrt(2 * n + 1);
  const steps = 4000;
  const h = 7 / steps;
  let s = 0;
  for (let i = 0; i <= steps; i++) s += (i === 0 || i === steps ? 1 : i % 2 ? 4 : 2) * oscillatorState(n, a + i * h) ** 2;
  return (2 * s * h) / 3;
}

/**
 * The exact wave at time t of a packet that starts at rest at q₀, `width` times as wide as the
 * lowest level: a Gaussian for ever, its centre following Newton and its width breathing.
 */
export function swingingPacket(q: number, t: number, q0: number, width = 1): [number, number] {
  const g0 = 1 / (width * width);
  const c = Math.cos(t);
  const s = Math.sin(t);
  // Complex width γ(t) = (γ₀ cos t + i sin t)/(cos t + iγ₀ sin t).
  const d = c * c + g0 * g0 * s * s;
  const gr = g0 / d;
  const gi = (c * s * (1 - g0 * g0)) / d;
  const qc = q0 * c;
  const pc = -q0 * s;
  const u = q - qc;
  const a = (gr / Math.PI) ** 0.25 * Math.exp((-gr * u * u) / 2);
  // The argument of cos t + iγ₀ sin t, followed continuously through every turn.
  const turns = Math.round(t / (2 * Math.PI));
  const angle = Math.atan2(g0 * s, c) + 2 * Math.PI * turns;
  const phase = (-gi * u * u) / 2 + pc * u + (pc * qc) / 2 - angle / 2;
  return [a * Math.cos(phase), a * Math.sin(phase)];
}

/** Share of each level 0 … count−1 in that packet; it never changes while the packet swings. */
export function packetShares(q0: number, width: number, count: number): number[] {
  const reach = Math.max(8, Math.abs(q0) + 6 * width);
  const steps = 2400;
  const h = (2 * reach) / steps;
  const amp = new Float64Array(count);
  for (let i = 0; i <= steps; i++) {
    const q = -reach + i * h;
    const f = swingingPacket(q, 0, q0, width)[0] * h;
    let prev = 0;
    let cur = Math.PI ** -0.25 * Math.exp((-q * q) / 2);
    amp[0] += cur * f;
    for (let k = 1; k < count; k++) {
      [prev, cur] = [cur, Math.sqrt(2 / k) * q * cur - Math.sqrt((k - 1) / k) * prev];
      amp[k] += cur * f;
    }
  }
  return Array.from(amp, (a) => a * a);
}
