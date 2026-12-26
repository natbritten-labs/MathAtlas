import type { LifeRule } from './rules';

/** A finite board for any rule of the Life kind. 0 is dead, 1 a cell born in the last step, 2 one that is older. */
export interface Board {
  width: number;
  height: number;
  cells: Uint8Array;
  spare: Uint8Array;
  generation: number;
  born: number;
  died: number;
}
export const newBoard = (width: number, height: number): Board => ({ width, height, cells: new Uint8Array(width * height), spare: new Uint8Array(width * height), generation: 0, born: 0, died: 0 });
/** One step. Wrapped boards join opposite edges; otherwise everything beyond the edge is dead for good. */
export function stepBoard(b: Board, rule: LifeRule, wrapped = true): void {
  const { width: w, height: h, cells: c, spare } = b;
  b.born = b.died = 0;
  const get = (x: number, y: number) => (wrapped ? (c[((y + h) % h) * w + ((x + w) % w)] ? 1 : 0) : x < 0 || y < 0 || x >= w || y >= h ? 0 : c[y * w + x] ? 1 : 0);
  for (let y = 0; y < h; y++) {
    const inner = y > 0 && y < h - 1;
    for (let x = 0; x < w; x++) {
      const at = y * w + x;
      let n: number;
      if (inner && x > 0 && x < w - 1) n = (c[at - w - 1] ? 1 : 0) + (c[at - w] ? 1 : 0) + (c[at - w + 1] ? 1 : 0) + (c[at - 1] ? 1 : 0) + (c[at + 1] ? 1 : 0) + (c[at + w - 1] ? 1 : 0) + (c[at + w] ? 1 : 0) + (c[at + w + 1] ? 1 : 0);
      else n = get(x - 1, y - 1) + get(x, y - 1) + get(x + 1, y - 1) + get(x - 1, y) + get(x + 1, y) + get(x - 1, y + 1) + get(x, y + 1) + get(x + 1, y + 1);
      const was = c[at];
      const lives = ((was ? rule.survive : rule.birth) >> n) & 1;
      if (lives && !was) b.born++;
      if (!lives && was) b.died++;
      spare[at] = lives ? (was ? 2 : 1) : 0;
    }
  }
  b.cells = spare;
  b.spare = c;
  b.generation++;
}
export const liveIn = (b: Board): number => b.cells.reduce((n, v) => n + (v ? 1 : 0), 0);

/* Shapes that only grow: a cell switches on for good when the number of neighbours that are on is in a list. */

export type Neighbourhood = 'four' | 'eight' | 'six';
/** On six neighbours the grid is hexagonal in slanted coordinates. */
export const AROUND: Record<Neighbourhood, readonly (readonly [number, number])[]> = {
  four: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  eight: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
  six: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]],
};
export interface Crystal {
  /** Cells either side of the first one. */
  reach: number;
  kind: Neighbourhood;
  /** Step at which each cell came on, counting from 1, or 0. */
  since: Uint16Array;
  step: number;
  cells: number;
}
export function newCrystal(kind: Neighbourhood, reach: number): Crystal {
  const n = 2 * reach + 1;
  const since = new Uint16Array(n * n);
  since[reach * n + reach] = 1;
  return { reach, kind, since, step: 1, cells: 1 };
}
/** Adds one layer. `list` has bit n set when n neighbours switch a cell on. Returns how many cells came on. */
export function growCrystal(c: Crystal, list: number): number {
  const n = 2 * c.reach + 1;
  const around = AROUND[c.kind];
  const on: number[] = [];
  const edge = Math.min(c.reach, c.step);
  for (let y = c.reach - edge; y <= c.reach + edge; y++) {
    for (let x = c.reach - edge; x <= c.reach + edge; x++) {
      if (c.since[y * n + x]) continue;
      let k = 0;
      for (const [dx, dy] of around) {
        const [a, b] = [x + dx, y + dy];
        if (a >= 0 && b >= 0 && a < n && b < n && c.since[b * n + a]) k++;
      }
      if (k && (list >> k) & 1) on.push(y * n + x);
    }
  }
  c.step++;
  for (const i of on) c.since[i] = c.step;
  c.cells += on.length;
  return on.length;
}
