import { evolve } from './boltzmann';
import { indexAt, thermal, type Recipe } from './recombination';

/**
 * One extra-dense spot in the young universe and what becomes of it: the sound wave in light and gas,
 * and the dark matter left behind. Each wavelength is followed by the Boltzmann solver, and the
 * waves are added up into a round pulse.
 */
export interface Ripple {
  /** Distances from the centre, Mpc in today's lengths. */
  r: number[];
  frames: {
    z: number;
    age: number;
    /** Extra mass in a thin shell, r² × density contrast, each scaled so that the tallest of the frame's three is 1. */
    dark: number[];
    gas: number[];
    light: number[];
    matter: number[];
  }[];
  /** How far sound had gone when the gas was set free of the light. */
  ruler: number;
  dragZ: number;
}
export function ripple(recipe: Recipe, width = 4, frames = 60): Ripple {
  const t = thermal({ ...recipe, tau: 0 });
  const r = Array.from({ length: 111 }, (_, i) => 2 * i);
  // From a redshift of 60,000 to 20, evenly in conformal time until the drag epoch, then evenly in ln a.
  const eta0 = 12;
  const early = Math.round(frames * 0.72);
  const times: number[] = [];
  for (let i = 0; i < early; i++) times.push(eta0 + ((t.drag.eta * 1.05 - eta0) * i) / (early - 1));
  const endA = 1 / 21;
  const find = (a: number) => t.eta[Math.min(t.n - 1, Math.round((Math.log(a) - t.x0) / t.dx))];
  const a1 = 1 / (1 + zAt(t, times[early - 1]));
  for (let i = 1; i <= frames - early; i++) times.push(find(a1 * (endA / a1) ** (i / (frames - early))));
  const kTop = 4.6 / width;
  const dk = Math.PI / 340;
  const n = Math.ceil(kTop / dk);
  const sums = times.map(() => [0, 1, 2].map(() => new Float64Array(r.length)));
  for (let q = 1; q <= n; q++) {
    const k = q * dk;
    const s = evolve(t, k, times);
    // k² dk j₀(kr) r², with a smooth cut that gives the pulse its width.
    const w = k * k * Math.exp(-((k * width) ** 2) / 2);
    const shape = r.map((x) => (x === 0 ? 0 : (w * x * Math.sin(k * x)) / k));
    s.forEach((v, i) => {
      const [d, b, g] = sums[i];
      for (let j = 0; j < r.length; j++) {
        d[j] -= shape[j] * v.dark;
        b[j] -= shape[j] * v.baryon;
        g[j] -= shape[j] * v.photon;
      }
    });
  }
  const fb = recipe.baryons / (recipe.baryons + recipe.dark);
  return {
    r,
    ruler: t.drag.sound,
    dragZ: t.drag.z,
    frames: times.map((e, i) => {
      const [d, b, g] = sums[i];
      const top = Math.max(1e-30, ...d, ...b, ...g.map((v) => 0.75 * v));
      const z = zAt(t, e);
      return {
        z,
        age: ageAt(t, e),
        dark: [...d].map((v) => v / top),
        gas: [...b].map((v) => v / top),
        light: [...g].map((v) => (0.75 * v) / top),
        matter: [...d].map((v, j) => (v * (1 - fb) + b[j] * fb) / top),
      };
    }),
  };
}
type T = ReturnType<typeof thermal>;
const zAt = (t: T, eta: number) => Math.exp(-(t.x0 + indexAt(t, eta) * t.dx)) - 1;
/** Years since the bang. */
function ageAt(t: T, eta: number): number {
  const top = indexAt(t, eta);
  let s = 0;
  for (let i = 1; i <= top; i++) s += (t.eta[i] - t.eta[i - 1]) * Math.exp(t.x0 + (i - 0.5) * t.dx);
  return s * 3.261564e6;
}
