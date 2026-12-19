/**
 * SU(2) arithmetic for the Yang–Mills demos. A group element is a unit quaternion
 * [a₀, a₁, a₂, a₃] standing for U = a₀ + i a·σ, the convention of lib/qft/lattice-gauge.ts, so
 * ½ Tr U = a₀. The Lie algebra is ℝ³ with basis t_a = −iσ_a/2, for which [u, v] = u × v.
 */
import { quatMul } from '@/lib/qft/lattice-gauge';

export type Su2 = readonly [number, number, number, number];
export type Vec3 = readonly [number, number, number];

export const IDENTITY: Su2 = [1, 0, 0, 0];

export function mul(a: Su2, b: Su2): Su2 {
  const out = [0, 0, 0, 0];
  quatMul(a, 0, b, 0, out, 0);
  return out as unknown as Su2;
}

export const inverse = (a: Su2): Su2 => [a[0], -a[1], -a[2], -a[3]];

export function normalise(a: Su2): Su2 {
  const n = Math.hypot(a[0], a[1], a[2], a[3]);
  return n > 0 ? [a[0] / n, a[1] / n, a[2] / n, a[3] / n] : IDENTITY;
}

/** exp(v·t) = cos(|v|/2) − i sin(|v|/2) n·σ: the rotation by angle |v| about v, lifted to SU(2). */
export function exp(v: Vec3): Su2 {
  const r = Math.hypot(v[0], v[1], v[2]);
  // sin(r/2)/r, with its series where the quotient loses digits.
  const s = r < 1e-6 ? 0.5 - (r * r) / 48 : Math.sin(r / 2) / r;
  return [Math.cos(r / 2), -s * v[0], -s * v[1], -s * v[2]];
}

/** The v with |v| ≤ 2π and exp(v) = U. */
export function log(u: Su2): Vec3 {
  const s = Math.hypot(u[1], u[2], u[3]);
  if (s < 1e-300) return [0, 0, 0];
  const angle = 2 * Math.atan2(s, u[0]);
  const f = -angle / s;
  return [f * u[1], f * u[2], f * u[3]];
}

export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const norm = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);

/** The rotation R(U) of ℝ³ covered by U, applied to v: U(v·t)U† = (Rv)·t. */
export function rotate(u: Su2, v: Vec3): Vec3 {
  // For U = a₀ + i a·σ the rotation vector is −a, so use the standard quaternion q = (a₀, −a).
  const q: Vec3 = [-u[1], -u[2], -u[3]];
  const t = scale(cross(q, v), 2);
  return add(add(v, scale(t, u[0])), cross(q, t));
}

/** The angle in [0, 2π] by which U rotates, from ½ Tr U = cos(angle/2). */
export const angleOf = (u: Su2): number => 2 * Math.acos(Math.max(-1, Math.min(1, u[0])));
