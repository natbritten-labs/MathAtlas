import { gaussians } from './nbody';

/** Small systems held together by gravity while the rest of the universe expands. */
/** Newton's constant in Mpc (km/s)² per solar mass. */
const G = 4.30091e-9;
/** km/s times this many billions of years is a megaparsec. */
const GYR = 977.792;

/**
 * Distance between two galaxies that pull on each other in a universe with dark energy:
 * r″ = −GM/r² + H0² Ω_Λ r. Distances in Mpc, speeds in km/s, time in billions of years.
 */
export function pairPath(mass: number, r0: number, v0: number, dark: number, h0: number, until: number): { t: number; r: number }[] {
  const push = dark * h0 * h0;
  const f = (r: number) => (-G * mass) / (r * r + 1e-4) + push * r;
  const out = [{ t: 0, r: r0 }];
  let r = r0;
  let v = v0;
  let t = 0;
  while (t < until && out.length < 6000) {
    const rate = Math.max(Math.abs(v) / Math.max(r, 0.02), Math.sqrt(Math.abs(f(r)) / Math.max(r, 0.02)), h0 / 20);
    const h = Math.min(0.02 / rate, (until - t) / GYR + 1e-9);
    v += (h / 2) * f(r);
    r += h * v;
    if (r < 0) {
      // They pass through each other; keep the distance positive.
      r = -r;
      v = -v;
    }
    v += (h / 2) * f(r);
    t += h * GYR;
    out.push({ t, r });
    if (r > 400) break;
  }
  return out;
}
/** Where the pull of a mass and the push of dark energy cancel, Mpc. */
export const balanceRadius = (mass: number, dark: number, h0: number) => (dark > 0 ? Math.cbrt((G * mass) / (dark * h0 * h0)) : Infinity);

/** Galaxies in a cluster, moving through a smooth cloud of dark matter and pulled by it. */
export interface Cluster {
  x: Float64Array;
  v: Float64Array;
  /** Megaparsecs over which the mass is spread, and the time gone by (billions of years). */
  core: number;
  t: number;
}
/** n galaxies in balance in a cloud of `mass` suns: positions follow the cloud, speeds follow Jeans's equation. */
export function makeCluster(n: number, mass: number, core: number, seed: number): Cluster {
  const g = gaussians(seed);
  const x = new Float64Array(3 * n);
  const v = new Float64Array(3 * n);
  for (let i = 0; i < n; i++) {
    // Plummer's sphere: radius from the share of mass inside.
    const share = 0.03 + (0.9 * (i + 0.5)) / n;
    const r = core / Math.sqrt(share ** (-2 / 3) - 1);
    const d = [g(), g(), g()];
    const l = Math.hypot(...d);
    const s = Math.sqrt((G * mass) / 6 / Math.sqrt(r * r + core * core));
    for (let k = 0; k < 3; k++) {
      x[3 * i + k] = (r * d[k]) / l;
      v[3 * i + k] = s * g();
    }
  }
  return { x, v, core, t: 0 };
}
/** Move on by dt billion years in a cloud of the given mass. */
export function stepCluster(c: Cluster, mass: number, dt: number) {
  const { x, v, core } = c;
  const n = x.length / 3;
  const steps = Math.max(1, Math.ceil(dt / 0.01));
  const h = dt / steps / GYR;
  for (let s = 0; s < steps; s++)
    for (let i = 0; i < n; i++) {
      const kick = (w: number) => {
        const r2 = x[3 * i] ** 2 + x[3 * i + 1] ** 2 + x[3 * i + 2] ** 2 + core * core;
        const a = (-G * mass) / (r2 * Math.sqrt(r2));
        for (let k = 0; k < 3; k++) v[3 * i + k] += w * a * x[3 * i + k];
      };
      kick(h / 2);
      for (let k = 0; k < 3; k++) x[3 * i + k] += h * v[3 * i + k];
      kick(h / 2);
    }
  c.t += dt;
}
/** What an observer looking along z can measure: the scatter of speeds and the typical size on the sky. */
export function observe(c: Cluster): { sigma: number; radius: number; inside: number } {
  const n = c.x.length / 3;
  let m = 0;
  for (let i = 0; i < n; i++) m += c.v[3 * i + 2] / n;
  let s = 0;
  const flat: number[] = [];
  for (let i = 0; i < n; i++) {
    s += (c.v[3 * i + 2] - m) ** 2 / (n - 1);
    flat.push(Math.hypot(c.x[3 * i], c.x[3 * i + 1]));
  }
  flat.sort((a, b) => a - b);
  return { sigma: Math.sqrt(s), radius: flat[Math.floor(n / 2)], inside: flat.filter((r) => r < 6 * c.core).length / n };
}
/** Mass inferred from scatter and size, for this shape of cloud (Plummer's sphere): M = 32 σ² b/(πG). */
export const virialMass = (sigma: number, radius: number) => ((32 / Math.PI) * sigma * sigma * radius) / G;

/** Two clusters passing through each other: galaxies and dark matter miss, gas collides. */
export interface Collision {
  /** Position and speed along the line of flight (Mpc, km/s) of the two clouds' dark matter and of their gas. */
  dark: [number, number];
  darkV: [number, number];
  gas: [number, number];
  gasV: [number, number];
  t: number;
}
export const startCollision = (speed: number): Collision => ({ dark: [-1.6, 1.6], darkV: [speed / 2, -speed / 2], gas: [-1.6, 1.6], gasV: [speed / 2, -speed / 2], t: 0 });
/** `masses` in suns; `sticky` is how strongly dark matter collides with itself, as a share of what gas does. */
export function stepCollision(c: Collision, masses: readonly [number, number], sticky: number, dt: number) {
  const soft = 0.35;
  const drag = 9; // per Mpc of overlap: how fast colliding gas shares its momentum
  const steps = Math.max(1, Math.ceil(dt / 0.002));
  const h = dt / steps / GYR;
  for (let s = 0; s < steps; s++) {
    const pull = (d: number, m: number) => (G * m * d) / (d * d + soft * soft) ** 1.5;
    const over = (d: number) => Math.exp(-(d * d) / (2 * 0.3 * 0.3));
    for (const [pos, vel, own, k] of [
      [c.dark, c.darkV, 0, sticky],
      [c.gas, c.gasV, 1, 1],
    ] as const) {
      const a: [number, number] = [0, 0];
      for (const i of [0, 1] as const) {
        const j = (1 - i) as 0 | 1;
        a[i] += pull(c.dark[j] - pos[i], masses[j] * 0.88);
        // Gas also falls back into its own dark matter.
        if (own) a[i] += pull(c.dark[i] - pos[i], masses[i] * 0.88);
      }
      const rel = vel[0] - vel[1];
      const f = k * drag * Math.abs(rel) * over(pos[0] - pos[1]);
      const [m0, m1] = masses;
      const share = (rel * Math.min(1, f * h)) / (m0 + m1);
      vel[0] += a[0] * h - share * m1;
      vel[1] += a[1] * h + share * m0;
    }
    for (const i of [0, 1] as const) {
      c.dark[i] += h * c.darkV[i];
      c.gas[i] += h * c.gasV[i];
    }
  }
  c.t += dt;
}
