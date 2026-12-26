/**
 * Rules on blocks of 2 × 2 cells (Toffoli and Margolus 1987). The blocks shift by one cell each way on every other step.
 * A rule that sends the 16 blocks to 16 different blocks can be run backwards exactly.
 *
 * Bits of a block: 1 top left, 2 top right, 4 bottom left, 8 bottom right.
 */
export interface BlockRule {
  id: string;
  name: string;
  to: readonly number[];
}
const turnHalf = (b: number) => ((b & 1) << 3) | ((b & 2) << 1) | ((b & 4) >> 1) | ((b & 8) >> 3);
const live = (b: number) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1) + ((b >> 3) & 1);
const rule = (id: string, name: string, f: (b: number) => number): BlockRule => ({ id, name, to: Array.from({ length: 16 }, (_, b) => f(b)) });
export const BLOCK_RULES = {
  /** Single particles cross to the opposite corner; two that face each other leave by the other corners. */
  gas: rule('gas', 'Bouncing gas', (b) => (b === 6 ? 9 : b === 9 ? 6 : turnHalf(b))),
  /** Margolus 1984: as above, but everything except these two cases stays put. */
  billiard: rule('billiard', 'Billiard balls', (b) => (live(b) === 1 ? turnHalf(b) : b === 6 ? 9 : b === 9 ? 6 : b)),
  /** Toffoli and Margolus: flip everything unless exactly two are on, and turn a block of three round. */
  critters: rule('critters', 'Critters', (b) => (live(b) === 2 ? b : live(b) === 3 ? turnHalf(15 - b) : 15 - b)),
  tron: rule('tron', 'Tron', (b) => (b === 0 || b === 15 ? 15 - b : b)),
} as const;
export type BlockRuleId = keyof typeof BLOCK_RULES;

export const canGoBack = (r: Pick<BlockRule, 'to'>): boolean => new Set(r.to).size === 16;
export function inverse(r: BlockRule): BlockRule {
  const to = new Array<number>(16).fill(0);
  r.to.forEach((v, b) => (to[v] = b));
  return { id: `${r.id}-back`, name: `${r.name} backwards`, to };
}

export interface BlockGrid {
  /** Both even. */
  width: number;
  height: number;
  cells: Uint8Array;
  /** Steps taken; the blocks start at even cells on even steps. */
  step: number;
}
export const newBlockGrid = (width: number, height: number): BlockGrid => ({ width, height, cells: new Uint8Array(width * height), step: 0 });
function pass(g: BlockGrid, to: readonly number[], odd: number): void {
  const { width: w, height: h, cells: c } = g;
  for (let y = odd; y < h + odd; y += 2) {
    const r0 = (y % h) * w;
    const r1 = ((y + 1) % h) * w;
    for (let x = odd; x < w + odd; x += 2) {
      const [a, b] = [x % w, (x + 1) % w];
      const v = to[c[r0 + a] | (c[r0 + b] << 1) | (c[r1 + a] << 2) | (c[r1 + b] << 3)];
      c[r0 + a] = v & 1;
      c[r0 + b] = (v >> 1) & 1;
      c[r1 + a] = (v >> 2) & 1;
      c[r1 + b] = v >> 3;
    }
  }
}
/** One step, on a grid whose edges are joined. */
export function stepBlocks(g: BlockGrid, r: BlockRule): void {
  pass(g, r.to, ((g.step % 2) + 2) % 2);
  g.step++;
}
/** Undoes one step. */
export function unstepBlocks(g: BlockGrid, back: BlockRule): void {
  g.step--;
  pass(g, back.to, ((g.step % 2) + 2) % 2);
}

/* A gate made of colliding balls, after Fredkin and Toffoli (1982) and Margolus (1984). */

export const GATE_STEPS = 40;
const GATE_WIDE = 56;
const GATE_HIGH = 56;
/** The four ways out after GATE_STEPS steps, and the two cells a ball covers there. Two are used only when both balls came in. */
export const GATE_EXITS: readonly { id: 'highOuter' | 'highInner' | 'lowInner' | 'lowOuter'; says: string; cells: readonly (readonly [number, number])[] }[] = [
  { id: 'highOuter', says: 'B and not A', cells: [[42, 7], [40, 9]] },
  { id: 'highInner', says: 'A and B', cells: [[40, 7], [38, 9]] },
  { id: 'lowInner', says: 'A and B', cells: [[38, 46], [40, 48]] },
  { id: 'lowOuter', says: 'A and not B', cells: [[40, 46], [42, 48]] },
];
/** A ball is two cells, one behind the other on a diagonal. A comes from the upper left, B from the lower left; if both come, they bounce. */
export function ballGate(a: boolean, b: boolean): BlockGrid {
  const grid = newBlockGrid(GATE_WIDE, GATE_HIGH);
  const put = (x: number, y: number) => (grid.cells[y * GATE_WIDE + x] = 1);
  if (a) {
    put(0, 6);
    put(2, 8);
  }
  if (b) {
    put(0, 49);
    put(2, 47);
  }
  return grid;
}
/** Which ways out hold a ball now. */
export const gateReads = (g: BlockGrid) => GATE_EXITS.map((e) => e.cells.every(([x, y]) => g.cells[y * g.width + x]));
