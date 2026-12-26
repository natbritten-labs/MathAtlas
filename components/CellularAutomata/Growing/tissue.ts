import { BOARD, CHANNELS, newTissue, plantSeed, unpack, unpackDrawing, type Tissue, type Weights } from '@/lib/cellular-automata/nca';
import { DRAWINGS, TRAINED } from '@/lib/cellular-automata/nca-weights';

export type Training = keyof typeof TRAINED;
const weights = new Map<Training, Weights>();
export const weightsOf = (t: Training): Weights => {
  let w = weights.get(t);
  if (!w) weights.set(t, (w = unpack(TRAINED[t])));
  return w;
};
const drawings = new Map<string, Float32Array>();
export const drawingOf = (t: Training): Float32Array => {
  const name = t === 'tree' ? 'tree' : 'butterfly';
  let d = drawings.get(name);
  if (!d) drawings.set(name, (d = unpackDrawing(DRAWINGS[name])));
  return d;
};
export const seedling = (): Tissue => {
  const t = newTissue(BOARD);
  plantSeed(t);
  return t;
};
/** Red, green and blue over the dark ground. The colours are stored already multiplied by the opacity. */
export const paintTissue = (t: Tissue) => (_: number, data: Uint8ClampedArray, at: number, i: number) => {
  const k = i * CHANNELS;
  const clear = 1 - Math.max(0, Math.min(1, t.cells[k + 3]));
  data[at] = t.cells[k] * 255 + 10 * clear;
  data[at + 1] = t.cells[k + 1] * 255 + 10 * clear;
  data[at + 2] = t.cells[k + 2] * 255 + 26 * clear;
};
/** How close the tissue is to the drawing, from 0 (as far as an empty board, or further) to 1. */
export const likeness = (gap: number, picture: Float32Array): number => {
  let empty = 0;
  for (const v of picture) empty += v * v;
  return Math.max(0, 1 - gap / (empty / picture.length));
};
export const liveCells = (t: Tissue): number => {
  let n = 0;
  for (let i = 3; i < t.cells.length; i += CHANNELS) if (t.cells[i] > 0.1) n++;
  return n;
};
