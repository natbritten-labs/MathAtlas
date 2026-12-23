/**
 * Negative feedback round a gain k and a plant N(s)/D(s): the Nyquist test, the poles of the closed
 * loop, and a simulation of the loop in time, each computed on its own.
 */
import { abs, add, cx, div, scale, type Complex } from './arithmetic';
import { evalPoly, polyRoots } from './polynomial';

export interface Plant {
  id: string;
  name: string;
  /** Real coefficients, constant term first. deg num < deg den, no poles on the imaginary axis. */
  num: readonly number[];
  den: readonly number[];
}

export const PLANTS: readonly Plant[] = [
  { id: 'three-lags', name: '1/(s + 1)³', num: [1], den: [1, 3, 3, 1] },
  { id: 'two-lags', name: '1/(s + 1)²', num: [1], den: [1, 2, 1] },
  { id: 'unstable', name: '(s + 2)/((s − 1)(s + 5))', num: [2, 1], den: [-5, 4, 1] },
  { id: 'conditional', name: '(s + 2)²/(s + 0.1)³', num: [4, 4, 1], den: [0.001, 0.03, 0.3, 1] },
];

const real = (p: readonly number[]) => p.map((v) => cx(v));

export const loopValue = (plant: Plant, k: number, s: Complex): Complex => scale(div(evalPoly(real(plant.num), s), evalPoly(real(plant.den), s)), k);

/** Poles of the open loop, and of the closed loop kN/(D + kN). */
export const openPoles = (p: Plant) => polyRoots(real(p.den));
export const closedPoles = (p: Plant, k: number) => polyRoots(p.den.map((d, i) => cx(d + k * (p.num[i] ?? 0))));

/** The Nyquist curve kN/D(iω) for ω from −∞ to ∞ (as ω = tan θ), closed at 0, where the plant dies away. */
export function nyquistCurve(plant: Plant, k: number, n = 1200): { omega: number; value: Complex }[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const omega = Math.tan((Math.PI * (i / n - 0.5)) * 0.99999);
    return { omega, value: loopValue(plant, k, cx(0, omega)) };
  });
}

/** Clockwise turns of the curve round −1, which is Z − P: closed-loop minus open-loop poles in the right half-plane. */
export function clockwiseTurns(curve: readonly { value: Complex }[]): number {
  let total = 0;
  for (let i = 1; i < curve.length; i++) {
    const a = add(curve[i - 1].value, cx(1));
    const b = add(curve[i].value, cx(1));
    total += Math.atan2(a.re * b.im - a.im * b.re, a.re * b.re + a.im * b.im);
  }
  return Math.round(-total / (2 * Math.PI)) + 0;
}

/** How close the curve comes to −1: the robustness margin of the loop. */
export const marginOf = (curve: readonly { value: Complex }[]) => Math.min(...curve.map((p) => abs(add(p.value, cx(1)))));

/** The closed loop's output after the target steps from 0 to 1, by the classical Runge–Kutta method in state space. */
export function stepResponse(plant: Plant, k: number, duration: number, samples = 400): { t: number; y: number }[] {
  const n = plant.den.length - 1;
  const lead = plant.den[n];
  const a = plant.den.slice(0, n).map((v) => v / lead);
  const b = Array.from({ length: n }, (_, i) => (plant.num[i] ?? 0) / lead);
  // controllable canonical form: x_n^{(1)} = u − a·x, y = b·x, u = k(1 − y)
  const output = (x: Float64Array) => x.reduce((s, v, i) => s + b[i] * v, 0);
  const slope = (x: Float64Array) => {
    const d = new Float64Array(n);
    for (let i = 0; i < n - 1; i++) d[i] = x[i + 1];
    d[n - 1] = k * (1 - output(x)) - x.reduce((s, v, i) => s + a[i] * v, 0);
    return d;
  };
  const fastest = Math.max(1, ...closedPoles(plant, k).map(abs));
  const inner = Math.max(1, Math.ceil((duration / samples) * fastest * 4));
  const h = duration / samples / inner;
  let x: Float64Array = new Float64Array(n);
  const out = [{ t: 0, y: 0 }];
  const plus = (p: Float64Array, q: Float64Array, s: number) => p.map((v, i) => v + s * q[i]);
  for (let i = 1; i <= samples; i++) {
    for (let j = 0; j < inner; j++) {
      const k1 = slope(x);
      const k2 = slope(plus(x, k1, h / 2));
      const k3 = slope(plus(x, k2, h / 2));
      const k4 = slope(plus(x, k3, h));
      x = x.map((v, m) => v + (h / 6) * (k1[m] + 2 * k2[m] + 2 * k3[m] + k4[m]));
    }
    const y = output(x);
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) break;
    out.push({ t: (i * duration) / samples, y });
  }
  return out;
}
