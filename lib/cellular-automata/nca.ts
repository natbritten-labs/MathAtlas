import { mulberry } from './random';

/**
 * A small neural cellular automaton after Mordvintsev, Randazzo, Niklasson and Levin (Distill, 2020). A cell holds 16 numbers:
 * red, green, blue, opacity and twelve with no fixed meaning. Every cell runs the same small network on what it
 * sees around it. The weights in nca-weights.ts were trained for this site, on drawings of our own.
 */
export const CHANNELS = 16;
export const HIDDEN = 64;
const SEES = 3 * CHANNELS;

export interface Weights {
  /** HIDDEN × 48, row by row, then HIDDEN offsets, then CHANNELS × HIDDEN. */
  into: Float32Array;
  offset: Float32Array;
  out: Float32Array;
}
/** Weights packed as whole numbers of two bytes each, lowest byte first, with a scale per block. */
export interface PackedWeights {
  scales: readonly [number, number, number];
  bytes: string;
}
export function unpack(p: PackedWeights): Weights {
  const raw = atob(p.bytes);
  const part = (from: number, n: number, scale: number) => Float32Array.from({ length: n }, (_, i) => (((raw.charCodeAt(2 * (from + i)) | (raw.charCodeAt(2 * (from + i) + 1) << 8)) << 16) >> 16) * scale);
  const n = HIDDEN * SEES;
  return { into: part(0, n, p.scales[0]), offset: part(n, HIDDEN, p.scales[1]), out: part(n + HIDDEN, HIDDEN * CHANNELS, p.scales[2]) };
}

export interface Tissue {
  size: number;
  /** size × size × CHANNELS. */
  cells: Float32Array;
  spare: Float32Array;
  step: number;
}
export const newTissue = (size: number): Tissue => ({ size, cells: new Float32Array(size * size * CHANNELS), spare: new Float32Array(size * size * CHANNELS), step: 0 });
/** One living cell: opacity and all the hidden numbers at 1. */
export function plantSeed(t: Tissue, x = t.size / 2, y = t.size / 2): void {
  for (let c = 3; c < CHANNELS; c++) t.cells[(Math.floor(y) * t.size + Math.floor(x)) * CHANNELS + c] = 1;
}
/** A cell counts as alive when it or a neighbour is at least a tenth opaque. */
function aliveMap(cells: Float32Array, size: number): Uint8Array {
  const out = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (cells[(y * size + x) * CHANNELS + 3] <= 0.1) continue;
    for (let j = Math.max(0, y - 1); j <= Math.min(size - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(size - 1, x + 1); i++) out[j * size + i] = 1;
  }
  return out;
}
/** One step. Each cell takes its turn with probability one half. Beyond the edges everything is 0. */
export function stepTissue(t: Tissue, w: Weights, random: () => number): void {
  const { size, cells, spare } = t;
  const before = aliveMap(cells, size);
  spare.set(cells);
  const seen = new Float32Array(SEES);
  const hidden = new Float32Array(HIDDEN);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= size || y >= size ? -1 : (y * size + x) * CHANNELS);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!before[y * size + x] || random() < 0.5) continue;
      const [nw, n, ne] = [at(x - 1, y - 1), at(x, y - 1), at(x + 1, y - 1)];
      const [we, me, ea] = [at(x - 1, y), at(x, y), at(x + 1, y)];
      const [sw, s, se] = [at(x - 1, y + 1), at(x, y + 1), at(x + 1, y + 1)];
      const v = (i: number, c: number) => (i < 0 ? 0 : cells[i + c]);
      for (let c = 0; c < CHANNELS; c++) {
        const [a, b, d, e] = [v(nw, c), v(ne, c), v(sw, c), v(se, c)];
        seen[3 * c] = cells[me + c];
        seen[3 * c + 1] = (b + 2 * v(ea, c) + e - a - 2 * v(we, c) - d) / 8;
        seen[3 * c + 2] = (d + 2 * v(s, c) + e - a - 2 * v(n, c) - b) / 8;
      }
      for (let h = 0; h < HIDDEN; h++) {
        let sum = w.offset[h];
        for (let k = 0, i = h * SEES; k < SEES; k++, i++) sum += w.into[i] * seen[k];
        hidden[h] = sum > 0 ? sum : 0;
      }
      for (let c = 0; c < CHANNELS; c++) {
        let sum = 0;
        for (let h = 0, i = c * HIDDEN; h < HIDDEN; h++, i++) sum += w.out[i] * hidden[h];
        spare[me + c] += sum;
      }
    }
  }
  const after = aliveMap(spare, size);
  for (let i = 0; i < size * size; i++) if (!before[i] || !after[i]) spare.fill(0, i * CHANNELS, (i + 1) * CHANNELS);
  t.cells = spare;
  t.spare = cells;
  t.step++;
}
/** Wipes out a disc. */
export function wound(t: Tissue, x: number, y: number, r: number): void {
  for (let j = 0; j < t.size; j++) for (let i = 0; i < t.size; i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) t.cells.fill(0, (j * t.size + i) * CHANNELS, (j * t.size + i + 1) * CHANNELS);
}
/** Mean squared difference from a picture of red, green, blue and opacity (colours already multiplied by it). */
export function difference(t: Tissue, picture: ArrayLike<number>): number {
  let s = 0;
  const n = t.size * t.size;
  for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) s += (t.cells[i * CHANNELS + c] - picture[i * 4 + c]) ** 2;
  return s / (4 * n);
}
export function growTissue(w: Weights, size: number, steps: number, seed: number): Tissue {
  const t = newTissue(size);
  plantSeed(t);
  const random = mulberry(seed);
  for (let i = 0; i < steps; i++) stepTissue(t, w, random);
  return t;
}
/** Side of the board the pictures are grown on, and of the part of it that they fill. */
export const BOARD = 48;
const INNER = 36;
/** A packed drawing as numbers from 0 to 1 on the whole board. */
export function unpackDrawing(packed: string): Float32Array {
  const raw = atob(packed);
  const out = new Float32Array(BOARD * BOARD * 4);
  const edge = (BOARD - INNER) / 2;
  for (let y = 0; y < INNER; y++) for (let x = 0; x < INNER; x++) for (let c = 0; c < 4; c++) out[((y + edge) * BOARD + x + edge) * 4 + c] = raw.charCodeAt((y * INNER + x) * 4 + c) / 255;
  return out;
}
