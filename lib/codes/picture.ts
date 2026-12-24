import { hammingDecode, hammingEncode } from '@/lib/information-theory/codes';
import { makeRng } from './random';

/** One-bit pictures sent through a line that flips bits, with a choice of protection. */
export const PICTURE_SIZE = 20;

const HEART = [
  '....................', '....................', '....####....####....', '...######..######...', '..################..',
  '..################..', '..################..', '..################..', '...##############...', '...##############...',
  '....############....', '.....##########.....', '......########......', '.......######.......', '........####........',
  '.........##.........', '....................', '....................', '....................', '....................',
];
const ROCKET = [
  '.........##.........', '........####........', '.......######.......', '.......######.......', '......########......',
  '......##....##......', '......##....##......', '......########......', '......########......', '......########......',
  '......########......', '.....##########.....', '....############....', '...##.########.##...', '...#..########..#...',
  '......########......', '........####........', '.......#.##.#.......', '........#..#........', '.........##.........',
];
const LETTERS = [
  '....................', '.##..##.######.####.', '.##..##...##...####.', '.##..##...##....##..', '.######...##....##..',
  '.######...##....##..', '.##..##...##....##..', '.##..##...##........', '.##..##...##....##..', '.##..##.######..##..',
  '....................', '..################..', '..#..............#..', '..#.############.#..', '..#.#..........#.#..',
  '..#.#.########.#.#..', '..#.#..........#.#..', '..#.############.#..', '..#..............#..', '..################..',
];
const parse = (rows: readonly string[]) => rows.flatMap((r) => Array.from(r, (c) => (c === '#' ? 1 : 0)));
export const PICTURES = { heart: parse(HEART), rocket: parse(ROCKET), message: parse(LETTERS) } as const;

export type Protection = 'none' | 'three' | 'five' | 'hamming';
/** Bits sent for each bit of picture. */
export const COST: Record<Protection, number> = { none: 1, three: 3, five: 5, hamming: 7 / 4 };

/** Send the picture and decode what arrives. The first copy of each bit gets the same noise in every scheme. */
export function sendPicture(picture: readonly number[], p: number, protection: Protection, seed: number): { picture: number[]; flips: number; sent: number } {
  const rng = makeRng(seed);
  let flips = 0;
  let sent = 0;
  const line = (b: number) => {
    sent++;
    if (rng() >= p) return b;
    flips++;
    return b ^ 1;
  };
  if (protection === 'hamming') {
    const out: number[] = [];
    for (let i = 0; i < picture.length; i += 4) out.push(...hammingDecode(hammingEncode([0, 1, 2, 3].map((j) => picture[i + j] ?? 0)).codeword.map(line)).data);
    return { picture: out.slice(0, picture.length), flips, sent };
  }
  const n = COST[protection];
  const out = picture.map((b) => {
    let ones = 0;
    for (let i = 0; i < n; i++) ones += line(b);
    return 2 * ones > n ? 1 : 0;
  });
  return { picture: out, flips, sent };
}

/** Chance a data bit is still wrong after Hamming(7,4) decoding, by listing all 128 patterns of flips. */
export function hammingBitError(p: number): number {
  let sum = 0;
  for (let e = 1; e < 128; e++) {
    const flips = Array.from({ length: 7 }, (_, i) => (e >> i) & 1);
    const w = flips.reduce((a, b) => a + b, 0);
    const wrong = hammingDecode(flips).data.reduce((a, b) => a + b, 0) / 4;
    sum += wrong * p ** w * (1 - p) ** (7 - w);
  }
  return sum;
}

/* Eight bits for four: say it twice, or say it cleverly. */

export type EightBit = 'twice' | 'clever';

export function encodeEight(data: readonly number[], how: EightBit): number[] {
  if (how === 'twice') return [...data, ...data];
  const [a, b, c, d] = data;
  return [a, b, c, d, a ^ b ^ c, a ^ b ^ d, a ^ c ^ d, b ^ c ^ d];
}

export interface EightVerdict {
  data: number[] | null;
  /** Every message whose codeword is as near as possible to what arrived. */
  nearest: number;
  distance: number;
}

/** Take the nearest codeword; refuse when two are equally near. */
export function decodeEight(got: readonly number[], how: EightBit): EightVerdict {
  let distance = 9;
  let nearest = 0;
  let data: number[] | null = null;
  for (let v = 0; v < 16; v++) {
    const m = [0, 1, 2, 3].map((i) => (v >> i) & 1);
    const d = encodeEight(m, how).reduce((s, b, i) => s + (b ^ got[i]), 0);
    if (d < distance) {
      distance = d;
      nearest = 1;
      data = m;
    } else if (d === distance) nearest++;
  }
  return { data: nearest === 1 ? data : null, nearest, distance };
}

/** Over every way to flip `count` of the eight bits: repaired, refused, or wrong. */
export function tallyEight(how: EightBit, count: number): { repaired: number; refused: number; wrong: number } {
  const out = { repaired: 0, refused: 0, wrong: 0 };
  // Both codes are linear, so the outcome does not depend on the message.
  for (let e = 0; e < 256; e++) {
    const flips = Array.from({ length: 8 }, (_, i) => (e >> i) & 1);
    if (flips.reduce((a, b) => a + b, 0) !== count) continue;
    const { data } = decodeEight(flips, how);
    if (!data) out.refused++;
    else if (data.some(Boolean)) out.wrong++;
    else out.repaired++;
  }
  return out;
}
