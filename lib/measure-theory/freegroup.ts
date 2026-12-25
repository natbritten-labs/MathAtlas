/**
 * The free group on two letters, met as rotations of a ball. a turns about the vertical axis and b
 * about the x axis, both by arccos(3/5), so that five times each matrix is made of whole numbers.
 */

/** 0 is a, 1 its inverse, 2 is b, 3 its inverse. */
export type Letter = 0 | 1 | 2 | 3;
export const inverse = (l: Letter) => (l ^ 1) as Letter;
export const LETTERS: readonly Letter[] = [0, 1, 2, 3];
export const LETTER_NAMES = ['a', 'a⁻¹', 'b', 'b⁻¹'] as const;
export const ANGLE = Math.acos(3 / 5);

/** Words are read as maps: the last letter acts first, the first letter last. */
export type Word = readonly Letter[];

export function reduce(word: Word): Letter[] {
  const out: Letter[] = [];
  for (const l of word) {
    if (out.length && out[out.length - 1] === inverse(l)) out.pop();
    else out.push(l);
  }
  return out;
}

type M3<T> = readonly [T, T, T, T, T, T, T, T, T];
/** Five times each rotation, row by row. */
const TIMES_FIVE: readonly M3<number>[] = [
  [3, -4, 0, 4, 3, 0, 0, 0, 5],
  [3, 4, 0, -4, 3, 0, 0, 0, 5],
  [5, 0, 0, 0, 3, -4, 0, 4, 3],
  [5, 0, 0, 0, 3, 4, 0, -4, 3],
];

/** 5^n times the rotation of a word of n letters, exactly. */
export function matrixOf(word: Word): bigint[] {
  let m: bigint[] = [BigInt(1), BigInt(0), BigInt(0), BigInt(0), BigInt(1), BigInt(0), BigInt(0), BigInt(0), BigInt(1)];
  for (const l of word) {
    const g = TIMES_FIVE[l].map(BigInt);
    m = m.map((_, i) => [0, 1, 2].reduce((s, k) => s + m[3 * (i / 3 | 0) + k] * g[3 * k + (i % 3)], BigInt(0)));
  }
  return m;
}
/** The remainders on division by five. The word is the identity only if all nine are 0. */
export const modFive = (m: readonly bigint[]) => m.map((v) => Number(((v % BigInt(5)) + BigInt(5)) % BigInt(5)));

export type Vec = readonly [number, number, number];
export function turn(l: Letter, [x, y, z]: Vec, part = 1): Vec {
  const t = (l & 1 ? -1 : 1) * ANGLE * part;
  const [c, s] = [Math.cos(t), Math.sin(t)];
  return l < 2 ? [c * x - s * y, s * x + c * y, z] : [x, c * y - s * z, s * y + c * z];
}

export interface Ball {
  /** Words in order of length; words[0] is empty. */
  words: Letter[][];
  /** Index of the word left when the first letter is struck off. */
  rest: number[];
}
export const wordCount = (depth: number) => 2 * 3 ** depth - 1;

/** All reduced words of length up to `depth`. */
export function ball(depth: number): Ball {
  const words: Letter[][] = [[]];
  const rest = [0];
  for (let at = 0; at < words.length; at++) {
    const w = words[at];
    if (w.length === depth) break;
    for (const l of LETTERS) {
      if (w.length && w[0] === inverse(l)) continue;
      words.push([l, ...w]);
      rest.push(at);
    }
  }
  return { words, rest };
}

/** Where each word of the ball takes a point. */
export function orbit({ words, rest }: Ball, start: Vec): Vec[] {
  const out: Vec[] = [start];
  for (let i = 1; i < words.length; i++) out.push(turn(words[i][0], out[rest[i]]));
  return out;
}

/** How many words of each first letter there are up to a depth, before and after turning the pieces. */
export const pieceSize = (depth: number) => (3 ** depth - 1) / 2;

// ------------------------------------------------------------------ the tree, drawn flat

/** a goes right, b up. Each step is half as long as the one before, so the branches never touch. */
export function treePoint(word: Word, ratio = 0.5): [number, number] {
  let [x, y, step] = [0, 0, 1];
  for (const l of word) {
    if (l < 2) x += l ? -step : step;
    else y += l === 3 ? -step : step;
    step *= ratio;
  }
  return [x, y];
}

// ------------------------------------------------------------------ edges against area

export const cellKey = (x: number, y: number) => `${x},${y}`;
/** Links from a set of grid cells to cells outside it. */
export function gridBoundary(cells: ReadonlySet<string>): number {
  let n = 0;
  for (const c of cells) {
    const [x, y] = c.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(cellKey(x + dx, y + dy))) n++;
  }
  return n;
}
export const wordKey = (w: Word) => w.join('');
/** Links from a set of tree points to points outside it. */
export function treeBoundary(words: Iterable<Word>): number {
  const set = new Set<string>();
  const list = [...words];
  for (const w of list) set.add(wordKey(w));
  let n = 0;
  for (const w of list) for (const l of LETTERS) if (!set.has(wordKey(reduce([...w, l])))) n++;
  return n;
}
