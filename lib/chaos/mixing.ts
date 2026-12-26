/** Mixing by stirring: two spinning rods, strokes that can be taken back, and three rods in a braid. */
import type { Rng } from '@/lib/mechanics/numerics';

export type Place = [number, number];

// ---------------------------------------------------------------------------
// Two rods in a round dish, after Hassan Aref (J. Fluid Mech. 143, 1, 1984)
// ---------------------------------------------------------------------------

/** Distance of each rod from the middle of a dish of radius 1. */
export const ROD_AT = 0.5;
/** A rod is not a point: within this distance the fluid turns with it. */
const CORE = 0.08;
export type Schedule = 'both' | 'turns';
/** Speed of the fluid when the rods spin with strengths a (first) and b (second). The dish wall is a streamline. */
export function swirl(x: number, y: number, a: number, b: number): Place {
  let [u, v] = [0, 0];
  const add = (cx: number, s: number) => {
    const d = (x - cx) ** 2 + y * y + CORE * CORE;
    u -= (s * y) / d;
    v += (s * (x - cx)) / d;
  };
  if (a) {
    add(-ROD_AT, a);
    add(-1 / ROD_AT, -a);
  }
  if (b) {
    add(ROD_AT, b);
    add(1 / ROD_AT, -b);
  }
  return [u, v];
}
export interface Dye {
  x: Float64Array;
  y: Float64Array;
  /** 1 for the dyed half, 0 for the rest. */
  tint: Uint8Array;
}
export function pour(count: number, rng: Rng, dyed: (x: number, y: number) => boolean = (_, y) => y > 0): Dye {
  const d: Dye = { x: new Float64Array(count), y: new Float64Array(count), tint: new Uint8Array(count) };
  for (let i = 0; i < count; i++) {
    // Even spread over the dish, by strips of a sunflower with a little jitter.
    const r = Math.sqrt((i + rng.uniform()) / count) * 0.998;
    const a = 2.399963229728653 * i;
    d.x[i] = r * Math.cos(a);
    d.y[i] = r * Math.sin(a);
    d.tint[i] = dyed(d.x[i], d.y[i]) ? 1 : 0;
  }
  return d;
}
function carry(d: Dye, h: number, a: number, b: number): void {
  const { x, y } = d;
  for (let i = 0; i < x.length; i++) {
    const [x0, y0] = [x[i], y[i]];
    const k1 = swirl(x0, y0, a, b);
    const k2 = swirl(x0 + (h / 2) * k1[0], y0 + (h / 2) * k1[1], a, b);
    const k3 = swirl(x0 + (h / 2) * k2[0], y0 + (h / 2) * k2[1], a, b);
    const k4 = swirl(x0 + h * k3[0], y0 + h * k3[1], a, b);
    x[i] = x0 + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y[i] = y0 + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    const r = Math.hypot(x[i], y[i]);
    if (r > 0.9995) {
      x[i] *= 0.9995 / r;
      y[i] *= 0.9995 / r;
    }
  }
}
const STIR_STEP = 0.01;
export const STIR = STIR_STEP;
/**
 * Moves the dye on by one small step at time t. With `both` the rods share the work; with `turns` each
 * works alone for half of every period. The total work is the same.
 */
export function stir(d: Dye, t: number, schedule: Schedule, period: number, strength = 1): void {
  if (schedule === 'both') carry(d, STIR_STEP, strength / 2, strength / 2);
  else {
    const first = (t / period) % 1 < 0.5 - 1e-9;
    carry(d, STIR_STEP, first ? strength : 0, first ? 0 : strength);
  }
}
/**
 * How unmixed the dye is, seen with blobs `1/cells` of the dish across: 1 when the colours lie apart,
 * 0 when every blob holds both in the same share. Corrected for the finite number of specks.
 */
export function unmixed(d: Dye, cells = 16): number {
  const all = new Float64Array(cells * cells);
  const dyed = new Float64Array(cells * cells);
  let total = 0;
  for (let i = 0; i < d.x.length; i++) {
    const c = Math.min(cells - 1, Math.floor(((d.y[i] + 1) / 2) * cells)) * cells + Math.min(cells - 1, Math.floor(((d.x[i] + 1) / 2) * cells));
    all[c]++;
    dyed[c] += d.tint[i];
    total += d.tint[i];
  }
  const p = total / d.x.length;
  if (p === 0 || p === 1) return 0;
  let sum = 0;
  let weight = 0;
  for (let c = 0; c < all.length; c++) {
    if (all[c] < 4) continue;
    const q = dyed[c] / all[c];
    // Take off the scatter that chance alone would give to all[c] specks.
    const extra = (q * (1 - q)) / (all[c] - 1);
    sum += all[c] * ((q - p) ** 2 - extra);
    weight += all[c];
  }
  return Math.max(0, Math.min(1, sum / weight / (p * (1 - p))));
}

// ---------------------------------------------------------------------------
// Strokes that can be undone
// ---------------------------------------------------------------------------

const REACH = 0.28;
/** Push given to the fluid at (x, y) by a rod at (px, py) moving by (dx, dy): a simple swirl pair that keeps area and dies out at the wall. */
export function drag(x: number, y: number, px: number, py: number, dx: number, dy: number, reach = REACH): Place {
  // Stream function s = (dx·(y − py) − dy·(x − px)) · g · w, with g a bell about the rod and w zero at the wall.
  const [u, v] = [x - px, y - py];
  const g = Math.exp(-(u * u + v * v) / (2 * reach * reach));
  const e = 1 - x * x - y * y;
  if (e <= 0) return [0, 0];
  const w = e * e;
  const c = dx * v - dy * u;
  const sy = dx * g * w + c * g * (-v / (reach * reach)) * w + c * g * -4 * y * e;
  const sx = -dy * g * w + c * g * (-u / (reach * reach)) * w + c * g * -4 * x * e;
  return [sy, -sx];
}
/** Moves everything as the rod goes from a to b. `jitter` adds the wandering of molecules. */
export function stroke(d: Dye, a: Place, b: Place, jitter = 0, rng?: Rng): void {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.02));
  const [dx, dy] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
  for (let k = 0; k < n; k++) {
    const at = (s: number): Place => [a[0] + dx * (k + s), a[1] + dy * (k + s)];
    const [p0, pm, p1] = [at(0), at(0.5), at(1)];
    for (let i = 0; i < d.x.length; i++) {
      const [x, y] = [d.x[i], d.y[i]];
      const k1 = drag(x, y, ...p0, dx, dy);
      const k2 = drag(x + k1[0] / 2, y + k1[1] / 2, ...pm, dx, dy);
      const k3 = drag(x + k2[0] / 2, y + k2[1] / 2, ...pm, dx, dy);
      const k4 = drag(x + k3[0], y + k3[1], ...p1, dx, dy);
      d.x[i] = x + (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6;
      d.y[i] = y + (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6;
      if (jitter && rng) {
        const [x1, y1] = [d.x[i] + jitter * rng.gaussian(), d.y[i] + jitter * rng.gaussian()];
        if (x1 * x1 + y1 * y1 < 0.998) [d.x[i], d.y[i]] = [x1, y1];
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Three rods (Boyland, Aref and Stremler, J. Fluid Mech. 403, 277, 2000)
// ---------------------------------------------------------------------------

/**
 * L swaps the first two rods clockwise and l the other way; R and r do the same for the last two.
 * Each swap multiplies a pair of whole numbers that count how often a loop winds past the rods.
 */
export type Swap = 'L' | 'l' | 'R' | 'r';
const MOVES: Record<Swap, readonly [number, number, number, number]> = { L: [1, 1, 0, 1], l: [1, -1, 0, 1], R: [1, 0, -1, 1], r: [1, 0, 1, 1] };
export const BRAID_LIMIT = 12;
export function parseBraid(text: string): Swap[] | { problem: string } {
  const w = Array.from(text.replace(/[\s,]/g, ''));
  if (!w.length) return { problem: 'Type a braid made of L, l, R and r.' };
  const odd = w.find((c) => !'LlRr'.includes(c));
  if (odd) return { problem: `“${odd}” is not one of L, l, R, r.` };
  if (w.length > BRAID_LIMIT) return { problem: `Keep it to ${BRAID_LIMIT} swaps.` };
  return w as Swap[];
}
export interface BraidFacts {
  matrix: [number, number, number, number];
  trace: number;
  kind: 'returns' | 'shears' | 'stretches';
  /** The least factor by which some lines must grow each time round, whatever the fluid. */
  growth: number;
}
export function braidFacts(word: readonly Swap[]): BraidFacts {
  let m: [number, number, number, number] = [1, 0, 0, 1];
  for (const c of word) {
    const [a, b, d, e] = MOVES[c];
    m = [a * m[0] + b * m[2], a * m[1] + b * m[3], d * m[0] + e * m[2], d * m[1] + e * m[3]];
  }
  const trace = m[0] + m[3];
  const t = Math.abs(trace);
  if (t > 2) return { matrix: m, trace, kind: 'stretches', growth: (t + Math.sqrt(t * t - 4)) / 2 };
  const plain = t < 2 || (Math.abs(m[1]) === 0 && Math.abs(m[2]) === 0);
  return { matrix: m, trace, kind: plain ? 'returns' : 'shears', growth: 1 };
}
export const ROD_X = [-0.5, 0, 0.5] as const;
/** Steps in one swap. */
export const SWAP_STEPS = 24;
/** Places of the two rods that change over, a share t of the way through, then the one that stays. */
export function rodsAt(move: Swap, t: number): Place[] {
  const cx = move === 'L' || move === 'l' ? -0.25 : 0.25;
  const a = (move === 'L' || move === 'R' ? -1 : 1) * Math.PI * t;
  return [[cx - 0.25 * Math.cos(a), -0.25 * Math.sin(a)], [cx + 0.25 * Math.cos(a), 0.25 * Math.sin(a)], [-2 * cx, 0]];
}
const BRAID_REACH = 0.35;
/** The pushes (two numbers for each rod) that make the fluid at every rod move exactly with it. */
function pushes(move: Swap, t: number): { at: Place[]; push: number[] } {
  const at = rodsAt(move, t);
  const d = 1e-4;
  const [p, q] = [rodsAt(move, t - d), rodsAt(move, t + d)];
  const want = at.flatMap((_, i) => [(q[i][0] - p[i][0]) / (2 * d), (q[i][1] - p[i][1]) / (2 * d)]);
  const A = want.map((w, row) => {
    const [x, y] = at[row >> 1];
    return [...want.map((_, col) => drag(x, y, ...at[col >> 1], col % 2 ? 0 : 1, col % 2 ? 1 : 0, BRAID_REACH)[row % 2]), w];
  });
  for (let i = 0; i < 6; i++) {
    let k = i;
    for (let j = i; j < 6; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j;
    [A[i], A[k]] = [A[k], A[i]];
    for (let j = 0; j < 6; j++) {
      if (j === i) continue;
      const f = A[j][i] / A[i][i];
      for (let c = i; c < 7; c++) A[j][c] -= f * A[i][c];
    }
  }
  return { at, push: A.map((r, i) => r[6] / r[i]) };
}
const saved = new Map<string, { at: Place[]; push: number[] }>();
const pushesAt = (move: Swap, half: number) => {
  const key = `${move}${half}`;
  let v = saved.get(key);
  if (!v) saved.set(key, (v = pushes(move, half / (2 * SWAP_STEPS))));
  return v;
};
/** Moves a speck through step k of a swap. */
export function swapStep(p: Place, move: Swap, k: number): Place {
  const h = 1 / SWAP_STEPS;
  const v = (x: number, y: number, half: number): Place => {
    const { at, push } = pushesAt(move, half);
    let [u, w] = [0, 0];
    for (let i = 0; i < 3; i++) {
      const d = drag(x, y, at[i][0], at[i][1], push[2 * i], push[2 * i + 1], BRAID_REACH);
      u += d[0];
      w += d[1];
    }
    return [u, w];
  };
  const [x, y] = p;
  const k1 = v(x, y, 2 * k);
  const k2 = v(x + (h / 2) * k1[0], y + (h / 2) * k1[1], 2 * k + 1);
  const k3 = v(x + (h / 2) * k2[0], y + (h / 2) * k2[1], 2 * k + 1);
  const k4 = v(x + h * k3[0], y + h * k3[1], 2 * k + 2);
  return [x + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), y + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
}
/** A line of dye, refilled with points wherever it is stretched. */
export function carryLine(line: Place[], map: (p: Place) => Place, gap = 0.02, limit = 60000): { line: Place[]; full: boolean } {
  const out: Place[] = [];
  let full = false;
  for (let i = 0; i < line.length; i++) {
    const p = map(line[i]);
    if (i) {
      const add = (a: Place, b: Place, fa: Place, fb: Place, depth: number) => {
        if (depth > 12 || Math.hypot(fa[0] - fb[0], fa[1] - fb[1]) <= gap) return;
        const m: Place = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const fm = map(m);
        add(a, m, fa, fm, depth + 1);
        out.push(fm);
        add(m, b, fm, fb, depth + 1);
      };
      add(line[i - 1], line[i], map(line[i - 1]), p, 0);
    }
    out.push(p);
    if (out.length > limit) {
      full = true;
      break;
    }
  }
  return { line: out, full };
}
export const lineLength = (line: readonly Place[]): number => line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);
