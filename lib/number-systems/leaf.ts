import type { Gauss } from './bases';

/**
 * Counting on a flat sheet. Each row of digits is a whole-number place x + yi, and the places of a row are worth 1, b, b², …
 * The sheet is the lesson's: 1 points right, i points up, and multiplying by i is a quarter turn to the left.
 */
export type SheetBase = 'two' | 'minustwo' | 'dragon' | 'five';
interface Rule { b: Gauss; digits: number }
/** Base 2 and −2 stay on the line of ordinary numbers. i − 1 uses the digits 0 and 1, and i − 2 the digits 0 to 4. */
export const RULES: Record<SheetBase, Rule> = {
  two: { b: [2, 0], digits: 2 },
  minustwo: { b: [-2, 0], digits: 2 },
  dragon: { b: [-1, 1], digits: 2 },
  five: { b: [-2, 1], digits: 5 },
};

/** What a 1 in each place is worth: bᵏ */
export function placeWorth(base: SheetBase, k: number): Gauss {
  const [p, q] = RULES[base].b;
  let [x, y] = [1, 0];
  for (let i = 0; i < k; i++) [x, y] = [x * p - y * q, x * q + y * p];
  // 0 − 0 rather than −0
  return [x + 0, y + 0];
}

/** The digits of a counting number, lowest first */
export function rowOf(base: SheetBase, n: number): number[] {
  const { digits } = RULES[base];
  const row: number[] = [];
  for (let v = n; v > 0; v = Math.floor(v / digits)) row.push(v % digits);
  return row.length ? row : [0];
}

/** Where the leaf of the nth row of digits lies */
export function leafPlace(base: SheetBase, n: number): Gauss {
  const { b: [p, q], digits } = RULES[base];
  let [x, y, a, c] = [0, 0, 1, 0];
  for (let v = n; v > 0; v = Math.floor(v / digits)) {
    const d = v % digits;
    x += d * a;
    y += d * c;
    [a, c] = [a * p - c * q, a * q + c * p];
  }
  return [x + 0, y + 0];
}

/** Which number lies at a place, or −1 if its row would be longer than `longest` digits or never end */
export function leafAt(base: SheetBase, x: number, y: number, longest = 30): number {
  const { b: [p, q], digits } = RULES[base];
  const norm = p * p + q * q;
  let [a, c, n, unit] = [x, y, 0, 1];
  for (let k = 0; k < longest; k++) {
    if (a === 0 && c === 0) return n;
    // The last digit is the only one that leaves something divisible by b
    let d = 0;
    while (d < digits && (((a - d) * p + c * q) % norm !== 0 || (c * p - (a - d) * q) % norm !== 0)) d++;
    if (d === digits) return -1;
    n += d * unit;
    unit *= digits;
    a -= d;
    [a, c] = [(a * p + c * q) / norm, (c * p - a * q) / norm];
  }
  return a === 0 && c === 0 ? n : -1;
}

/** A window of the sheet, `cols` by `rows` places with its lower left place at (x0, y0): the number at each, or −1 */
export function surveySheet(base: SheetBase, x0: number, y0: number, cols: number, rows: number): Int32Array {
  const longest = { two: 20, minustwo: 20, dragon: 24, five: 11 }[base];
  return Int32Array.from({ length: cols * rows }, (_, k) => leafAt(base, x0 + (k % cols), y0 + Math.floor(k / cols), longest));
}

/** The smallest box round the places of all rows of at most k digits: left, right, bottom, top */
export function extent(base: SheetBase, k: number): [number, number, number, number] {
  const { digits } = RULES[base];
  const box: [number, number, number, number] = [0, 0, 0, 0];
  // Each place pushes each side as far as its worth allows
  for (let i = 0; i < k; i++) {
    const [x, y] = placeWorth(base, i);
    box[0] += (digits - 1) * Math.min(x, 0);
    box[1] += (digits - 1) * Math.max(x, 0);
    box[2] += (digits - 1) * Math.min(y, 0);
    box[3] += (digits - 1) * Math.max(y, 0);
  }
  return box;
}

/**
 * One of five colours for each whole copy of a shape, so that copies that touch differ and colour 0 stays for copies
 * far from the first. Copy number m is the one whose rows all begin with the digits of m.
 */
export function copyColour(base: SheetBase, m: number): number {
  const [x, y] = leafPlace(base, m);
  return (((x + 2 * y) % 5) + 5) % 5;
}
