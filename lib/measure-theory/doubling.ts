import { inverse, pieceSize, type Letter, type Vec } from './freegroup';

/**
 * One ball made into two, on a finite part of a few orbits. Places are named by words as in
 * freegroup.ts: the last letter acts first, and the first letter, the last turn made, names the piece.
 */

/** Five times the rotation of each letter */
const TIMES_FIVE = [
  [3, -4, 0, 4, 3, 0, 0, 0, 5],
  [3, 4, 0, -4, 3, 0, 0, 0, 5],
  [5, 0, 0, 0, 3, -4, 0, 4, 3],
  [5, 0, 0, 0, 3, 4, 0, -4, 3],
] as const;

export interface WordTable {
  depth: number;
  count: number;
  /** First letter of each word. The empty word comes first and has none, written 4. */
  first: Uint8Array;
  /** Index of the word that is left when the first letter is struck off */
  rest: Uint32Array;
  length: Uint8Array;
  /** 5^length times the rotation of each word, row by row. Whole numbers below 5^22 are exact here. */
  turns: Float64Array;
}

/** All reduced words of up to `depth` letters, shortest first */
export function wordTable(depth: number): WordTable {
  const count = 2 * 3 ** depth - 1;
  const first = new Uint8Array(count);
  const rest = new Uint32Array(count);
  const length = new Uint8Array(count);
  const turns = new Float64Array(9 * count);
  first[0] = 4;
  turns[0] = turns[4] = turns[8] = 1;
  let next = 1;
  for (let at = 0; length[at] < depth && next < count; at++) {
    for (let l = 0; l < 4; l++) {
      if (at && first[at] === (l ^ 1)) continue;
      first[next] = l;
      rest[next] = at;
      length[next] = length[at] + 1;
      const g = TIMES_FIVE[l];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        turns[9 * next + 3 * r + c] = g[3 * r] * turns[9 * at + c] + g[3 * r + 1] * turns[9 * at + 3 + c] + g[3 * r + 2] * turns[9 * at + 6 + c];
      }
      next++;
    }
  }
  return { depth, count, first, rest, length, turns };
}

/** The letters of word i, last turn first */
export function wordAt(table: WordTable, i: number): Letter[] {
  const out: Letter[] = [];
  for (; i > 0; i = table.rest[i]) out.push(table.first[i] as Letter);
  return out;
}

/** Where word i takes a starting point */
export function placeAt({ turns, length }: WordTable, i: number, [x, y, z]: Vec): Vec {
  const s = 1 / 5 ** length[i];
  const k = 9 * i;
  return [
    (turns[k] * x + turns[k + 1] * y + turns[k + 2] * z) * s,
    (turns[k + 3] * x + turns[k + 4] * y + turns[k + 5] * z) * s,
    (turns[k + 6] * x + turns[k + 7] * y + turns[k + 8] * z) * s,
  ];
}

/** Part of one turn, as a matrix row by row. All that a piece ever does is this, and to be carried along. */
export function turnMatrix(l: Letter, part: number): number[] {
  const t = (l & 1 ? -1 : 1) * Math.acos(3 / 5) * part;
  const [c, s] = [Math.cos(t), Math.sin(t)];
  return l < 2 ? [c, -s, 0, s, c, 0, 0, 0, 1] : [1, 0, 0, 0, c, -s, 0, s, c];
}

/**
 * How many layers of grains lie on the places of up to depth − 1 turns. The first four numbers are for the
 * places of each colour, and the last for the starting points. A piece at rest lies on its own places. Turned
 * back by its own letter, it lies on every place but those of its reverse.
 */
export function layers(shown: readonly boolean[], turned: readonly boolean[]): number[] {
  const on = [0, 0, 0, 0, 0];
  for (let l = 0; l < 4; l++) {
    if (!shown[l]) continue;
    for (let place = 0; place < 5; place++) if (turned[l] ? place !== inverse(l as Letter) : place === l) on[place]++;
  }
  return on;
}

/** How many places each entry of `layers` stands for, in one orbit */
export const placesOf = (depth: number) => [0, 1, 2, 3, 4].map((place) => (place < 4 ? pieceSize(depth - 1) : 1));

/** The fruit weighs 240 g */
export const WHOLE = 24000;
/**
 * The two parts of an honest cut, in hundredths of a gram. The knife passes k tenths of a radius from the centre.
 * A cap cut from a ball at distance d from the centre holds (2 − 3d + d³)/4 of it, so these are whole numbers.
 */
export const cutInTwo = (k: number): [number, number] => [12000 + 1800 * k - 6 * k ** 3, 12000 - 1800 * k + 6 * k ** 3];
