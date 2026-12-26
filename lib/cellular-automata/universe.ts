import type { Bounds, Cells } from './rle';

/** An unlimited grid of dead cells with some live ones in it. Both engines offer this. */
export interface Universe {
  readonly generation: number;
  readonly population: number;
  get(x: number, y: number): number;
  set(x: number, y: number, alive: boolean): void;
  /** Smallest box around the live cells, possibly a few cells too large, or null when nothing lives. */
  bounds(): Bounds | null;
  /** All live cells; at most `limit` of them. */
  cells(limit?: number): [number, number][];
  /**
   * How full each square of the view is, from 0 to 1, row by row into `out` (width × height). The view starts at
   * cell (x0, y0) and each of its squares is `size` cells wide, a power of two.
   */
  view(out: Float32Array, width: number, height: number, x0: number, y0: number, size: number): void;
}

/** Order-free fingerprint of a set of cells, for tests and for telling patterns apart. */
export const fingerprint = (cells: Cells): string => [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((c) => c.join(',')).join(' ');
