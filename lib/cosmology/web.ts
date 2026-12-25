import type { Universe } from '@/lib/relativity/cosmology';
import { seedBox, stepBox, type Box } from './nbody';
import { matterTransfer } from './boltzmann';
import { PLANCK, thermal } from './recombination';
import { grownToday, ripple, type Mix } from './structure';

/** A box of universe, described by plain data so that a worker can grow it. */
export interface BoxPlan {
  dim: 2 | 3;
  /** Particles and mesh cells along a side. */
  side: number;
  mesh: number;
  /** Width in Mpc/h. */
  width: number;
  u: Universe;
  mix: Mix;
  /** Strength of the first ripples, 1 for what Planck measured. */
  loud: number;
  seed: number;
  /** Universe in which the ripples have their strength today, if not `u` itself. */
  from?: Universe;
}
const START = 0.02;
export const STEPS = 72;
/** Scale factor after so many steps, evenly spaced in its logarithm. */
export const sizeAt = (step: number) => START * (1 / START) ** (step / STEPS);
const known = new Map<string, (k: number) => number>();
/**
 * Variance of the density per unit of ln k today, k in h/Mpc, if the ripples stayed gentle. With
 * little dark matter the usual formula fails, and every wave is followed through the early universe.
 */
export function ripplesOf(u: Universe, m: Mix): (k: number) => number {
  if (m.baryons < 0.35 * m.matter) {
    const grown = grownToday(u);
    return (k) => ripple(k, m, grown);
  }
  const key = `${m.matter}|${m.baryons}|${m.h}`;
  const old = known.get(key);
  if (old) return old;
  const h2 = m.h * m.h;
  const t = thermal({ ...PLANCK, h: m.h, baryons: m.baryons * h2, dark: Math.max(1e-5, (m.matter - m.baryons) * h2), tau: 0 });
  const [first, last, n] = [Math.log(0.004), Math.log(3), 44];
  const waves = matterTransfer(t, Array.from({ length: n }, (_, i) => Math.exp(first + ((last - first) * i) / (n - 1)) * m.h));
  const f = (k: number) => {
    const q = Math.min(n - 1.0001, Math.max(0, ((Math.log(k) - first) / (last - first)) * (n - 1)));
    const i = Math.floor(q);
    const d = waves[i] + (waves[i + 1] - waves[i]) * (q - i);
    return PLANCK.strength * ((k * m.h) / 0.05) ** (PLANCK.tilt - 1) * d * d;
  };
  known.set(key, f);
  return f;
}
export function plant(p: BoxPlan): Box {
  const strength = ripplesOf(p.from ?? p.u, p.mix);
  return seedBox(p.dim, p.side, p.mesh, p.u, (k) => p.loud * strength((k * 2 * Math.PI) / p.width), p.seed, START);
}
export function growBox(p: BoxPlan, steps: number): Box {
  const b = plant(p);
  for (let i = 1; i <= steps; i++) stepBox(b, sizeAt(i));
  return b;
}
