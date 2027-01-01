import { doublings, grainsOn, heapHeight, heapRadius, SQUARES, type RuleId } from '@/lib/functions/grains';

/** One square of the chessboard is this wide, in metres */
export const SQUARE = 0.055;
export const BOARD_HALF = 4 * SQUARE;
/** The terrace is this far below the top of the board, and reaches this far around it */
export const FLOOR = -0.035;
export const TERRACE = 4.4;

/** Where the heaps of the doubling rule stand from square 10 on: metres to the right of the board, and away from us */
const ROAD: [number, number][] = [
  [0.33, 0.02], [0.37, 0.12], [0.37, 0.24], [0.30, 0.38], [0.16, 0.50], [-0.03, 0.61], [-0.28, 0.73], [-0.60, 0.91], [-0.95, 1.19], [-1.24, 1.64],
  [-1.27, 2.28], [-0.88, 3.05], [-0.10, 3.78], [1.45, 5.35], [2.65, 6.3], [4.1, 8.7], [5.0, 12], [4.8, 16.5], [3.0, 22], [-0.5, 28.5], [-6, 36], [-13.5, 46],
  [-22, 62], [-29, 85], [-32, 118], [-28, 165], [-12, 225], [16, 300], [60, 390], [118, 510], [180, 680], [225, 920], [225, 1240], [160, 1640], [10, 2120],
  [-240, 2680], [-590, 3350], [-1020, 4200], [-1450, 5300], [-1750, 6650], [-1700, 8200], [-1200, 9800], [-250, 11300], [1150, 12600], [3000, 13700],
  [5300, 14500], [8100, 15400], [11300, 16900], [14700, 19400], [17700, 23800], [17400, 31000], [8700, 38000], [-2800, 38700], [-9700, 28000], [5600, 25300],
];
/** Steps down to the plain: gently curved, so that from the board every tenfold distance lies a little nearer the horizon */
export function groundAt(x: number, far: number): number {
  const d = Math.min(36_000, Math.max(0, Math.hypot(x, far) - TERRACE));
  return FLOOR - 0.35 * Math.min(1, d / 1.5) - d * (0.075 - 0.0072 * Math.log(1 + d / 3));
}
export const PLAIN = groundAt(40_000, 0);

/** The road as an unbroken curve: whole numbers are the places above */
function road(t: number): [number, number] {
  const at = Math.min(ROAD.length - 1, Math.max(0, t - 10));
  const i = Math.min(ROAD.length - 2, Math.floor(at));
  const [a, b] = [ROAD[i], ROAD[i + 1]];
  const f = at - i;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

export interface Heap { x: number; y: number; z: number; r: number; h: number; grains: bigint; onBoard: boolean; drawn: boolean }

/** The squares run along the first row, back along the second, and so on */
function boardSquare(n: number): [number, number] {
  const [row, k] = [Math.floor((n - 1) / 8), (n - 1) % 8];
  return [((row % 2 ? 7 - k : k) - 3.5) * SQUARE, (row - 3.5) * SQUARE];
}

/**
 * Every heap at its true size. A heap stays on the board while it fits on its square. From the first that does not, all
 * stand along the road, each where the doubling rule would put a heap of that size, or further on if that place is taken.
 */
export function layOut(rule: RuleId): Heap[] {
  const heaps: Heap[] = [];
  let t = 10;
  let leaving = false;
  for (let n = 1; n <= SQUARES; n++) {
    const grains = grainsOn(rule, n);
    const [r, h] = [heapRadius(grains), heapHeight(grains)];
    leaving ||= r > SQUARE / 2;
    if (!leaving) {
      const [x, far] = boardSquare(n);
      heaps.push({ x, y: 0, z: -far, r, h, grains, onBoard: true, drawn: true });
      continue;
    }
    t = Math.max(t, doublings(grains) + 1);
    const clear = ([x, far]: [number, number]) => heaps.every((o) => o.onBoard || !o.drawn || Math.hypot(o.x - x, o.z + far) >= 1.08 * (o.r + r))
      && Math.max(Math.abs(x), Math.abs(far)) > BOARD_HALF + 0.035 + r;
    while (t < SQUARES && !clear(road(t))) t += 0.02;
    const [x, far] = road(t);
    const drawn = doublings(grains) <= SQUARES - 1;
    const d = Math.hypot(x, far);
    const near = Math.max(0, 1 - (1.1 * r) / d);
    heaps.push({ x, y: groundAt(x * near, far * near) + 0.03 * Math.min(r, 90) + 0.002, z: -far, r, h, grains, onBoard: false, drawn });
  }
  return heaps;
}

/** The same counts by how many doublings they hold: 64 columns in a row, each as high as its logarithm */
const PER_DOUBLING = 0.024;
export const evenHeight = (grains: bigint) => 0.004 + PER_DOUBLING * doublings(grains);
export function layEven(rule: RuleId, step: number): Heap[] {
  return Array.from({ length: SQUARES }, (_, i) => {
    const grains = grainsOn(rule, i + 1);
    return { x: (i - 31.5) * step, y: FLOOR + 0.008, z: -1.35, r: step * 0.46, h: evenHeight(grains), grains, onBoard: false, drawn: true };
  });
}

/** What adding 1,000 grains each time puts on square 64, beside the board for comparison */
export function rivalHeap(thin: boolean): Heap {
  const grains = grainsOn('add', SQUARES);
  return { x: thin ? -0.26 : -0.45, y: FLOOR + 0.012, z: thin ? -0.42 : -0.10, r: heapRadius(grains), h: heapHeight(grains), grains, onBoard: false, drawn: true };
}
