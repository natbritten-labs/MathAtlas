import { mulberry } from './random';

/* An excitable sheet: rest, fire, recover (Greenberg and Hastings 1978). */

/** 0 rests, 1 to `lit` is excited, and from there to `lit + tired` it recovers. */
export interface Sheet {
  width: number;
  height: number;
  cells: Uint8Array;
  spare: Uint8Array;
  lit: number;
  tired: number;
  /** Excited cells wanted within the reach before a resting cell fires. */
  need: number;
  /** Neighbours are the cells within this distance, corners included at 1.5. */
  reach: number;
}
export const newSheet = (width: number, height: number, { lit = 2, tired = 6, need = 2, reach = 1.5 } = {}): Sheet => ({ width, height, cells: new Uint8Array(width * height), spare: new Uint8Array(width * height), lit, tired, need, reach });
const discs = new Map<number, [number, number][]>();
const disc = (r: number) => {
  let d = discs.get(r);
  if (!d) {
    d = [];
    for (let y = -Math.floor(r); y <= r; y++) for (let x = -Math.floor(r); x <= r; x++) if ((x || y) && x * x + y * y <= r * r) d.push([x, y]);
    discs.set(r, d);
  }
  return d;
};
/** One step on a sheet whose edges are dead. Cells of value 255 are walls. */
export function stepSheet(s: Sheet): void {
  const { width: w, height: h, cells, spare, lit, tired, need } = s;
  const near = disc(s.reach);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = y * w + x;
      const v = cells[at];
      if (v === 255) spare[at] = 255;
      else if (v) spare[at] = v < lit + tired ? v + 1 : 0;
      else {
        let n = 0;
        for (const [dx, dy] of near) {
          const [i, j] = [x + dx, y + dy];
          if (i < 0 || j < 0 || i >= w || j >= h) continue;
          const u = cells[j * w + i];
          if (u >= 1 && u <= lit && ++n >= need) break;
        }
        spare[at] = n >= need ? 1 : 0;
      }
    }
  }
  s.cells = spare;
  s.spare = cells;
}
/** A wave front that ends in the middle of the sheet, with its recovering wake: its loose end curls up. */
export function brokenWave(s: Sheet): void {
  const { width: w, height: h, cells, lit, tired } = s;
  cells.fill(0);
  const x0 = Math.floor(w / 2);
  for (let y = Math.floor(h / 2); y < h; y++) for (let k = 0; k < lit + tired; k++) if (x0 + k < w) cells[y * w + x0 + k] = k + 1;
}
export const litCells = (s: Sheet): number => s.cells.reduce((n, v) => n + (v >= 1 && v <= s.lit ? 1 : 0), 0);

/* The forest fire of Drossel and Schwabl (1992). */

export interface Forest {
  width: number;
  height: number;
  /** 0 bare, 1 tree, 2 burning. */
  cells: Uint8Array;
}
export const newForest = (width: number, height: number, density: number, seed: number): Forest => {
  const random = mulberry(seed);
  return { width, height, cells: Uint8Array.from({ length: width * height }, () => (random() < density ? 1 : 0)) };
};
export const treesIn = (f: Forest): number => f.cells.reduce((n, v) => n + (v === 1 ? 1 : 0), 0);
export function grow(f: Forest, tries: number, random: () => number): void {
  for (let k = 0; k < tries; k++) {
    const i = Math.floor(random() * f.cells.length);
    if (!f.cells[i]) f.cells[i] = 1;
  }
}
/** Burns down the whole stand of trees that holds square `start`, in rounds. Returns the rounds, each a list of squares. */
export function burn(f: Forest, start: number): number[][] {
  const { width: w, height: h, cells } = f;
  if (cells[start] !== 1) return [];
  const rounds = [[start]];
  cells[start] = 0;
  for (;;) {
    const next: number[] = [];
    for (const i of rounds[rounds.length - 1]) {
      const x = i % w;
      const light = (j: number) => {
        if (cells[j] === 1) {
          cells[j] = 0;
          next.push(j);
        }
      };
      if (x) light(i - 1);
      if (x < w - 1) light(i + 1);
      if (i >= w) light(i - w);
      if (i < w * (h - 1)) light(i + w);
    }
    if (!next.length) return rounds;
    rounds.push(next);
  }
}

/* Stripes on a shell: a row of pigment cells at the growing edge, each row laid down after the last. */

export interface ShellRule {
  /** Rows a cell makes pigment for, and rows it then has to recover for. */
  lit: number;
  tired: number;
  /** Chance per cell and row that a resting cell starts by itself, in thousandths. */
  spark: number;
  /** Chance that an active cell sets off a resting neighbour, in hundredths. */
  spread: number;
}
/** The pigment of a shell, row by row from the oldest: 0 bare, above it the age of the pigment cell. */
export function shellRows(rule: ShellRule, width: number, rows: number, seed: number): Uint8Array {
  const random = mulberry(seed);
  const out = new Uint8Array(width * rows);
  for (let x = 0; x < width; x++) out[x] = random() < 0.04 ? 1 : 0;
  const { lit, tired } = rule;
  for (let t = 1; t < rows; t++) {
    const [was, now] = [(t - 1) * width, t * width];
    for (let x = 0; x < width; x++) {
      const v = out[was + x];
      if (v) {
        out[now + x] = v < lit + tired ? v + 1 : 0;
        continue;
      }
      const l = x ? out[was + x - 1] : 0;
      const r = x < width - 1 ? out[was + x + 1] : 0;
      const pushed = ((l >= 1 && l <= lit) || (r >= 1 && r <= lit)) && random() * 100 < rule.spread;
      out[now + x] = pushed || random() * 1000 < rule.spark ? 1 : 0;
    }
  }
  return out;
}
