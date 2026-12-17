/**
 * Helpers for the Bits and Binary lesson, built on bits.ts: what counting up does to the bits,
 * moving round the two's complement wheel (and which seam a move crosses), and the layout of a
 * UTF-8 sequence, showing which bits are markers and which carry the code point.
 */
import { fromTwos, toTwos, utf8Bytes } from './bits';

/** Adding one to an n-bit pattern: the trailing 1s become 0s and the lowest 0 becomes 1. */
export function incrementFlips(pattern: number, bits: number): { result: number; flipped: number; wrapped: boolean } {
  const size = 2 ** bits;
  const result = (pattern + 1) % size;
  let diff = pattern ^ result;
  let flipped = 0;
  while (diff) {
    flipped += diff & 1;
    diff = Math.floor(diff / 2);
  }
  return { result, flipped, wrapped: result === 0 };
}

export interface WheelMove {
  from: number;
  to: number;
  /** The unsigned reading left 0…2ⁿ−1: the move crossed the seam between all ones and all zeros. */
  unsignedWrap: boolean;
  /** The signed reading left −2ⁿ⁻¹…2ⁿ⁻¹−1: the move crossed the seam between 011…1 and 100…0. */
  signedOverflow: boolean;
  /** The true sums, before wrapping. */
  unsignedTrue: number;
  signedTrue: number;
}

/** Add k (any integer) to an n-bit pattern, as both an unsigned and a two's complement number. */
export function wheelAdd(pattern: number, k: number, bits: number): WheelMove {
  const size = 2 ** bits;
  const to = (((pattern + k) % size) + size) % size;
  const unsignedTrue = pattern + k;
  const signedTrue = Number(fromTwos(pattern, bits)) + k;
  const half = size / 2;
  return { from: pattern, to, unsignedWrap: unsignedTrue < 0 || unsignedTrue >= size, signedOverflow: signedTrue < -half || signedTrue >= half, unsignedTrue, signedTrue };
}

/** The pattern of a signed value (wrapping), as a number. */
export const patternOf = (v: number, bits: number) => Number(toTwos(v, bits));

export interface Utf8Byte {
  value: number;
  /** The fixed marker bits at the top: 0, 110, 1110, 11110 for a lead byte, 10 for a continuation. */
  marker: string;
  /** The rest of the byte: bits of the code point. */
  payload: string;
}

export interface Utf8Layout {
  /** The code point in binary, padded to the number of payload bits the encoding carries (7, 11, 16 or 21). */
  codeBits: string;
  /** How many code-point bits each byte carries, in order. */
  groups: number[];
  bytes: Utf8Byte[];
}

/** Split each byte of a code point's UTF-8 encoding into its marker and payload bits. */
export function utf8Layout(cp: number): Utf8Layout {
  const bytes = utf8Bytes(cp);
  const markers = bytes.length === 1 ? ['0'] : [`${'1'.repeat(bytes.length)}0`, ...Array(bytes.length - 1).fill('10')];
  const out = bytes.map((value, k) => {
    const all = value.toString(2).padStart(8, '0');
    return { value, marker: markers[k], payload: all.slice(markers[k].length) };
  });
  const groups = out.map((b) => b.payload.length);
  const total = groups.reduce((s, g) => s + g, 0);
  return { codeBits: cp.toString(2).padStart(total, '0'), groups, bytes: out };
}

/** Code units a string takes in UTF-16 (what JavaScript's length counts). */
export const utf16Units = (text: string) => text.length;
