/**
 * Gauss's law with symmetry: the field of charge spread through a ball, a long cylinder or a slab,
 * given its density at evenly spaced distances from the centre (straight lines between them).
 */
import { EPS0 } from './constants';

export type Shape = 'ball' | 'cylinder' | 'slab';
const POWER: Record<Shape, number> = { ball: 2, cylinder: 1, slab: 0 };

/** Field against distance on `samples` + 1 points from 0 to `reach`; ρ in C/m³ on [0, R], zero beyond. */
export function fieldOfProfile(shape: Shape, rho: readonly number[], R: number, reach: number, samples: number): { r: number[]; E: number[]; inside: number[] } {
  const p = POWER[shape];
  const h = R / (rho.length - 1);
  // ∫ ρ s^p ds over [a, b] inside one linear piece.
  const piece = (k: number, a: number, b: number) => {
    const m = (rho[k + 1] - rho[k]) / h;
    const c = rho[k] - m * k * h;
    return (c * (b ** (p + 1) - a ** (p + 1))) / (p + 1) + (m * (b ** (p + 2) - a ** (p + 2))) / (p + 2);
  };
  const r: number[] = [];
  const E: number[] = [];
  const inside: number[] = [];
  let sum = 0;
  let done = 0;
  for (let i = 0; i <= samples; i++) {
    const x = (i / samples) * reach;
    const end = Math.min(x, R);
    while (done < end - 1e-15 * R) {
      const k = Math.min(rho.length - 2, Math.floor(done / h + 1e-9));
      const next = Math.min(end, (k + 1) * h);
      sum += piece(k, done, next);
      done = next;
    }
    r.push(x);
    inside.push(sum);
    E.push(x > 0 ? sum / (EPS0 * x ** p) : 0);
  }
  return { r, E, inside };
}
