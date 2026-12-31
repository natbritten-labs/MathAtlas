/**
 * Visual secret sharing between two people (Naor and Shamir, 1994): a one-time pad made of light.
 *
 *  - Each dot of the picture is a block of 2 × 2 cells. One bit chooses which diagonal of the block is
 *    pierced, so every block of every screen has exactly two holes.
 *  - The first screen is a pad: one fair coin toss for each dot. The second is the picture XOR that pad.
 *  - Laid together, equal blocks let half the light through and opposite blocks let none through.
 */
import { padEncrypt, randomPad } from './pad';
import type { Rng } from './random';

/** The cells of a block, in reading order: 1 is a hole. Opposite bits have no hole in common. */
export const BLOCKS: readonly (readonly number[])[] = [[1, 0, 0, 1], [0, 1, 1, 0]];

/** The first screen: a coin toss for every dot, made before anybody has chosen a picture */
export const firstScreen = (rng: Rng, dots: number): Uint8Array => randomPad(rng, dots, 'bytes').map((b) => b >> 7);

/** The one screen that makes `first` show a picture. `dark` has a 1 for each dot that is to stay dark. */
export function secondScreen(first: Uint8Array, dark: Uint8Array): Uint8Array {
  const second = padEncrypt(dark, first, 'bytes');
  if (!second) throw new Error('A screen needs one toss for every dot of the picture');
  return second;
}

/** Where the holes are: a grid twice as wide and twice as high as the grid of dots, 1 for a hole */
export function pierce(bits: ArrayLike<number>, across: number): Uint8Array {
  const holes = new Uint8Array(bits.length * 4);
  for (let i = 0; i < bits.length; i++) {
    const [column, row] = [i % across, Math.floor(i / across)];
    BLOCKS[bits[i]].forEach((open, k) => { holes[(2 * row + (k >> 1)) * 2 * across + 2 * column + (k & 1)] = open; });
  }
  return holes;
}

/** Light passes a cell only where both screens have a hole */
export const lightThrough = (a: ArrayLike<number>, b: ArrayLike<number>): number[] => Array.from(a, (open, i) => open * b[i]);
