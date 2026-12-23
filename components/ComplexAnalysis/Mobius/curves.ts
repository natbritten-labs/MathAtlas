import { abs, cx, type Complex } from '@/lib/complex/arithmetic';
import { applyMobius, type Mobius } from '@/lib/complex/mobius';
import type { Pen } from '../shared/Plane';

const GAP = cx(NaN, NaN);

/** The image of a sampled curve, broken where it runs off to infinity. */
export const imageOf = (m: Mobius, points: readonly Complex[]): Complex[] =>
  points.map((z) => {
    const w = applyMobius(m, z);
    return w === 'infinity' || abs(w) > 300 ? GAP : w;
  });

/** Points of a whole straight line, close together near its middle and thin far out. */
export const wholeLine = (through: Complex, direction: Complex, n = 720): Complex[] =>
  Array.from({ length: n - 1 }, (_, k) => {
    const t = 2 * Math.tan((Math.PI * ((k + 1) / n - 0.5)));
    return cx(through.re + t * direction.re, through.im + t * direction.im);
  });

/** A square grid of lines, as curves, for a map to act on. */
export const gridLines = (reach: number, step: number): Complex[][] => {
  const out: Complex[][] = [];
  for (let k = -Math.round(reach / step); k <= Math.round(reach / step); k++) {
    out.push(wholeLine(cx(k * step), cx(0, 1)), wholeLine(cx(0, k * step), cx(1)));
  }
  return out;
};

export const drawAll = (pen: Pen, curves: readonly (readonly Complex[])[], colour: string, width = 1) => {
  for (const c of curves) pen.line(c, colour, { width });
};
