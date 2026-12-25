import { expansion2, lightPaths, type History, type Universe } from '@/lib/relativity/cosmology';
import { misfit, universeOf } from './fits';
import { classify, hubbleGyr } from './universe';

/** The whole life of a universe, in billions of years and light years, with its horizons at every moment. */
export interface Life {
  u: Universe;
  history: History;
  /** Time from now, and size. */
  t: number[];
  a: number[];
  /** Radius of what light has had time to cross since the beginning, at that time. NaN without a beginning. */
  seen: number[];
  /** Radius within which a flash sent at that time will ever arrive. NaN if there is no limit. */
  reach: number[];
  /** Index of today. */
  now: number;
}
export function lifeOf(u: Universe): Life {
  const { points, eta, now, history } = lightPaths(u);
  const g = hubbleGyr(u.h0);
  const last = points[points.length - 1];
  const end = eta[eta.length - 1];
  // Light can still cover 1/(aȧ) or so beyond the end of the table if the universe speeds up by then.
  const tail = 1 / Math.max(1e-9, last.a * Math.sqrt(Math.max(1e-12, expansion2(u, Math.max(1e-3, last.a)))));
  const closes = history.ending !== 'forever' || tail < 0.08;
  const bang = history.beginning === 'bang';
  // Thousands of points are more than a picture needs.
  const every = Math.max(1, Math.floor(points.length / 1500));
  const keep = points.map((_, i) => i).filter((i) => i % every === 0 || i === now || i === points.length - 1);
  return {
    u, history,
    t: keep.map((i) => points[i].t * g),
    a: keep.map((i) => points[i].a),
    seen: keep.map((i) => (bang ? points[i].a * (eta[i] - eta[0]) * g : NaN)),
    reach: keep.map((i) => (closes ? points[i].a * (end - eta[i] + (history.ending === 'forever' ? tail : 0)) * g : NaN)),
    now: keep.indexOf(now),
  };
}
/** Index of the moment closest to time t (billions of years from now). */
export function momentAt(life: Life, t: number): number {
  let lo = 0;
  let hi = life.t.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (life.t[m] > t) hi = m;
    else lo = m;
  }
  return t - life.t[lo] < life.t[hi] - t ? lo : hi;
}
export const FATE_RANGE = { matter: [0, 2.5], dark: [-1, 2.5] } as const;
export type FateCell = 'bounce' | 'crunch' | 'forever';
/** Fates on a grid of matter and dark energy, row 0 at the bottom, with how nearly each universe stands still. */
export function fateGrid(nx: number, ny: number): { fate: FateCell[]; coasting: Float32Array } {
  const fate: FateCell[] = [];
  const coasting = new Float32Array(nx * ny);
  const { matter, dark } = FATE_RANGE;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const c = classify(matter[0] + ((i + 0.5) / nx) * (matter[1] - matter[0]), dark[0] + ((j + 0.5) / ny) * (dark[1] - dark[0]));
      fate.push(!c.bang ? 'bounce' : c.fate);
      coasting[j * nx + i] = c.coasting;
    }
  return { fate, coasting };
}
/** Misfit of the supernovae above its lowest value, on the same grid. */
export function supernovaGrid(nx: number, ny: number): Float32Array {
  const { matter, dark } = FATE_RANGE;
  const out = new Float32Array(nx * ny);
  let best = Infinity;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const p = [matter[0] + ((i + 0.5) / nx) * (matter[1] - matter[0]), dark[0] + ((j + 0.5) / ny) * (dark[1] - dark[0])];
      const c = classify(p[0], p[1]).bang ? misfit(universeOf('curved', p), { supernovae: true, rulers: false, cmb: false }) : 1e6;
      out[j * nx + i] = c;
      best = Math.min(best, c);
    }
  return out.map((v) => v - best);
}
