import { gaussians } from './nbody';

/**
 * A made-up galaxy survey on a square map that wraps round, and the count of pairs that finds a
 * preferred distance in it. A share of the galaxies sits on rings round common centres, some round
 * the centres themselves, the rest anywhere.
 */
export interface Survey {
  size: number;
  x: Float32Array;
  y: Float32Array;
  /** Centres that rings were drawn round, for showing the truth afterwards. */
  centres: { x: number; y: number }[];
}
export interface SurveyInput {
  size: number;
  galaxies: number;
  /** Radius of the rings and their thickness, in the same units as `size`. */
  ruler: number;
  blur: number;
  /** Share of galaxies on rings. */
  share: number;
  perCentre: number;
  seed: number;
}
export function makeSurvey(s: SurveyInput): Survey {
  const g = gaussians(s.seed);
  let state = (s.seed * 2654435761) >>> 0 || 1;
  const even = () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  for (let i = 0; i < 8; i++) even();
  const x = new Float32Array(s.galaxies);
  const y = new Float32Array(s.galaxies);
  const wrap = (v: number) => {
    const q = v - s.size * Math.floor(v / s.size);
    return q >= s.size ? 0 : q;
  };
  const rings = Math.round(s.share * s.galaxies);
  const centres = Array.from({ length: Math.max(1, Math.round(rings / s.perCentre)) }, () => ({ x: even() * s.size, y: even() * s.size }));
  for (let i = 0; i < s.galaxies; i++) {
    if (i < rings) {
      const c = centres[i % centres.length];
      // One in three stays near the middle, where the dark matter is.
      const r = Math.floor(i / centres.length) % 3 === 0 ? Math.abs(g()) * s.blur * 1.2 : s.ruler + s.blur * g();
      const q = 2 * Math.PI * even();
      x[i] = wrap(c.x + r * Math.cos(q));
      y[i] = wrap(c.y + r * Math.sin(q));
    } else {
      x[i] = even() * s.size;
      y[i] = even() * s.size;
    }
  }
  return { size: s.size, x, y, centres };
}
export interface PairCount {
  r: number[];
  /** Pairs found over pairs expected by chance, minus 1. */
  excess: number[];
  error: number[];
}
/** Count every pair closer than `max`, in `bins` rings, using a grid so that far pairs are skipped. */
export function countPairs(s: Survey, max: number, bins: number): PairCount {
  const n = s.x.length;
  const cells = Math.max(1, Math.floor(s.size / max));
  const side = s.size / cells;
  const head = new Int32Array(cells * cells).fill(-1);
  const next = new Int32Array(n);
  const cell = (v: number) => Math.min(cells - 1, Math.floor(v / side));
  for (let i = 0; i < n; i++) {
    const c = cell(s.x[i]) + cells * cell(s.y[i]);
    next[i] = head[c];
    head[c] = i;
  }
  const count = new Float64Array(bins);
  const half = s.size / 2;
  // With fewer than three cells a side the neighbours would repeat, so look at every pair once.
  const small = cells < 3;
  const tally = (i: number, j: number) => {
    let dx = Math.abs(s.x[i] - s.x[j]);
    let dy = Math.abs(s.y[i] - s.y[j]);
    if (dx > half) dx = s.size - dx;
    if (dy > half) dy = s.size - dy;
    const r = Math.sqrt(dx * dx + dy * dy);
    if (r < max) count[Math.floor((r / max) * bins)]++;
  };
  if (small) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) tally(i, j);
  else
    for (let i = 0; i < n; i++) {
      const cx = cell(s.x[i]);
      const cy = cell(s.y[i]);
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) for (let j = head[((cx + a + cells) % cells) + cells * ((cy + b + cells) % cells)]; j >= 0; j = next[j]) if (j < i) tally(i, j);
    }
  const pairs = (n * (n - 1)) / 2;
  const r: number[] = [];
  const excess: number[] = [];
  const error: number[] = [];
  for (let b = 0; b < bins; b++) {
    const r0 = (max * b) / bins;
    const r1 = (max * (b + 1)) / bins;
    const expected = (pairs * Math.PI * (r1 * r1 - r0 * r0)) / (s.size * s.size);
    r.push((r0 + r1) / 2);
    excess.push(count[b] / expected - 1);
    error.push(Math.sqrt(Math.max(1, count[b])) / expected);
  }
  return { r, excess, error };
}
