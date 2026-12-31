import { LOTS } from '@/lib/auctions-and-market-design/flower-hall';
import { KINDS, paintOf } from './petals';
import type { Tulip } from './tulips';

/** The shape of a bed */
const COLUMNS = 18;
const ACROSS = 0.70;
const ALONG = 0.72;
export const FRONT = 7.4;
const ROWS = Math.ceil(LOTS / COLUMNS);
export const BACK = FRONT - ROWS * ALONG - 0.6;
export const WIDTH = COLUMNS * ACROSS + 0.3;
/** Height of the soil, and of the middle of a flower sold for nothing and for 100 */
export const SOIL = 0.72;
const LOWEST = 1.45;
const TALLEST = 4.35;
export const heightOf = (price: number) => LOWEST + (TALLEST - LOWEST) * price;
/** Flowers that have not been sold yet are buds, all at one low height */
const WAITING = 1.42;

const jitter = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** What grows in each bed, from one end of a round to the other, and how much of it: reds on the left, violets on the right. More than half is of one quiet colour. */
const GROWN: [keyof typeof KINDS, number][][] = [
  [['deepRed', 0.20], ['crimsonFlame', 0.15], ['rose', 0.16], ['ivory', 0.13], ['apricot', 0.17], ['scarletFlame', 0.11], ['deepRed', 0.08]],
  [['lilac', 0.17], ['violetFlame', 0.13], ['dusk', 0.13], ['plum', 0.15], ['nearlyBlack', 0.08], ['strawFlame', 0.08], ['ivory', 0.12], ['lilac', 0.14]],
];
/** Length of a round */
const ROUND = 25;

/** Kinds stand together in broad slanting drifts with uneven borders */
function kindAt(bed: number, x: number, z: number, i: number): number {
  const along = -z + 0.42 * Math.abs(x) + 1.5 * Math.sin(x * 0.42 + 1) + 1.1 * Math.sin(z * 0.5 + x * 0.3) + (jitter(i, 3) - 0.5) * 0.9;
  let place = along / ROUND + (bed ? 0.21 : 0.10) + (jitter(i, 4) > 0.985 ? 0.4 : 0);
  place -= Math.floor(place);
  for (const [kind, share] of GROWN[bed]) {
    if (place < share) return paintOf(kind);
    place -= share;
  }
  return paintOf(GROWN[bed][0][0]);
}

export interface Stem extends Tulip {
  column: number;
  row: number;
  /** 0 while it waits, 1 once it is sold and open */
  sold: number;
  full: number;
}

function dress(t: Tulip, kind: number, i: number) {
  t.paint = kind;
  t.ruffle = jitter(i, 5) > 0.92 ? 0.4 + 0.4 * jitter(i, 6) : 0.12 * jitter(i, 6);
  t.point = jitter(i, 7) > 0.92 ? 0.55 : 0.2 * jitter(i, 8);
}

/** One bed, its flowers in the order in which they are sold: from the middle of the bed's front outwards. `aisle` is how far the bed is from the middle. */
export function layBed(bed: number, aisle: number): Stem[] {
  const side = bed ? 1 : -1;
  const stems: Stem[] = [];
  for (let row = 0; row < ROWS; row++) for (let column = 0; column < COLUMNS; column++) {
    const i = row * COLUMNS + column + bed * 5000;
    const x = side * (aisle + 0.36 + column * ACROSS + (jitter(i, 1) - 0.5) * 0.30 + (row % 2 ? 0.17 : -0.17));
    const z = FRONT - 0.4 - row * ALONG + (jitter(i, 2) - 0.5) * 0.30;
    const t: Stem = {
      x, z, foot: SOIL, head: WAITING, turn: jitter(i, 10) * 6.283, open: 0, size: 0.90 + 0.24 * jitter(i, 11), seed: jitter(i, 12), paint: 0, ruffle: 0, point: 0,
      leanX: (jitter(i, 13) - 0.5) * 0.5 - (column < 1 ? side * 0.10 : 0), leanZ: (jitter(i, 14) - 0.5) * 0.5 + 0.06, crowd: 0, bright: 1,
      column, row, sold: 0, full: 0.12 + 0.50 * jitter(i, 15) ** 1.4,
    };
    dress(t, kindAt(bed, x, z, i), i);
    stems.push(t);
  }
  const order = (t: Stem) => Math.hypot((t.column - 3) * 0.8, (t.z + 3) * 0.55) + jitter(t.row * 31 + t.column, 20) * 4;
  return stems.sort((a, b) => order(a) - order(b)).slice(0, LOTS);
}

/** Lets every flower move towards the height of its price, and tells each how high its neighbours stand */
export function tend(stems: Stem[], price: (i: number) => number, sold: number, ease: number) {
  const now = ease < 1 ? ease : 1;
  for (let i = 0; i < stems.length; i++) {
    const t = stems[i];
    const goal = i < sold ? 1 : 0;
    t.sold += Math.sign(goal - t.sold) * Math.min(Math.abs(goal - t.sold), ease < 1 ? ease * 0.35 : 1);
    const s = t.sold * t.sold * (3 - 2 * t.sold);
    t.head += (WAITING + (heightOf(price(i)) - WAITING) * s - t.head) * now;
    t.open = t.full * s;
  }
}

/** A map of how high the flowers stand, a cell for each place in the bed */
export function shade(stems: Stem[], field: Float32Array) {
  field.fill(0);
  for (const t of stems) field[t.row * COLUMNS + t.column] = t.head;
  for (const t of stems) {
    let sum = 0;
    for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) {
      if (!r && !c) continue;
      const [row, column] = [t.row + r, t.column + c];
      // Beside the aisle there is nothing in the way of the light
      sum += row < 0 || row >= ROWS || column < 0 || column >= COLUMNS ? 0.6 : field[row * COLUMNS + column];
    }
    t.crowd = sum / 8;
  }
}
export const CELLS = ROWS * COLUMNS;
