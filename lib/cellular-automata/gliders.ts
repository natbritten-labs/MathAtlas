import { turned, type Cells, type Turn } from './rle';
import { Tiles } from './tiles';

/** The way a glider flies: 0 down-right, 1 down-left, 2 up-left, 3 up-right. */
export type Heading = 0 | 1 | 2 | 3;
export const HEADINGS: readonly (readonly [number, number])[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

/**
 * One glider. In phase 0 its cells are the basic shape turned to its heading and moved by (x, y); every four
 * generations it is the same again, one cell further along its diagonal.
 */
export interface Glider {
  heading: Heading;
  x: number;
  y: number;
  /** Generations since it was last in phase 0, from 0 to 3. */
  phase: number;
}

const BASIC: Cells = [[0, -1], [1, 0], [-1, 1], [0, 1], [1, 1]];
/** The sixteen shapes, by heading and phase, each relative to (x, y). */
const SHAPES: [number, number][][][] = [0, 1, 2, 3].map((h) => {
  const life = new Tiles(turned(BASIC, h as Turn));
  return [0, 1, 2, 3].map(() => {
    const cells = life.cells();
    life.step();
    return cells;
  });
});

export const gliderCells = (g: Glider): [number, number][] => SHAPES[g.heading][g.phase].map(([x, y]) => [x + g.x, y + g.y]);

/** The same glider `t` generations later, or earlier if t is negative. */
export function later(g: Glider, t: number): Glider {
  const all = g.phase + t;
  const turns = Math.floor(all / 4);
  const [dx, dy] = HEADINGS[g.heading];
  return { heading: g.heading, x: g.x + turns * dx, y: g.y + turns * dy, phase: all - 4 * turns };
}

/** Which diagonal a glider flies along, and when: two gliders with equal tracks are the same glider at different times. */
export function track(g: Glider, generation: number): { lane: number; at: number } {
  const [dx, dy] = HEADINGS[g.heading];
  return { lane: dx === dy ? g.x - g.y : g.x + g.y, at: generation - g.phase - 2 * (g.x * dx + g.y * dy) };
}

const signature = (cells: Cells): string => {
  const x0 = Math.min(...cells.map((c) => c[0]));
  const y0 = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => (y - y0) * 3 + x - x0).sort((a, b) => a - b).join();
};
const KNOWN = new Map<string, { heading: Heading; phase: number; dx: number; dy: number }>();
SHAPES.forEach((phases, heading) => phases.forEach((cells, phase) => {
  KNOWN.set(signature(cells), { heading: heading as Heading, phase, dx: Math.min(...cells.map((c) => c[0])), dy: Math.min(...cells.map((c) => c[1])) });
}));

/** The live cells split into clusters: cells no more than two apart belong together, so every separate object is one piece. */
export function clusters(cells: Cells): [number, number][][] {
  const place = new Map<number, number>();
  const id = (x: number, y: number) => (x + 0x1000000) * 0x2000000 + y + 0x1000000;
  cells.forEach(([x, y], i) => place.set(id(x, y), i));
  const seen = new Uint8Array(cells.length);
  const out: [number, number][][] = [];
  for (let i = 0; i < cells.length; i++) {
    if (seen[i]) continue;
    seen[i] = 1;
    const stack = [i];
    const part: [number, number][] = [];
    while (stack.length) {
      const [x, y] = cells[stack.pop()!];
      part.push([x, y]);
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const k = place.get(id(x + dx, y + dy));
          if (k !== undefined && !seen[k]) {
            seen[k] = 1;
            stack.push(k);
          }
        }
      }
    }
    out.push(part);
  }
  return out;
}

/** The glider that a cluster of five cells is, if it is one. */
export function asGlider(cells: Cells): Glider | null {
  if (cells.length !== 5) return null;
  const x0 = Math.min(...cells.map((c) => c[0]));
  const y0 = Math.min(...cells.map((c) => c[1]));
  if (cells.some(([x, y]) => x - x0 > 2 || y - y0 > 2)) return null;
  const k = KNOWN.get(signature(cells));
  return k ? { heading: k.heading, phase: k.phase, x: x0 - k.dx, y: y0 - k.dy } : null;
}

/** Every free-flying glider in the picture, and the cells of everything else. */
export function sortOut(cells: Cells): { gliders: Glider[]; rest: [number, number][] } {
  const gliders: Glider[] = [];
  const rest: [number, number][] = [];
  for (const part of clusters(cells)) {
    const g = asGlider(part);
    if (g) gliders.push(g);
    else rest.push(...part);
  }
  return { gliders, rest };
}
