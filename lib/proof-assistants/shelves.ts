/**
 * Mathlib as a round library: one book for each file, on shelves that go all the way round the wall.
 *
 * A file's depth is the longest chain of imports below it. The shelves are filled from the floor up in order of depth, and
 * all files of one depth stand on one shelf. So no book rests on a book on a higher shelf, let alone a higher gallery. Two
 * books on the same shelf may still rest on one another, because a shelf holds a few neighbouring depths. Where the cuts
 * between shelves fall is chosen so that the shelves are about equally full.
 *
 * Along a shelf the books go by subject, always in the same order from the same place, and by name within a subject.
 */
import type { Library } from './mathlib';

export const GALLERIES = 8;
export const SHELVES = 3;
export const RINGS = GALLERIES * SHELVES;
/** Pieces that each shelf is divided into by the pillars */
export const BAYS = 24;
/** Lengths, in the units of the picture: the radius at which the spines stand, and half a pillar's width */
export const RADIUS = 12;
export const PILLAR = 0.21;
export const BAY = (2 * Math.PI * RADIUS) / BAYS;
/** The tallest book that a shelf can take */
export const TALLEST = 0.8;

/** What each leather stands for, in the order they go round the hall, with Mathlib's own names for its areas */
export const SUBJECTS = [
  { name: 'Logic, sets and order', areas: ['Logic', 'Order', 'SetTheory', 'ModelTheory', 'Computability', 'Data'] },
  { name: 'Algebra', areas: ['Algebra', 'GroupTheory', 'RingTheory', 'FieldTheory', 'LinearAlgebra', 'RepresentationTheory'] },
  { name: 'Numbers and counting', areas: ['NumberTheory', 'Combinatorics'] },
  { name: 'Categories', areas: ['CategoryTheory', 'Condensed'] },
  { name: 'Geometry and topology', areas: ['AlgebraicGeometry', 'AlgebraicTopology', 'Topology', 'Geometry', 'Dynamics'] },
  { name: 'Analysis', areas: ['Analysis'] },
  { name: 'Measure and chance', areas: ['MeasureTheory', 'Probability', 'InformationTheory'] },
  { name: 'Tools and everything else', areas: [] },
] as const;

export interface Shelves {
  /** For each file, its shelf, counted from the floor */
  ring: Uint8Array;
  /** For each shelf, the depths it holds: from the first up to, and without, the second */
  depths: [number, number][];
  subject: Uint8Array;
  /** The middle of each book: along its shelf from the first pillar, and above the board */
  x: Float32Array;
  y: Float32Array;
  /** Thickness and height as the book is made, before it is turned */
  thick: Float32Array;
  tall: Float32Array;
  /** 0 for upright, a little for one that leans on its neighbour, a quarter turn for one lying down */
  turn: Float32Array;
}

/** A book is thicker for a longer file, by the square root of its lines, so that three lines can be seen and 1,500 fit */
const thickness = (lines: number) => 0.046 + 0.0061 * Math.sqrt(lines);

/** The same small random number for the same words, from 0 to 1 */
export function chance(words: string): number {
  let h = 2166136261;
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Cut a row of weights into `parts` runs, so that the sum of the squares of their totals is least */
function cut(weights: readonly number[], parts: number): [number, number][] {
  const n = weights.length;
  const before = [0];
  weights.forEach((w, i) => before.push(before[i] + w));
  let best = before.map((b) => b * b);
  const from: number[][] = [];
  for (let k = 1; k < parts; k++) {
    const next = new Array<number>(n + 1).fill(Infinity);
    from.push(new Array<number>(n + 1).fill(0));
    for (let j = k + 1; j <= n; j++)
      for (let i = k; i < j; i++) {
        const cost = best[i] + (before[j] - before[i]) ** 2;
        if (cost < next[j]) { next[j] = cost; from[k - 1][j] = i; }
      }
    best = next;
  }
  const out: [number, number][] = [];
  for (let k = parts - 1, j = n; k >= 0; k--) {
    const i = k ? from[k - 1][j] : 0;
    out.unshift([i, j]);
    j = i;
  }
  return out;
}

const folder = (name: string) => name.slice(0, Math.max(0, name.lastIndexOf('.')));

export function arrange(lib: Library): Shelves {
  const n = lib.names.length;
  const thick = Float32Array.from(lib.lines, thickness);
  const weights = new Array<number>(lib.depth.reduce((a, b) => Math.max(a, b), 0) + 1).fill(0);
  for (let i = 0; i < n; i++) weights[lib.depth[i]] += thick[i];
  const depths = cut(weights, RINGS);
  const ring = Uint8Array.from(lib.depth, (d) => depths.findIndex(([a, b]) => d >= a && d < b));
  const places = lib.areas.map((a) => {
    const s = SUBJECTS.findIndex((t) => (t.areas as readonly string[]).includes(a.name));
    return s < 0 ? [SUBJECTS.length - 1, 0] : [s, (SUBJECTS[s].areas as readonly string[]).indexOf(a.name)];
  });
  const subject = Uint8Array.from(lib.area, (a) => places[a][0]);
  // Files in one folder make a set: about the same height
  const tall = Float32Array.from(lib.names, (name) => 0.56 + 0.19 * chance(folder(name)) + 0.035 * chance(name));
  const [x, y, turn] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];

  const rows: number[][] = Array.from({ length: RINGS }, () => []);
  for (let i = 0; i < n; i++) rows[ring[i]].push(i);
  const room = BAY - 2 * PILLAR;
  rows.forEach((row, r) => {
    row.sort((a, b) => subject[a] - subject[b] || places[lib.area[a]][1] - places[lib.area[b]][1] || a - b);
    const all = row.reduce((s, i) => s + thick[i], 0);
    const bays: number[][] = Array.from({ length: BAYS }, () => []);
    let sum = 0;
    for (const i of row) {
      bays[Math.min(BAYS - 1, Math.floor(((sum + thick[i] / 2) / all) * BAYS))].push(i);
      sum += thick[i];
    }
    bays.forEach((books, b) => fill(books, b * BAY + PILLAR, chance(`${r} ${b}`)));
  });

  /** Stand the books of one bay in a row, and use what room is left: a few lying in a pile, or the last one leaning */
  function fill(books: number[], start: number, luck: number) {
    let spare = room - books.reduce((s, i) => s + thick[i], 0);
    const pile: number[] = [];
    if (luck < 0.3 && books.length > 6) {
      // Lay down the last ones, as many as fit under each other, if there is room for the pile
      let high = 0;
      for (let k = books.length - 1; k > 4 && pile.length < 4 && high + thick[books[k]] < 0.62; k--) { high += thick[books[k]]; pile.push(books[k]); }
      const wide = Math.max(...pile.map((i) => tall[i]));
      if (pile.length < 2 || spare + high - wide < 0.02) pile.length = 0;
      else spare += high - wide;
    }
    const standing = books.slice(0, books.length - pile.length);
    const left = !pile.length && luck > 0.65; // some rows are pushed to the right
    let at = start + (left ? spare : 0);
    standing.forEach((i, k) => {
      const edge = left ? k === 0 : k === standing.length - 1;
      // The outermost book leans on the row if there is room for it to do so
      const lean = !pile.length && edge && spare > 0.16 ? Math.min(0.2, (spare - 0.05) / tall[i]) : 0;
      const [c, s] = [Math.cos(lean), Math.sin(lean)];
      const wide = thick[i] * c + tall[i] * s;
      if (left && lean) at -= tall[i] * s;
      x[i] = at + wide / 2;
      y[i] = (tall[i] * c + thick[i] * s) / 2;
      turn[i] = left ? -lean : lean;
      at += wide;
    });
    let high = 0;
    pile.sort((a, b) => tall[b] - tall[a]);
    for (const i of pile) {
      x[i] = at + spare / 2 + tall[pile[0]] / 2;
      y[i] = high + thick[i] / 2;
      turn[i] = Math.PI / 2;
      high += thick[i];
    }
  }
  return { ring, depths, subject, x, y, thick, tall, turn };
}
