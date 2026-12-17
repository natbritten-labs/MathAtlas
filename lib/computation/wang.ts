/**
 * Wang tiles (Hao Wang, "Proving theorems by pattern recognition II", Bell System Technical
 * Journal 40, 1961): unit squares with a colour on each edge, placed without rotation so that
 * touching edges have the same colour. Wang conjectured that a set which tiles the plane can tile
 * it periodically, which would make tiling decidable; Robert Berger disproved it (PhD thesis 1964,
 * "The undecidability of the domino problem", Memoirs of the AMS 66, 1966) with an aperiodic set
 * of 20,426 tiles, and showed that whether a set tiles the plane is undecidable.
 *
 * This module fills an n×n square (free boundary) or a p×q torus (edges wrap, so a filling is a
 * periodic tiling of the plane) by backtracking, cell by cell in rows from the bottom, in chunks
 * so a page stays responsive. A search that runs out of options proves that no filling exists; a
 * search that hits its node cap gives up and says so.
 */

/** A Wang tile, as Labbé writes them: (right, top, left, bottom). */
export interface Wang {
  right: number;
  top: number;
  left: number;
  bottom: number;
}

export const wang = (right: number, top: number, left: number, bottom: number): Wang => ({ right, top, left, bottom });

export interface WangSet {
  id: string;
  name: string;
  tiles: Wang[];
  note: string;
}

/**
 * The aperiodic set of 11 Wang tiles of Emmanuel Jeandel and Michael Rao ("An aperiodic set of 11
 * Wang tiles", arXiv:1506.06492, 2015; Advances in Combinatorics, 2021), who also proved that no
 * set of 10 or fewer tiles is aperiodic. Tiles as listed by Sébastien Labbé, "Substitutive
 * structure of Jeandel–Rao aperiodic tilings" (arXiv:1808.07768v4, 2019, Section 11 and Figure 1),
 * in the order (right, top, left, bottom), with colours 0–4.
 */
export const JEANDEL_RAO: Wang[] = [
  wang(2, 4, 2, 1),
  wang(2, 2, 2, 0),
  wang(1, 1, 3, 1),
  wang(1, 2, 3, 2),
  wang(3, 1, 3, 3),
  wang(0, 1, 3, 1),
  wang(0, 0, 0, 1),
  wang(3, 1, 0, 2),
  wang(0, 2, 1, 2),
  wang(1, 2, 1, 4),
  wang(3, 3, 1, 2),
];

export const WANG_PRESETS: WangSet[] = [
  {
    id: 'jeandel-rao',
    name: 'Jeandel–Rao (11 tiles)',
    tiles: JEANDEL_RAO,
    note: 'The smallest aperiodic set: it tiles the plane, but never periodically (Jeandel and Rao 2015).',
  },
  {
    id: 'counter',
    name: 'A counter (4 tiles)',
    // Left colour i, right colour i + 1: every row counts up, so no row is longer than four.
    tiles: [wang(1, 0, 0, 0), wang(2, 0, 1, 0), wang(3, 0, 2, 0), wang(4, 0, 3, 0)],
    note: 'Each tile adds one to the colour passed along a row, and the count stops at 4, so rows of five are impossible.',
  },
  {
    id: 'periodic',
    name: 'A periodic set (3 tiles)',
    tiles: [wang(1, 1, 0, 0), wang(0, 0, 1, 1), wang(0, 1, 1, 0)],
    note: 'A small set that tiles the plane periodically.',
  },
];

export type WangStatus = 'searching' | 'tiled' | 'none' | 'gave-up';

export interface WangProgress {
  status: WangStatus;
  /** Tile index for each cell, row by row from the bottom-left; −1 where empty. */
  grid: number[];
  /** Cells filled so far in the current attempt. */
  filled: number;
  /** Placements tried in all. */
  nodes: number;
  /** The most cells ever filled at once. */
  best: number;
}

/**
 * A chunked backtracking search for a filling of a width×height rectangle, or of the torus of
 * that size when `torus` is set. Create it, then call `advance(budget)` until the status is no
 * longer 'searching'.
 */
export class WangSearch {
  private readonly grid: number[];
  /** next[k]: the next candidate index to try at cell k. */
  private readonly next: number[];
  private pos = 0;
  private nodes = 0;
  private best = 0;
  private status: WangStatus = 'searching';
  /** Candidates for each (left, bottom) pair; −1 means unconstrained. */
  private readonly byLeftBottom = new Map<string, number[]>();

  constructor(
    readonly tiles: readonly Wang[],
    readonly width: number,
    readonly height: number,
    readonly torus = false,
    readonly maxNodes = 5_000_000,
  ) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width * height > 4096) throw new Error('size must be 1 to 4,096 cells');
    this.grid = new Array(width * height).fill(-1);
    this.next = new Array(width * height).fill(0);
    if (tiles.length === 0) this.status = 'none';
  }

  private candidates(left: number, bottom: number): number[] {
    const key = `${left},${bottom}`;
    let list = this.byLeftBottom.get(key);
    if (!list) {
      list = [];
      for (let i = 0; i < this.tiles.length; i++) {
        const t = this.tiles[i];
        if ((left < 0 || t.left === left) && (bottom < 0 || t.bottom === bottom)) list.push(i);
      }
      this.byLeftBottom.set(key, list);
    }
    return list;
  }

  /** Does tile i at cell k also satisfy the wrap-around constraints (torus only)? */
  private wrapOk(k: number, i: number): boolean {
    if (!this.torus) return true;
    const { width, height } = this;
    const x = k % width;
    const y = Math.floor(k / width);
    const t = this.tiles[i];
    // The first cell of the row (or column) may be this very cell when the torus is one wide.
    if (x === width - 1 && (x === 0 ? t : this.tiles[this.grid[k - x]]).left !== t.right) return false;
    if (y === height - 1 && (y === 0 ? t : this.tiles[this.grid[x]]).bottom !== t.top) return false;
    return true;
  }

  advance(budget = 20_000): WangProgress {
    const { width, grid, next } = this;
    const cells = grid.length;
    let work = 0;
    while (this.status === 'searching' && work < budget) {
      if (this.nodes >= this.maxNodes) {
        this.status = 'gave-up';
        break;
      }
      const k = this.pos;
      const x = k % width;
      const left = x > 0 ? this.tiles[grid[k - 1]].right : -1;
      const bottom = k >= width ? this.tiles[grid[k - width]].top : -1;
      const list = this.candidates(left, bottom);
      let placed = false;
      while (next[k] < list.length) {
        const i = list[next[k]++];
        work++;
        this.nodes++;
        if (!this.wrapOk(k, i)) continue;
        grid[k] = i;
        placed = true;
        break;
      }
      if (placed) {
        this.pos++;
        if (this.pos > this.best) this.best = this.pos;
        if (this.pos === cells) this.status = 'tiled';
        else next[this.pos] = 0;
      } else {
        // Nothing fits here: undo and try the next option one cell back.
        work++;
        grid[k] = -1;
        next[k] = 0;
        if (k === 0) this.status = 'none';
        else this.pos--;
      }
    }
    return this.progress();
  }

  progress(): WangProgress {
    return { status: this.status, grid: [...this.grid], filled: this.status === 'tiled' ? this.grid.length : this.pos, nodes: this.nodes, best: this.best };
  }
}

/** Run a search to the end in one go. */
export function tileWang(tiles: readonly Wang[], width: number, height: number, torus = false, maxNodes = 5_000_000): WangProgress {
  const s = new WangSearch(tiles, width, height, torus, maxNodes);
  let p = s.advance(Number.MAX_SAFE_INTEGER);
  while (p.status === 'searching') p = s.advance(Number.MAX_SAFE_INTEGER);
  return p;
}

/** Check that a filled grid matches along every shared edge (and around, on a torus). */
export function checkWang(tiles: readonly Wang[], grid: readonly number[], width: number, height: number, torus = false): boolean {
  if (grid.length !== width * height || grid.some((g) => g < 0 || g >= tiles.length)) return false;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const t = tiles[grid[y * width + x]];
      if (x + 1 < width || torus) {
        const r = tiles[grid[y * width + ((x + 1) % width)]];
        if (t.right !== r.left) return false;
      }
      if (y + 1 < height || torus) {
        const u = tiles[grid[((y + 1) % height) * width + x]];
        if (t.top !== u.bottom) return false;
      }
    }
  return true;
}
