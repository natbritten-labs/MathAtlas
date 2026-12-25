/** Electric and magnetic fields seen from a moving frame, and a wire that is neutral in one frame and charged in another. */
import { C, E_CHARGE, EPS0, MU0 } from './constants';
import { type V3, add, cross, dot, norm, scale, sub } from './vec';

/** Fields in a frame moving at βc. E and cB in the same units. */
export function boostFields(E: V3, cB: V3, beta: V3): { E: V3; cB: V3 } {
  const b2 = dot(beta, beta);
  if (b2 < 1e-18) return { E: [...E], cB: [...cB] };
  const g = 1 / Math.sqrt(1 - b2);
  const f = (g * g) / (g + 1);
  const e = sub(scale(add(E, cross(beta, cB)), g), scale(beta, f * dot(beta, E)));
  const b = sub(scale(sub(cB, cross(beta, E)), g), scale(beta, f * dot(beta, cB)));
  return { E: e, cB: b };
}
/** The two quantities every observer agrees on: E·cB, and E² − (cB)². */
export const invariants = (E: V3, cB: V3): [number, number] => [dot(E, cB), dot(E, E) - dot(cB, cB)];
/** For E and cB at right angles: the velocity of a frame in which only the larger is left, or null when they are equal or not at right angles. */
export function simplestFrame(E: V3, cB: V3): V3 | null {
  const [d, i] = invariants(E, cB);
  const size = Math.max(dot(E, E), dot(cB, cB));
  if (size === 0 || Math.abs(d) > 1e-6 * size || Math.abs(i) < 1e-6 * size) return null;
  return scale(cross(E, cB), 1 / size);
}
/** Combine velocities (in units of c) along one line. */
export const combine = (a: number, b: number) => (a + b) / (1 + a * b);

/**
 * A wire of fixed positive charge and drifting negative charge, neutral in the laboratory, and a
 * charge q beside it, all moving along x. Speeds in units of c.
 */
export interface WireView {
  /** Charge per metre of each kind, C/m, and the current, A, in this frame. */
  plus: number;
  minus: number;
  net: number;
  amps: number;
  /** Forces on the charge away from the wire, N. */
  electric: number;
  magnetic: number;
  total: number;
  gammaCharge: number;
}
/** `line` is the size of either charge per metre in the laboratory; `drift` the velocity of the negatives, `u` of the test charge, `frame` of the observer. */
export function viewWire(line: number, drift: number, u: number, frame: number, q: number, r: number): WireView {
  const gamma = (b: number) => 1 / Math.sqrt(1 - b * b);
  const minusHere = combine(drift, -frame);
  const plus = line * gamma(-frame);
  const minus = (-line / gamma(drift)) * gamma(minusHere);
  const amps = C * (plus * -frame + minus * minusHere);
  const net = plus + minus;
  const uh = combine(u, -frame);
  const electric = (q * net) / (2 * Math.PI * EPS0 * r);
  // Force of the field μ₀I/2πr on q moving at u along the wire: parallel currents attract.
  const magnetic = (-q * uh * C * MU0 * amps) / (2 * Math.PI * r);
  return { plus, minus, net, amps, electric, magnetic, total: electric + magnetic, gammaCharge: gamma(uh) };
}

/** Drift speed of the conduction electrons in copper, m/s, for a current in a wire of the given area (m²). */
export const copperDrift = (amps: number, area: number) => amps / (8.5e28 * E_CHARGE * area);

/** Field of a magnetic dipole of moment m along z, T. */
export function dipoleB(m: number, x: V3): V3 {
  const r = Math.max(1e-6, norm(x));
  const k = (MU0 * m) / (4 * Math.PI * r ** 5);
  return [3 * x[0] * x[2] * k, 3 * x[1] * x[2] * k, (3 * x[2] * x[2] - r * r) * k];
}

/** An event: time (in units of length, c = 1) and place. */
export type Event4 = [number, number, number, number];
/** The same event for an observer moving at β. */
export function boostEvent(e: Event4, beta: V3): Event4 {
  const b2 = dot(beta, beta);
  if (b2 < 1e-18) return [...e];
  const g = 1 / Math.sqrt(1 - b2);
  const x: V3 = [e[1], e[2], e[3]];
  const bx = dot(beta, x);
  const p = add(x, scale(beta, ((g - 1) * bx) / b2 - g * e[0]));
  return [g * (e[0] - bx), ...p];
}
/**
 * The track of a charge in even fields E and cB, starting at the origin with velocity v0, sampled at
 * equal steps of its own time. Units with q/mc = 1.
 */
export function trackIn(E: V3, cB: V3, v0: V3, steps: number, h: number): Event4[] {
  const g0 = 1 / Math.sqrt(1 - dot(v0, v0));
  let e: Event4 = [0, 0, 0, 0];
  let u = scale(v0, g0);
  const out: Event4[] = [e];
  const push = (w: V3): V3 => add(scale(E, Math.sqrt(1 + dot(w, w))), cross(w, cB));
  for (let i = 0; i < steps; i++) {
    const k1 = push(u);
    const u2 = add(u, scale(k1, h / 2));
    const k2 = push(u2);
    const u3 = add(u, scale(k2, h / 2));
    const k3 = push(u3);
    const u4 = add(u, scale(k3, h));
    const k4 = push(u4);
    const w = (a: V3) => [Math.sqrt(1 + dot(a, a)), ...a] as Event4;
    const [q1, q2, q3, q4] = [w(u), w(u2), w(u3), w(u4)];
    e = e.map((v, k) => v + (h * (q1[k] + 2 * q2[k] + 2 * q3[k] + q4[k])) / 6) as Event4;
    u = add(u, scale(add(add(k1, scale(k2, 2)), add(scale(k3, 2), k4)), h / 6));
    out.push(e);
  }
  return out;
}

/**
 * Voltage in one turn of a coil of radius a, on the axis of a small magnet of moment m, both sliding
 * along that axis; z is the coil's place measured from the magnet. Slow speeds, m/s. The electric
 * part is there because the magnet's field changes at the coil; the magnetic part because the coil's
 * charges are carried through the field.
 */
export function coilVolts(m: number, a: number, z: number, magnet: number, coil: number): { electric: number; magnetic: number } {
  const flux = (d: number) => (MU0 * m * a * a) / (2 * (a * a + d * d) ** 1.5);
  const e = 1e-4 * a;
  // The magnet's motion alone changes z at the rate −magnet.
  const electric = (-(flux(z + e) - flux(z - e)) / (2 * e)) * -magnet;
  // v × B round the ring, with v along the axis: v times the outward part of B.
  const magnetic = 2 * Math.PI * a * coil * dipoleB(m, [a, 0, z])[0];
  return { electric, magnetic };
}
