import { sortOut } from './gliders';
import { PARTS } from './parts';
import { bounds, moved, readPattern, turned, type Cells, type Turn } from './rle';
import { Tiles } from './tiles';

type Shape = [number, number][];

/** Side of the square of the plane that is kept, and how far from its middle cells are kept */
export const SIDE = 160;
const RIM = 78;
/** Crowding is measured over a square this many cells to each side */
const NEAR = 4;

/** What is remembered of one generation: which cells of the square lived, and for how long they had */
interface Layer {
  /** Column and row of every living cell, in pairs */
  cells: number[];
  /** Two bytes for every square: generations lived so far (255 for that many or more), and how crowded it is around */
  looks: Uint8Array;
}

/** A Game of Life on an endless plane that hands over each generation, ready to be stacked on the ones before it */
export class History {
  private life: Tiles;
  private ages = new Uint8Array(SIDE * SIDE);
  private calmFor = 0;
  private seen: number[] = [];
  constructor(seed: Cells) {
    this.life = new Tiles(seed);
    this.grow();
  }
  /** The present generation */
  layer(): Layer {
    const { ages } = this;
    const cells: number[] = [];
    const looks = new Uint8Array(SIDE * SIDE * 2);
    // Sums over rows and columns make the crowding quick to find
    const sums = new Uint32Array((SIDE + 1) * (SIDE + 1));
    for (let y = 0; y < SIDE; y++) for (let x = 0, row = 0; x < SIDE; x++) {
      const age = ages[y * SIDE + x];
      if (age) { cells.push(x, y); row++; }
      looks[2 * (y * SIDE + x)] = age;
      sums[(y + 1) * (SIDE + 1) + x + 1] = sums[y * (SIDE + 1) + x + 1] + row;
    }
    for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
      const [l, r, t, b] = [Math.max(0, x - NEAR), Math.min(SIDE, x + NEAR + 1), Math.max(0, y - NEAR) * (SIDE + 1), Math.min(SIDE, y + NEAR + 1) * (SIDE + 1)];
      looks[2 * (y * SIDE + x) + 1] = Math.min(255, (255 * (sums[b + r] - sums[b + l] - sums[t + r] + sums[t + l])) / (2 * NEAR + 1) ** 2);
    }
    return { cells, looks };
  }
  step() {
    this.life.step();
    this.grow();
    // The common oscillators have periods that divide 6. Gliders that fly off do not change the count.
    const n = this.life.population;
    this.seen.push(n);
    this.calmFor = this.seen.length > 6 && this.seen.shift() === n ? this.calmFor + 1 : 0;
  }
  /** Nothing new has happened for a while: what is left stands still, blinks or flies away */
  get settled() { return this.calmFor > 60; }
  /** Put a shape on the plane, on top of whatever is there */
  add(shape: Cells) {
    for (const [x, y] of shape) this.life.set(x, y, true);
    this.calmFor = 0;
    this.grow(0);
  }
  /** Where the middle of the pattern is, and how far from there nine in ten of its cells reach. A few gliders flying off do not count. */
  extent(): { x: number; y: number; reach: number } {
    const all: Shape = [];
    this.ages.forEach((age, i) => { if (age) all.push([(i % SIDE) - SIDE / 2, Math.floor(i / SIDE) - SIDE / 2]); });
    if (!all.length) return { x: 0, y: 0, reach: 0 };
    const { rest } = sortOut(all);
    const at = rest.length > all.length * 0.7 ? rest : all;
    const middle = (axis: 0 | 1) => at.reduce((sum, p) => sum + p[axis] + 0.5, 0) / at.length;
    const [x, y] = [middle(0), middle(1)];
    const far = at.map((p) => Math.hypot(p[0] + 0.5 - x, p[1] + 0.5 - y)).sort((p, q) => p - q);
    return { x, y, reach: far[Math.floor(far.length * 0.9)] };
  }
  private grow(by = 1) {
    const { ages, life } = this;
    for (let i = 0; i < ages.length; i++) {
      const [x, y] = [(i % SIDE) - SIDE / 2, Math.floor(i / SIDE) - SIDE / 2];
      const here = life.get(x, y) && Math.hypot(x, y) < RIM;
      ages[i] = here ? Math.min(255, Math.max(1, ages[i] + by)) : 0;
    }
  }
}

const shape = (rle: string): Shape => readPattern(rle).cells;
/** A shape moved so that its middle is at (0, 0) */
const centred = (cells: Cells): Shape => {
  const b = bounds(cells)!;
  return moved(cells, -Math.floor((b.x0 + b.x1 + 1) / 2), -Math.floor((b.y0 + b.y1 + 1) / 2));
};
/** Four copies of a shape, each a quarter turn on from the last */
const four = (cells: Cells): Shape => ([0, 1, 2, 3] as Turn[]).flatMap((t) => turned(cells, t));
/** Every cell with its copies in the eight turns and flips about the cell at (0, 0) */
const eight = (cells: Cells): Shape => {
  const all = new Map(([0, 1, 2, 3, 4, 5, 6, 7] as Turn[]).flatMap((t) => turned(cells, t)).map(([x, y]) => [`${x + 0},${y + 0}`, [x + 0, y + 0] as [number, number]]));
  return [...all.values()];
};

/** The starts that the room goes through. The two with names are described on the module's own pages; the symmetric ones were found by trying random starts. */
export const SEEDS = {
  /** Thirty-three cells, the same in all eight turns and flips */
  rose: eight([[0, 0], [2, 1], [3, 3], [4, 2], [4, 4], [5, 4]]),
  /** Four Gosper guns in a ring, firing outwards */
  guns: four(moved(shape(PARTS.gosper.rle), -10, 14)),
  /** Twenty-nine cells, the same after every quarter turn */
  wheel: four([[0, 4], [1, 4], [3, 0], [4, 1], [4, 2], [5, 2], [5, 4]]).concat([[0, 0]]),
  pentomino: centred(shape('b2o$2o$bo!')),
} satisfies Record<string, Shape>;

/** What can be dropped on the board. Those that travel set off down and to the right. */
const DROPS = {
  glider: shape('bo$2bo$3o!'), pentomino: shape('b2o$2o$bo!'), blinker: shape('3o!'), block: shape('2o$2o!'),
};
export type Drop = keyof typeof DROPS;
/** The shape at a place on the board. A glider is turned to fly towards the middle, or nearly. */
export function dropped(what: Drop, x: number, y: number): Shape {
  const turn: Turn = what !== 'glider' ? 0 : x < 0 ? (y < 0 ? 0 : 3) : y < 0 ? 1 : 2;
  return moved(centred(turned(DROPS[what], turn)), x, y);
}
