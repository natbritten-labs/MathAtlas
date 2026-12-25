/** Points where a surface, or a surface on the way to another, is not smooth. Found by Newton's method from a grid of starts. */
import { compile, diff, type Poly } from './poly';
import { determinantOf, solveLinear, symmetricEigen } from './linear';
import type { Vec3 } from './surface';

export interface CriticalPoint {
  at: Vec3;
  value: number;
  /** How many of the three directions go down. */
  index: number;
  /** False when the point is worse than a simple cone point. */
  simple: boolean;
}

const jets = (p: Poly) => {
  const g = [0, 1, 2].map((i) => diff(p, i));
  return { f: compile(p), g: g.map(compile), h: g.map((d) => [0, 1, 2].map((j) => compile(diff(d, j)))) };
};

/** All points with ∇p = 0 inside the ball that the search reaches, sorted by the value of p there. */
export function criticalPoints(p: Poly, radius: number, cap = 60): CriticalPoint[] {
  const { f, g, h } = jets(p);
  const out: CriticalPoint[] = [];
  const N = 7;
  for (let k = 0; k < N ** 3 && out.length < cap; k++) {
    // off-centre starts, or symmetric surfaces trap them on a plane of symmetry
    let x = [k % N, Math.floor(k / N) % N, Math.floor(k / N / N)].map((v, i) => radius * ((2 * v) / (N - 1) - 1) * 0.98 + 0.011 * (i + 1)) as Vec3;
    let done = false;
    for (let it = 0; it < 60; it++) {
      const s = solveLinear(h.map((r) => r.map((e) => e(...x))), g.map((e) => -e(...x)));
      if (!s) break;
      const size = Math.hypot(...s);
      const damp = size > 0.4 * radius ? (0.4 * radius) / size : 1;
      x = x.map((v, i) => v + damp * s[i]) as Vec3;
      if (Math.hypot(...x) > 3 * radius) break;
      if (size < 1e-11 * radius) {
        done = true;
        break;
      }
    }
    if (!done || Math.hypot(...x) > radius || out.some((o) => Math.hypot(...o.at.map((v, i) => v - x[i])) < 1e-4 * radius)) continue;
    const H = h.map((r) => r.map((e) => e(...x)));
    const { values } = symmetricEigen(H);
    const big = Math.max(...values.map(Math.abs));
    if (!(big > 1e-9) || Math.abs(determinantOf(H)) < 1e-7 * big ** 3) continue;
    out.push({ at: x, value: f(...x), index: values.filter((v) => v < 0).length, simple: true });
  }
  return out.sort((a, b) => a.value - b.value);
}

/** Moments t in (0, 1) at which (1 − t)·a + t·b = 0 has a singular point inside the ball, with that point. */
export function singularMoments(a: Poly, b: Poly, radius: number): { t: number; at: Vec3 }[] {
  const [A, B] = [jets(a), jets(b)];
  const out: { t: number; at: Vec3 }[] = [];
  const N = 5;
  for (let k = 0; k < N ** 3 * 4 && out.length < 40; k++) {
    const c = [k % N, Math.floor(k / N) % N, Math.floor(k / N / N) % N].map((v, i) => radius * ((2 * v) / (N - 1) - 1) * 0.93 + 0.013 * (i + 1));
    let x = [...c, 0.14 + 0.24 * Math.floor(k / N ** 3)];
    let done = false;
    for (let it = 0; it < 30; it++) {
      const p = x.slice(0, 3);
      const t = x[3];
      const [ga, gb] = [A.g.map((e) => e(...p)), B.g.map((e) => e(...p))];
      const [fa, fb] = [A.f(...p), B.f(...p)];
      const grad = ga.map((v, i) => (1 - t) * v + t * gb[i]);
      const rows = [[...grad, fb - fa], ...[0, 1, 2].map((i) => [...[0, 1, 2].map((j) => (1 - t) * A.h[i][j](...p) + t * B.h[i][j](...p)), gb[i] - ga[i]])];
      const s = solveLinear(rows, [-((1 - t) * fa + t * fb), ...grad.map((v) => -v)]);
      if (!s) break;
      const size = Math.hypot(...s);
      const damp = size > 0.5 * radius ? (0.5 * radius) / size : 1;
      x = x.map((v, i) => v + damp * s[i]);
      if (Math.hypot(...x) > 5 * radius + 5) break;
      if (size < 1e-10) {
        done = true;
        break;
      }
    }
    if (!done || x[3] <= 1e-6 || x[3] >= 1 - 1e-6 || Math.hypot(x[0], x[1], x[2]) > radius) continue;
    if (out.some((o) => Math.abs(o.t - x[3]) < 1e-6 && Math.hypot(...o.at.map((v, i) => v - x[i])) < 1e-4)) continue;
    out.push({ t: x[3], at: [x[0], x[1], x[2]] });
  }
  return out.sort((p, r) => p.t - r.t);
}
