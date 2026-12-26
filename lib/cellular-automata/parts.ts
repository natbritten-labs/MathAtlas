import { gliderCells, HEADINGS, later, sortOut, track, type Glider, type Heading } from './gliders';
import { moved, readPattern, turned, type Turn } from './rle';
import { Tiles } from './tiles';

/** Glider parts, with who found them. Each is checked by running it, in the tests and when a layout is made. */
export const PARTS = {
  gosper: { name: 'Gosper gun', rle: '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!', period: 30, by: 'Bill Gosper, 1970' },
  simkin: { name: 'Simkin gun', rle: '2o5b2o$2o5b2o2$4b2o$4b2o5$22b2ob2o$21bo5bo$21bo6bo2b2o$21b3o3bo3b2o$26bo5$24bob2o$24b2obo!', period: 120, by: 'Michael Simkin, 2015' },
  snark: { name: 'Snark', rle: '9b2o$8bobo$2b2o4bo$o2bo2b2ob4o$2obobobobo2bo$3bobobobo$3bobob2o$4bo2$17b2o$8b2o7bo$8b2o5bobo$15b2o7$5b2o$6bo$3b3o$3bo!', period: 1, by: 'Mike Playle, 2013' },
  eater: { name: 'eater', rle: '2o$o$b3o$3bo!', period: 1, by: 'Bill Gosper, 1971' },
} as const;
export type Shape = [number, number][];
const cellsOf = (id: keyof typeof PARTS): Shape => readPattern(PARTS[id].rle).cells;

/** A glider’s path: its heading, its diagonal, and when it passes the middle of the board. See `track`. */
export interface Path {
  heading: Heading;
  /** x − y for headings 0 and 2, x + y for headings 1 and 3. */
  lane: number;
  at: number;
}
const falling = (h: Heading) => h === 0 || h === 2;
export const pathOf = (g: Glider, generation: number): Path => ({ heading: g.heading, ...track(g, generation) });

/** The glider on a path, as it is at a given generation. */
export function gliderOn(path: Path, generation: number): Glider {
  const [dx] = HEADINGS[path.heading];
  return later({ heading: path.heading, x: path.lane, y: 0, phase: 0 }, generation - path.at - 2 * path.lane * dx);
}
const slid = (p: Path, tx: number, ty: number): Path => {
  const [dx, dy] = HEADINGS[p.heading];
  return { heading: p.heading, lane: p.lane + (falling(p.heading) ? tx - ty : tx + ty), at: p.at - 2 * (tx * dx + ty * dy) };
};

interface Mirror {
  turn: Turn;
  into: Path;
  out: Path;
}
let mirrors: Map<string, Mirror> | null = null;
/** The Snark in its eight positions: one for every way in and every quarter turn. */
function snarks(): Map<string, Mirror> {
  if (mirrors) return mirrors;
  mirrors = new Map();
  const incoming = gliderCells(gliderOn({ heading: 2, lane: -7, at: 190 }, 0));
  for (let t = 0; t < 8; t++) {
    const turn = t as Turn;
    const cells = turned(cellsOf('snark'), turn);
    const glider = turned(incoming, turn);
    const life = new Tiles([...cells, ...glider]);
    life.step(300);
    const [into] = sortOut(glider).gliders;
    const [out] = sortOut(life.cells()).gliders;
    mirrors.set(`${into.heading}${out.heading}`, { turn, into: pathOf(into, 0), out: pathOf(out, 300) });
  }
  return mirrors;
}

/** Where a Snark must stand to turn a path to a new heading and lane, and the path that leaves it. Null if the lanes do not fit the grid. */
export function snarkFor(path: Path, heading: Heading, lane: number): { cells: Shape; out: Path; x: number; y: number } | null {
  const m = snarks().get(`${path.heading}${heading}`);
  if (!m) return null;
  const [first, second] = [path.lane - m.into.lane, lane - m.out.lane];
  const [minus, plus] = falling(path.heading) ? [first, second] : [second, first];
  if ((minus + plus) & 1) return null;
  const [tx, ty] = [(plus + minus) / 2, (plus - minus) / 2];
  const out = slid(m.out, tx, ty);
  return { cells: moved(turned(cellsOf('snark'), m.turn), tx, ty), out: { ...out, at: out.at + path.at - slid(m.into, tx, ty).at }, x: tx, y: ty };
}

let eaters: Map<Heading, { turn: Turn; dx: number; dy: number }> | null = null;
/** An eater on a glider’s lane, standing about where its other coordinate (x + y for falling lanes, x − y for rising ones) is `where`. */
export function eaterFor(heading: Heading, lane: number, where: number): Shape {
  if (!eaters) {
    eaters = new Map();
    for (let h = 0; h < 4; h++) {
      const glider = gliderCells({ heading: h as Heading, x: 0, y: 0, phase: 0 });
      const [dx, dy] = HEADINGS[h];
      search: for (let t = 0; t < 8; t++) {
        const turn = t as Turn;
        for (let k = 6; k < 8; k++) {
          for (let side = -5; side <= 5; side++) {
            const [ex, ey] = [k * dx + side, k * dy];
            const eater = moved(turned(cellsOf('eater'), turn), ex, ey);
            const life = new Tiles([...eater, ...glider]);
            life.step(60);
            const left = life.cells();
            if (left.length === 7 && eater.every(([x, y]) => life.get(x, y))) {
              eaters.set(h as Heading, { turn, dx: ex, dy: ey });
              break search;
            }
          }
        }
      }
    }
  }
  const e = eaters.get(heading)!;
  // The point of the lane nearest to `where`.
  const w = where + ((where + lane) & 1);
  const [x, y] = falling(heading) ? [(w + lane) / 2, (w - lane) / 2] : [(lane + w) / 2, (lane - w) / 2];
  return moved(turned(cellsOf('eater'), e.turn), x + e.dx, y + e.dy);
}

const kept = new Map<string, unknown>();
/** Works something out once. Neither a gun’s first glider nor its clock depends on where it stands. */
function once<T>(key: string, make: () => T): T {
  if (!kept.has(key)) kept.set(key, make());
  return kept.get(key) as T;
}
/**
 * A gun whose gliders follow a path, ready to fire. Its middle stands about where the lane’s other coordinate is
 * `where` (as for eaters); `flip` picks the other of its two mirror images. Its clock is set by running it for a while.
 */
export function gunFor(kind: 'gosper' | 'simkin', path: Path, where: number, flip = false): Shape {
  const { period } = PARTS[kind];
  const base = cellsOf(kind);
  for (let t = flip ? 4 : 0; t < (flip ? 8 : 4); t++) {
    const cells = turned(base, t as Turn);
    const run = 8 * period;
    const g = once(`${kind} ${t}`, () => {
      const life = new Tiles(cells);
      life.step(run);
      return sortOut(life.cells()).gliders[0];
    });
    if (g.heading !== path.heading) continue;
    const have = pathOf(g, run);
    const across = path.lane - have.lane;
    const s = falling(path.heading) ? 1 : -1;
    const middle = cells.reduce((sum, [x, y]) => sum + x + across + s * y, 0) / cells.length;
    const k = Math.round((where - middle) / 2);
    const [x, y] = [across + k, s * k];
    const placed = slid(have, x, y);
    const wait = (((placed.at - path.at) % period) + period) % period;
    const started = once(`${kind} ${t} ${wait}`, () => {
      const life = new Tiles(cells);
      life.step(wait);
      return sortOut(life.cells()).rest as Shape;
    });
    return moved(started, x, y);
  }
  throw new Error('No such gun');
}
