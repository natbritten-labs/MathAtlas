/**
 * Yang–Mills theory in two dimensions, where everything can be summed. Gluing plaquettes multiplies
 * character coefficients, so the partition function and every Wilson loop are short formulas.
 * (Migdal, 1975; for the lattice actions compared here the continuum limits agree.)
 */
import { besselI } from '@/lib/qft/lattice-gauge';
import { integrate } from '@/lib/qft/numerics';

export type LatticeAction = 'wilson' | 'manton' | 'heat';

export const ACTIONS: { id: LatticeAction; name: string }[] = [
  { id: 'wilson', name: 'Wilson' },
  { id: 'manton', name: 'Manton' },
  { id: 'heat', name: 'Heat kernel' },
];

/**
 * Weight of a plaquette whose holonomy has eigenvalues e^{±iθ}, relative to θ = 0. With β = 4/(g²a²)
 * all three look like e^{−βθ²/2} near the identity.
 */
export function plaquetteWeight(action: LatticeAction, beta: number, theta: number): number {
  if (action === 'wilson') return Math.exp(beta * (Math.cos(theta) - 1));
  if (action === 'manton') return Math.exp((-beta * theta * theta) / 2);
  // Σ n e^{−(n²−1)/2β} χ_n(θ), the diffusion kernel on the 3-sphere.
  const terms = Math.max(4, Math.ceil(Math.sqrt(2 * beta * 34)));
  let top = 0;
  let sum = 0;
  for (let n = 1; n <= terms; n++) {
    const w = n * Math.exp(-(n * n - 1) / (2 * beta));
    sum += w * character(n, theta);
    top += w * n;
  }
  return sum / top;
}

/** χ_n(θ) = sin nθ / sin θ, the trace in the n-dimensional representation. */
export function character(n: number, theta: number): number {
  const s = Math.sin(theta);
  if (Math.abs(s) < 1e-7) return Math.cos(theta) > 0 ? n : n % 2 ? n : -n;
  return Math.sin(n * theta) / s;
}

/** The character coefficient of dimension n divided by that of the trivial representation. */
export function loopFactor(action: LatticeAction, beta: number, n: number): number {
  if (n === 1) return 1;
  if (beta <= 0) return 0;
  // The Bessel functions overflow near β = 700; by then the three actions agree to 10⁻⁶.
  if (action === 'heat' || (action === 'wilson' && beta > 600)) return Math.exp(-(n * n - 1) / (2 * beta));
  if (action === 'wilson') return besselI(n, beta) / besselI(1, beta);
  const part = (m: number) => integrate((t) => Math.sin(t) * Math.sin(m * t) * Math.exp((-beta * t * t) / 2), 0, Math.min(Math.PI, 9 / Math.sqrt(beta)), 1200) / m;
  return part(n) / part(1);
}

/** ⟨½ Tr W⟩ for a loop round `area` plaquettes on the infinite plane. */
export const planeLoop = (action: LatticeAction, beta: number, area: number, n = 2): number => loopFactor(action, beta, n) ** area;

/** The same on a torus of `total` plaquettes, where the flux lines can also close round the outside. */
export function torusLoop(beta: number, area: number, total: number, terms = 40): number {
  if (beta <= 0) return area === 0 ? 1 : 0;
  const u = Array.from({ length: terms + 2 }, (_, n) => (n === 0 ? 0 : loopFactor('wilson', beta, n)));
  let top = 0;
  let z = 0;
  for (let n = 1; n <= terms; n++) {
    z += u[n] ** total;
    for (const m of [n - 1, n + 1]) if (m >= 1) top += (0.5 * m * u[m] ** area * u[n] ** (total - area)) / n;
  }
  return top / z;
}

/** The continuum answer, exp(−g²j(j + 1)·area/2), with n = 2j + 1. For a quark loop: exp(−3g²·area/8). */
export const continuumLoop = (g2: number, area: number, n = 2): number => Math.exp((-g2 * (n * n - 1) * area) / 8);

/** The loop round a physical area on a lattice of spacing a: β = 4/(g²a²), area/a² plaquettes. */
export function latticeLoopAtSpacing(action: LatticeAction, g2: number, area: number, plaquettes: number, n = 2): number {
  const beta = (4 * plaquettes) / (g2 * area);
  return loopFactor(action, beta, n) ** plaquettes;
}
