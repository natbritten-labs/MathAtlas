import { asGlider, clusters } from './gliders';
import { mulberry } from './random';
import { readPattern, turned, type Turn } from './rle';
import { Tiles } from './tiles';

/** What is commonly left over when a random patch has burnt out, in the names Life players use. */
const COMMON: readonly [string, string][] = [
  ['Block', '2o$2o!'],
  ['Blinker', '3o!'],
  ['Beehive', 'b2o$o2bo$b2o!'],
  ['Loaf', 'b2o$o2bo$bobo$2bo!'],
  ['Boat', '2o$obo$bo!'],
  ['Tub', 'bo$obo$bo!'],
  ['Pond', 'b2o$o2bo$o2bo$b2o!'],
  ['Ship', '2o$obo$b2o!'],
  ['Long boat', '2o$obo$bobo$2bo!'],
  ['Toad', 'b3o$3o!'],
  ['Beacon', '2o$2o$2b2o$2b2o!'],
  ['Beacon', '2o$o$3bo$2b2o!'],
  ['Toad', '2bo$o2bo$o2bo$bo!'],
  ['Barge', 'bo$obo$bobo$2bo!'],
  ['Mango', 'b2o$o2bo$bo2bo$2b2o!'],
  ['Eater', '2o$obo$2bo$2b2o!'],
  ['Aircraft carrier', '2o$o2bo$2b2o!'],
  ['Snake', '2obo$ob2o!'],
  ['Long barge', 'bo$obo$bobo$2bobo$3bo!'],
];
type Cell = [number, number];
const text = (cells: readonly Cell[]) => {
  const x0 = Math.min(...cells.map((c) => c[0]));
  const y0 = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => `${x - x0},${y - y0}`).sort().join(' ');
};
/** The same for a shape however it is turned or mirrored. */
export const shapeKey = (cells: readonly Cell[]): string => Array.from({ length: 8 }, (_, t) => text(turned(cells as Cell[], t as Turn))).sort()[0];
let names: Map<string, string> | null = null;
export function nameOf(cells: readonly Cell[]): string {
  names ??= new Map(COMMON.map(([name, rle]) => [shapeKey(readPattern(rle).cells as Cell[]), name]));
  if (asGlider(cells as Cell[])) return 'Glider';
  return names.get(shapeKey(cells)) ?? 'Something else';
}

export interface Ash {
  /** Generation from which the population repeats with period 1, 2 or 3 while gliders fly off, or null if it had not by the limit. */
  settled: number | null;
  things: Record<string, number>;
  life: Tiles;
}
/** A random patch, `size` on a side, with each cell live with probability one half. */
export const soup = (size: number, seed: number): Cell[] => {
  const random = mulberry(seed);
  const out: Cell[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (random() < 0.5) out.push([x, y]);
  return out;
};
/** Runs a patch on an unbounded board until its population repeats, then names what is left. It stops for breath after every 12 generations, so that a page can spread a long run over many frames. */
export function* burning(cells: readonly Cell[], limit = 8000): Generator<undefined, Ash> {
  const life = new Tiles(cells as Cell[]);
  // Six is a multiple of the common periods. Five equal readings in a row, spread over 60 generations, count as settled.
  let same = 0;
  let last = -1;
  let settled: number | null = null;
  while (life.generation < limit) {
    life.step(12);
    same = life.population === last ? same + 1 : 0;
    last = life.population;
    if (same >= 5) {
      settled = life.generation - 60;
      break;
    }
    yield;
  }
  const things: Record<string, number> = {};
  for (const c of clusters(life.cells())) {
    const name = nameOf(c as Cell[]);
    things[name] = (things[name] ?? 0) + 1;
  }
  return { settled, things, life };
}
/** The same in one go. */
export function burnOut(cells: readonly Cell[], limit = 8000): Ash {
  const run = burning(cells, limit);
  for (;;) {
    const r = run.next();
    if (r.done) return r.value;
  }
}
