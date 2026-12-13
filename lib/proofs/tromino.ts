/**
 * Golomb's tromino theorem (1954): a 2ⁿ × 2ⁿ board with any one square removed can be tiled by
 * L-shaped trominoes. The proof is a recursion: split the board into four quarters, place one
 * tromino at the centre covering a square of each quarter that does not contain the hole, and
 * each quarter is now a 2ⁿ⁻¹ × 2ⁿ⁻¹ board with one square removed. The tiling below is that
 * recursion, recorded tromino by tromino with its depth.
 */

export type Cell = readonly [row: number, col: number];

export interface Tromino {
  cells: [Cell, Cell, Cell];
  /** 0 for the tromino at the centre of the whole board, 1 for the next four, and so on. */
  depth: number;
}

export interface Quarter {
  row: number;
  col: number;
  size: number;
  depth: number;
}

export const MAX_TROMINO_ORDER = 6;

/**
 * Tile the 2^order board with the square `hole` removed. Returns the trominoes in the order the
 * recursion places them (breadth first, so depth never decreases) and the sub-boards it splits.
 */
export function tileBoard(order: number, hole: Cell): { trominoes: Tromino[]; quarters: Quarter[] } {
  if (!Number.isInteger(order) || order < 1 || order > MAX_TROMINO_ORDER) throw new Error(`order must be 1 to ${MAX_TROMINO_ORDER}`);
  const size = 2 ** order;
  if (hole[0] < 0 || hole[1] < 0 || hole[0] >= size || hole[1] >= size) throw new Error('the hole must be on the board');
  const trominoes: Tromino[] = [];
  const quarters: Quarter[] = [];
  // Breadth-first: each entry is a board with one square already covered or missing.
  let level: { row: number; col: number; size: number; hole: Cell }[] = [{ row: 0, col: 0, size, hole }];
  let depth = 0;
  while (level.length && level[0].size > 1) {
    const next: typeof level = [];
    for (const b of level) {
      const half = b.size / 2;
      const midR = b.row + half;
      const midC = b.col + half;
      const centre: Cell[] = [];
      for (const [dr, dc] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ] as const) {
        const qr = b.row + dr * half;
        const qc = b.col + dc * half;
        const holeHere = b.hole[0] >= qr && b.hole[0] < qr + half && b.hole[1] >= qc && b.hole[1] < qc + half;
        // The square of this quarter that touches the centre of the board.
        const corner: Cell = [dr ? midR : midR - 1, dc ? midC : midC - 1];
        if (!holeHere) centre.push(corner);
        next.push({ row: qr, col: qc, size: half, hole: holeHere ? b.hole : corner });
        quarters.push({ row: qr, col: qc, size: half, depth });
      }
      trominoes.push({ cells: centre as [Cell, Cell, Cell], depth });
    }
    level = next;
    depth++;
  }
  return { trominoes, quarters };
}

/** Is this set of three cells an L-tromino (three cells of a 2 × 2 square)? */
export function isLTromino(cells: readonly Cell[]): boolean {
  if (cells.length !== 3) return false;
  const rows = cells.map((c) => c[0]);
  const cols = cells.map((c) => c[1]);
  const r0 = Math.min(...rows);
  const c0 = Math.min(...cols);
  if (Math.max(...rows) - r0 !== 1 || Math.max(...cols) - c0 !== 1) return false;
  return new Set(cells.map((c) => `${c[0]},${c[1]}`)).size === 3;
}
