/**
 * The function that carries the ink in the Complex Analysis room.
 *
 * It is always f(z) = e^gain · ∏ (z − a) / ∏ (z − b) · e^(pull/(z − eye)), with each factor divided by
 * √(1 + |a|²). That makes a factor whose point is very far away a constant, so zeros and poles can come in from
 * infinity or leave for it, and f has a complex derivative everywhere but at its poles and the eye, all the way.
 */
import { abs, add, arg, cx, div, exp, inv, scale, sub, ZERO, type Complex } from './arithmetic';
import { fromSphere, toSphere } from './mobius';

export interface Ink {
  zeros: Complex[];
  poles: Complex[];
  /** ln of a constant factor: how far it stretches, and how far it turns */
  gain: Complex;
  /** Strength of the essential singularity, 0 for none, and where it is */
  pull: number;
  eye: Complex;
}

/** Zeros and poles kept at hand. Those not in use wait far away. */
export const SLOTS = 8;
const FAR = 1e4;
/** Far away along the negative real axis, where a factor (z − a)/√(1 + |a|²) is as good as 1 */
export const AWAY: Complex = cx(-FAR);
export const isAway = (a: Complex): boolean => abs(a) > 60;

const size = (a: Complex) => Math.sqrt(1 + a.re * a.re + a.im * a.im);

/** ln f(z). Its imaginary part is one of the many angles of f(z). */
export function logAt(ink: Ink, z: Complex): Complex {
  let sum = ink.gain;
  const factor = (a: Complex, sign: number) => {
    const d = sub(z, a);
    sum = add(sum, cx(sign * Math.log(abs(d) / size(a)), sign * arg(d)));
  };
  ink.zeros.forEach((a) => factor(a, 1));
  ink.poles.forEach((b) => factor(b, -1));
  return ink.pull ? add(sum, div(cx(ink.pull), sub(z, ink.eye))) : sum;
}

export const valueAt = (ink: Ink, z: Complex): Complex => exp(logAt(ink, z));

/** f′/f, which says how much ln f turns and stretches a small shape at z */
export function slopeAt(ink: Ink, z: Complex): Complex {
  let sum = ZERO;
  for (const a of ink.zeros) sum = add(sum, inv(sub(z, a)));
  for (const b of ink.poles) sum = sub(sum, inv(sub(z, b)));
  if (!ink.pull) return sum;
  const d = inv(sub(z, ink.eye));
  return sub(sum, scale(cx(d.re * d.re - d.im * d.im, 2 * d.re * d.im), ink.pull));
}

/** Zeros and poles inside a circle. The argument principle: f goes round 0 `zeros − poles` times on the way round it. */
export function countInside({ zeros, poles }: Ink, centre: Complex, radius: number): { zeros: number; poles: number } {
  const inside = (all: Complex[]) => all.filter((a) => abs(sub(a, centre)) < radius).length;
  return { zeros: inside(zeros), poles: inside(poles) };
}

/**
 * The real gain that makes the average of ln|f| on the circle of size 1 equal to 0, by Jensen's formula.
 * It keeps the pale line, where |f| = 1, on the tray whatever the zeros and poles do. For z and z² it is 0.
 */
export function evenGain({ zeros, poles }: Pick<Ink, 'zeros' | 'poles'>): number {
  const mean = (a: Complex) => Math.log(Math.max(1, abs(a)) / size(a));
  return poles.reduce((s, b) => s + mean(b), 0) - zeros.reduce((s, a) => s + mean(a), 0);
}

/** Part of the way from a to b by the shortest road on the Riemann sphere, on which infinity is only another point */
export function glide(a: Complex, b: Complex, t: number): Complex {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const [p, q] = [toSphere(a), toSphere(b)];
  const angle = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
  if (angle < 1e-6 || Math.PI - angle < 1e-6) return cx(a.re + (b.re - a.re) * t, a.im + (b.im - a.im) * t);
  const [s, r] = [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
  const z = fromSphere([s * p[0] + r * q[0], s * p[1] + r * q[1], s * p[2] + r * q[2]]);
  return z === 'infinity' || abs(z) > FAR ? b : z;
}
