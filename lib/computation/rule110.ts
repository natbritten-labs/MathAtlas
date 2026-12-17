/**
 * Rule 110's ether and gliders. Matthew Cook proved Rule 110 universal ("Universality in
 * elementary cellular automata", Complex Systems 15, 2004; the result was announced in Stephen
 * Wolfram's A New Kind of Science, 2002) by building a cyclic tag system out of gliders moving
 * through a periodic background, the ether.
 *
 * The gliders below were found by a search over rings (a row that wraps around) filled with ether
 * and a short random insert: a row was kept when, after its transients, it came back to itself
 * shifted. Their periods and displacements match the catalogue of Genaro Martínez, Harold
 * McIntosh and Juan Seck Tuoh Mora ("Gliders in Rule 110", International Journal of
 * Unconventional Computing 2, 2006), whose letters are used for them; the tests run every one.
 */

import { RULE110_ETHER, stepECA } from './cellular';

export interface Glider {
  /** Martínez–McIntosh–Seck Tuoh Mora's name. */
  name: string;
  /** Generations until the glider repeats. */
  period: number;
  /** Cells moved in one period on the ring: positive to the right. */
  shift: number;
  /** A ring holding the ether and this one glider, after its transients. */
  ring: string;
}

/** Found by search (see the module comment) and checked in __tests__/computation/rule110.test.ts. */
export const GLIDERS: Glider[] = [
  { name: 'A', period: 3, shift: 2, ring: '01111100010011011111000100110111110001001101111100010011011111000111011111010011011111' },
  { name: 'B', period: 4, shift: -2, ring: '01001101111100010011011111000100110111001100010011011111000100110111110001001101111100' },
  { name: 'B̂', period: 12, shift: -6, ring: '00110111110001001101111100010011001110110111000001001101111100010011011111000100110111110001' },
  { name: 'C', period: 7, shift: 0, ring: '111000100110111110001001101111100010011011111000100110111110001001101111100010011011111' },
  { name: 'D', period: 10, shift: 2, ring: '11100010011011111011100111110101100010011011111000100110111110001001101111100010011011' },
  { name: 'E', period: 15, shift: -4, ring: '0111110001001101111100010011011111000100110111000001100010000110001001101111100010011' },
  { name: 'Ē', period: 30, shift: -8, ring: '0110111110001001101111100010011011111000100110111110001001101111100011101111101001111100010' },
  { name: 'F', period: 36, shift: -4, ring: '1100010011011111000100110111110001001101111100010011011111000100110111110111011010111' },
  { name: 'G', period: 42, shift: -14, ring: '1000100110111110001001101111100010011011111000100110111110001001101111100111011110001110101111' },
];

export const toRow = (bits: string) => Uint8Array.from(bits, (c) => (c === '1' ? 1 : 0));

/** Rotate a ring left by k cells (so the pattern moves k cells to the left). */
export function rotate(row: Uint8Array, k: number): Uint8Array {
  const n = row.length;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = row[(((i + k) % n) + n) % n];
  return out;
}

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * The smallest period p ≤ maxPeriod at which the ring comes back to itself shifted, and the shift
 * (positive to the right, taken in (−n/2, n/2]); null if none.
 */
export function ringPeriod(row: Uint8Array, maxPeriod = 300): { period: number; shift: number } | null {
  const n = row.length;
  let cur = row;
  for (let p = 1; p <= maxPeriod; p++) {
    cur = stepECA(cur, 110, 'wrap');
    for (let k = 0; k < n; k++) {
      if (same(rotate(row, k), cur)) {
        let shift = k === 0 ? 0 : -k;
        if (shift <= -n / 2) shift += n;
        return { period: p, shift };
      }
    }
  }
  return null;
}

/** All windows of length 14 that occur in the ether, at any time and position. */
const ETHER_WINDOWS: Set<string> = (() => {
  const set = new Set<string>();
  let row: Uint8Array = toRow(RULE110_ETHER.repeat(4));
  for (let t = 0; t < 7; t++) {
    const s = Array.from(row).join('');
    for (let i = 0; i < 14; i++) set.add(s.slice(i, i + 14));
    row = stepECA(row, 110, 'wrap');
  }
  return set;
})();

/**
 * Mark the cells that are not part of the ether: a cell counts as ether if the 14-cell window
 * centred on it (from 7 cells to its left) is a window of the ether, and as part of a glider
 * otherwise. Rows are rings.
 */
export function etherMask(row: Uint8Array): Uint8Array {
  const n = row.length;
  const mask = new Uint8Array(n).fill(1);
  if (n < 14) return mask;
  let s = '';
  for (let k = 0; k < 14; k++) s += row[(k - 7 + n) % n];
  for (let i = 0; i < n; i++) {
    if (ETHER_WINDOWS.has(s)) mask[i] = 0;
    s = s.slice(1) + row[(i + 7) % n];
  }
  return mask;
}

/** Runs of non-ether cells around the ring (a crude count of the gliders present). */
export function countDefects(row: Uint8Array): number {
  const m = etherMask(row);
  const n = m.length;
  if (m.every((x) => x === 1)) return 1;
  let runs = 0;
  for (let i = 0; i < n; i++) if (m[i] && !m[(i - 1 + n) % n]) runs++;
  return runs;
}

/**
 * Widen a ring by `copies` periods of ether, inserted where the row is ether for at least two
 * spatial periods (so the insertion is seamless); returns the row unchanged if there is no such
 * place. The glider is unaffected: the new ring evolves the same way with more room.
 */
export function widen(row: Uint8Array, copies: number): Uint8Array {
  const n = row.length;
  if (copies <= 0) return row;
  const m = etherMask(row);
  for (let i = 0; i < n; i++) {
    let ok = true;
    for (let j = 0; j < 28 && ok; j++) if (m[(i + j) % n]) ok = false;
    for (let j = 0; j < 14 && ok; j++) if (row[(i + j) % n] !== row[(i + j + 14) % n]) ok = false;
    if (!ok) continue;
    const chunk = Array.from({ length: 14 }, (_, j) => row[(i + j) % n]);
    const out: number[] = [];
    for (let j = 0; j < n; j++) {
      const k = (i + j) % n;
      if (j === 0) for (let c = 0; c < copies; c++) out.push(...chunk);
      out.push(row[k]);
    }
    return Uint8Array.from(out);
  }
  return row;
}
