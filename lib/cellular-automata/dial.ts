import { mulberry } from './random';

/**
 * Langton's dial (1990): rows of cells with four states and a rule that looks at five cells. λ is the share of the 1024 table
 * entries that are not the resting state 0. As in his paper, a row of equal cells stays as it is, and mirror images get the same answer.
 */
export const STATES = 4;
const N = STATES ** 5;
const flip = (i: number) => {
  let out = 0;
  for (let k = 0, v = i; k < 5; k++, v = Math.floor(v / STATES)) out = out * STATES + (v % STATES);
  return out;
};
/** One table for the whole dial: each entry comes on at its own fixed λ, so turning the dial changes the rule bit by bit. */
export interface Dial {
  on: Float64Array;
  state: Uint8Array;
}
export function newDial(seed: number): Dial {
  const random = mulberry(seed);
  const order: number[] = [];
  for (let i = 1; i < N; i++) if (flip(i) >= i && ![341, 682, 1023].includes(i)) order.push(i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const on = new Float64Array(N).fill(2);
  const state = new Uint8Array(N);
  // The three uniform rows that are not 0 always stay themselves.
  for (const [i, v] of [[341, 1], [682, 2], [1023, 3]]) {
    on[i] = -1;
    state[i] = v;
  }
  let count = 3;
  for (const i of order) {
    count += flip(i) === i ? 1 : 2;
    const v = 1 + Math.floor(random() * 3);
    for (const k of [i, flip(i)]) {
      on[k] = count / N;
      state[k] = v;
    }
  }
  return { on, state };
}
export const tableAt = (d: Dial, lambda: number): Uint8Array => d.state.map((v, i) => (d.on[i] <= lambda + 1e-9 ? v : 0));
export const lambdaOf = (table: Uint8Array): number => table.reduce((n, v) => n + (v ? 1 : 0), 0) / N;
/** Rows of the automaton, one after another, on a ring. */
export function dialRows(table: Uint8Array, first: Uint8Array, rows: number): Uint8Array {
  const w = first.length;
  const out = new Uint8Array(w * rows);
  out.set(first);
  for (let t = 1; t < rows; t++) {
    const was = (t - 1) * w;
    for (let x = 0; x < w; x++) {
      let i = 0;
      for (let k = -2; k <= 2; k++) i = i * STATES + out[was + ((x + k + w) % w)];
      out[t * w + x] = table[i];
    }
  }
  return out;
}
export const randomRow = (width: number, states: number, random: () => number): Uint8Array => Uint8Array.from({ length: width }, () => Math.floor(random() * states));

export interface Measure {
  /** Steps until the row repeats an earlier one, or null if it had not by the end. */
  settles: number | null;
  /** Variety of the patterns of three cells in the later rows, from 0 to 1. */
  variety: number;
  /** Share of cells that differ at the end when one cell was changed at the start. */
  damage: number;
}
export function measure(table: Uint8Array, width: number, rows: number, seed: number): Measure {
  const random = mulberry(seed);
  const first = randomRow(width, STATES, random);
  const a = dialRows(table, first, rows);
  const other = first.slice();
  other[width >> 1] = (other[width >> 1] + 1) % STATES;
  const b = dialRows(table, other, rows);
  const seen = new Map<string, number>();
  let settles: number | null = null;
  for (let t = 0; t < rows; t++) {
    const key = String.fromCharCode(...a.subarray(t * width, (t + 1) * width));
    if (seen.has(key)) {
      settles = seen.get(key)!;
      break;
    }
    seen.set(key, t);
  }
  const counts = new Float64Array(STATES ** 3);
  const from = Math.floor(rows * 0.6);
  for (let t = from; t < rows; t++) for (let x = 0; x < width; x++) counts[a[t * width + x] * 16 + a[t * width + ((x + 1) % width)] * 4 + a[t * width + ((x + 2) % width)]]++;
  const total = (rows - from) * width;
  let h = 0;
  for (const c of counts) if (c) h -= (c / total) * Math.log2(c / total);
  let diff = 0;
  for (let t = rows - 10; t < rows; t++) for (let x = 0; x < width; x++) if (a[t * width + x] !== b[t * width + x]) diff++;
  return { settles, variety: h / 6, damage: diff / (10 * width) };
}
