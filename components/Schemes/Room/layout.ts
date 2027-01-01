import { PRIMES, type Landing } from '@/lib/schemes/chart';
import { U1 } from './way';

/** The last prime whose small islands are all raised. Further on they are too fine, and the ink alone draws them. */
export const RAISED = 199;
/** Up to this prime every island of degree two has room */
export const CROWDED = 7;
/** Where the last column stands */
export const LAST = U1 - 3.5;

export interface Column {
  index: number;
  p: number;
  /** Along the current */
  u: number;
  /** Open water before the next column */
  gap: number;
  /** Between one number and the next */
  step: number;
  /** Radius of a small island, and of a larger one */
  small: number;
  large: number;
}

const WIDE: Record<number, number> = { 2: 2.0, 3: 2.0, 5: 2.7, 7: 3.5 };
/** Columns draw closer together further on, and the last stands near the end of the course */
const closer = (i: number) => 0.62 + 1.5 * Math.exp(-i / 85);
let wide = 0, free = 0;
PRIMES.slice(0, -1).forEach((p, i) => { if (WIDE[p]) wide += WIDE[p]; else free += closer(i); });

export const COLUMN: Column[] = [];
let along = 0;
PRIMES.forEach((p, index) => {
  const gap = WIDE[p] ?? (closer(index) * (LAST - wide)) / free;
  const step = (4.6 * (1 - Math.exp(-p / 5)) + 3 * (1 - Math.exp(-p / 25))) / p;
  COLUMN.push({ index, p, u: along, gap, step, small: step * (p <= CROWDED ? 0.285 : 0.34), large: p <= CROWDED ? step * 0.39 : Math.max(0.42 * step, 0.10 + 0.045 * gap) });
  along += gap;
});

export interface Spot { u: number; v: number; r: number; degree: number }

/** The place of an island on the chart: its height on the column as in the lesson, the larger ones set back */
export function spotOf(c: Column, l: Pick<Landing, 'degree' | 'height' | 'place'>): Spot {
  const v = l.height * c.step;
  if (l.degree === 1) return { u: c.u, v, r: c.small, degree: 1 };
  if (c.p <= CROWDED) return { u: c.u + (l.degree === 2 ? c.step * (0.95 + 0.95 * l.place) : 2.45), v, r: c.large, degree: l.degree };
  // Neighbours in the list are set well apart, so that two metals at one prime do not look like one
  return { u: c.u + c.gap * (0.30 + 0.38 * ((l.place * 0.618) % 1)), v, r: c.large * (l.degree === 3 ? 1.12 : 1), degree: l.degree };
}

/** The column nearest to a place along the chart */
export function columnAt(u: number): Column {
  let best = COLUMN[0];
  for (const c of COLUMN) if (Math.abs(c.u - u) < Math.abs(best.u - u)) best = c;
  return best;
}
