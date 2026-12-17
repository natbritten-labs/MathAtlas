/**
 * Elementary cellular automata (Wolfram's numbering, "Statistical mechanics of cellular automata",
 * Rev. Mod. Phys. 1983): a row of cells, each 0 or 1, updated together; a cell's next value is bit
 * (4·left + 2·self + right) of the rule number. Rule 110 is universal (Cook, "Universality in
 * elementary cellular automata", Complex Systems 15, 2004).
 */

/** The new value for each neighbourhood 111, 110, …, 000 (in that order, as usually drawn). */
export function ruleTable(rule: number): number[] {
  if (!Number.isInteger(rule) || rule < 0 || rule > 255) throw new Error('rule must be 0 to 255');
  return [7, 6, 5, 4, 3, 2, 1, 0].map((n) => (rule >> n) & 1);
}

export type Boundary = 'wrap' | 'zero';

/** One generation. */
export function stepECA(row: Uint8Array, rule: number, boundary: Boundary = 'wrap'): Uint8Array {
  const n = row.length;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const l = i > 0 ? row[i - 1] : boundary === 'wrap' ? row[n - 1] : 0;
    const r = i < n - 1 ? row[i + 1] : boundary === 'wrap' ? row[0] : 0;
    out[i] = (rule >> ((l << 2) | (row[i] << 1) | r)) & 1;
  }
  return out;
}

/** `generations` rows after the initial one (so generations + 1 rows in all). */
export function runECA(initial: Uint8Array, rule: number, generations: number, boundary: Boundary = 'wrap'): Uint8Array[] {
  const rows = [initial];
  const cap = Math.min(generations, 5000);
  for (let t = 0; t < cap; t++) rows.push(stepECA(rows[t], rule, boundary));
  return rows;
}

/** A row of zeros with a single 1 in the middle (or at `at`). */
export function singleCell(width: number, at = Math.floor(width / 2)): Uint8Array {
  const row = new Uint8Array(width);
  if (at >= 0 && at < width) row[at] = 1;
  return row;
}

/** A row from a 0/1 string, repeated to fill `width` if given. */
export function rowFrom(bits: string, width = bits.length): Uint8Array {
  const clean = bits.replace(/[^01]/g, '');
  const row = new Uint8Array(width);
  if (!clean) return row;
  for (let i = 0; i < width; i++) row[i] = clean[i % clean.length] === '1' ? 1 : 0;
  return row;
}

/** A deterministic pseudo-random row (seeded), with the given density of 1s. */
export function randomRow(width: number, seed: number, density = 0.5): Uint8Array {
  let s = seed >>> 0 || 1;
  const row = new Uint8Array(width);
  for (let i = 0; i < width; i++) {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    row[i] = s / 4294967296 < density ? 1 : 0;
  }
  return row;
}

/**
 * The background of Rule 110, called the ether: a pattern of period 14 in space that repeats every
 * 7 generations, shifted. Gliders travel through it (Cook 2004; Wolfram, A New Kind of Science,
 * 2002, p. 229 onwards).
 */
export const RULE110_ETHER = '11111000100110';

/** Rule 0–255 with its mirror image and complement: rules that behave the same up to symmetry. */
export function equivalentRules(rule: number): { mirror: number; complement: number; both: number } {
  const bit = (r: number, n: number) => (r >> n) & 1;
  const mirrorN = (n: number) => ((n & 1) << 2) | (n & 2) | ((n >> 2) & 1);
  let mirror = 0;
  let complement = 0;
  for (let n = 0; n < 8; n++) {
    mirror |= bit(rule, n) << mirrorN(n);
    complement |= (1 - bit(rule, 7 - n)) << n;
  }
  let both = 0;
  for (let n = 0; n < 8; n++) both |= bit(complement, n) << mirrorN(n);
  return { mirror, complement, both };
}

/** The bits of a row as a 0/1 string. */
export const rowString = (row: Uint8Array) => Array.from(row).join('');
