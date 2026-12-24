/**
 * Hamming codes of any size, built from his numbering: positions run from 1, the powers of two are
 * checks, and check 2^j covers every position whose binary number has bit j set. The failing checks
 * then spell out the position of a single flipped bit. Position p sits at index p − 1.
 */
export const isPowerOfTwo = (x: number): boolean => x > 0 && (x & (x - 1)) === 0;

/** Checks needed for a given number of data bits: the least r with 2^r ≥ k + r + 1. */
export function checksFor(k: number): number {
  let r = 1;
  while (2 ** r < k + r + 1) r++;
  return r;
}

/** Put data bits in the non-power positions of a word of length n and fill in the checks. */
export function encodeByPosition(data: readonly number[]): number[] {
  const n = data.length + checksFor(data.length);
  const word = new Array<number>(n).fill(0);
  let at = 0;
  for (let p = 1; p <= n; p++) if (!isPowerOfTwo(p)) word[p - 1] = data[at++];
  const s = addressOf(word);
  for (let j = 0; 1 << j <= n; j++) if ((s >> j) & 1) word[(1 << j) - 1] = 1;
  return word;
}

/** XOR of the positions holding a 1. Zero for a codeword; otherwise the address a single flip points to. */
export const addressOf = (word: readonly number[]): number => word.reduce((s, b, i) => (b ? s ^ (i + 1) : s), 0);

export type SecDedVerdict = 'no error seen' | 'repaired' | 'two errors: do not trust';

/**
 * Single error correction, double error detection: a Hamming code plus one overall parity bit at the end.
 * An odd number of flips looks like one flip; an even nonzero syndrome can only be reported.
 */
export function secDedDecode(word: readonly number[]): { verdict: SecDedVerdict; flipped: number | null; word: number[] } {
  const inner = word.slice(0, -1);
  const address = addressOf(inner);
  const odd = word.reduce((a, b) => a ^ b, 0) === 1;
  if (!odd && address === 0) return { verdict: 'no error seen', flipped: null, word: [...word] };
  if (!odd || address > inner.length) return { verdict: 'two errors: do not trust', flipped: null, word: [...word] };
  const flipped = address === 0 ? word.length - 1 : address - 1;
  return { verdict: 'repaired', flipped, word: word.map((b, i) => (i === flipped ? b ^ 1 : b)) };
}

export const secDedEncode = (data: readonly number[]): number[] => {
  const inner = encodeByPosition(data);
  return [...inner, inner.reduce((a, b) => a ^ b, 0)];
};

/** Every way to flip three bits of a SECDED word with n bits: how many are misrepaired as a single flip, and how many are reported. */
export function tripleFates(n: number): { misrepaired: number; reported: number } {
  let misrepaired = 0;
  let reported = 0;
  // The overall parity bit has address 0; the other n − 1 places have addresses 1 … n − 1.
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
    if ((a ^ b ^ c) < n) misrepaired++;
    else reported++;
  }
  return { misrepaired, reported };
}

/** What each circle check says after one flip, when item i of a word sits in the circles given by the bits of regions[i]. */
export function lookAlikes(regions: readonly number[]): { silent: number[]; clashes: [number, number][] } {
  const clashes: [number, number][] = [];
  regions.forEach((r, i) => {
    for (let j = i + 1; j < regions.length; j++) if (r !== 0 && regions[j] === r) clashes.push([i, j]);
  });
  return { silent: regions.flatMap((r, i) => (r === 0 ? [i] : [])), clashes };
}
