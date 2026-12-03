/**
 * Connect Four on the standard 7-column, 6-row board.
 *
 * Cells are indexed row · 7 + col with row 0 at the bottom. Players are 1 (who
 * moves first) and 2; 0 is an empty cell. A move is a column; the piece drops
 * to the lowest empty row. Four in a row horizontally, vertically or on either
 * diagonal wins; a full board with no four is a draw.
 */

export const COLS = 7;
export const ROWS = 6;
const CELLS = COLS * ROWS;

export type Player = 1 | 2;
/** 0 while the game is on, 1 or 2 for a win, 3 for a draw. */
export type Outcome = 0 | 1 | 2 | 3;
export const DRAW = 3;

const DIRS: [number, number][] = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

export class Connect4 {
  readonly cells: Int8Array;
  readonly heights: Int8Array;
  toMove: Player = 1;
  moves = 0;
  outcome: Outcome = 0;
  /** Columns played so far, in order. */
  readonly history: number[] = [];

  constructor(cells?: Int8Array, heights?: Int8Array) {
    this.cells = cells ?? new Int8Array(CELLS);
    this.heights = heights ?? new Int8Array(COLS);
  }

  clone(): Connect4 {
    const g = new Connect4(this.cells.slice(), this.heights.slice());
    g.toMove = this.toMove;
    g.moves = this.moves;
    g.outcome = this.outcome;
    g.history.push(...this.history);
    return g;
  }

  /** Copy another game's position into this one (no allocation; history is not copied). */
  copyFrom(o: Connect4) {
    this.cells.set(o.cells);
    this.heights.set(o.heights);
    this.toMove = o.toMove;
    this.moves = o.moves;
    this.outcome = o.outcome;
    this.history.length = 0;
  }

  get(col: number, row: number): number {
    return this.cells[row * COLS + col];
  }

  isLegal(col: number): boolean {
    return this.outcome === 0 && col >= 0 && col < COLS && this.heights[col] < ROWS;
  }

  legalMoves(): number[] {
    const out: number[] = [];
    if (this.outcome !== 0) return out;
    for (let c = 0; c < COLS; c++) if (this.heights[c] < ROWS) out.push(c);
    return out;
  }

  /** Drop a piece for the player to move; returns the row it lands in. Throws on an illegal move. */
  play(col: number): number {
    if (!this.isLegal(col)) throw new Error(`Connect4: illegal move ${col}`);
    const row = this.heights[col];
    const p = this.toMove;
    this.cells[row * COLS + col] = p;
    this.heights[col] = row + 1;
    this.moves++;
    this.history.push(col);
    if (this.wins(col, row, p)) this.outcome = p;
    else if (this.moves === CELLS) this.outcome = DRAW;
    this.toMove = p === 1 ? 2 : 1;
    return row;
  }

  /** Would a piece of player p at (col, row) complete four in a row? */
  wins(col: number, row: number, p: number): boolean {
    for (const [dx, dy] of DIRS) {
      let n = 1;
      let x = col + dx;
      let y = row + dy;
      while (x >= 0 && x < COLS && y >= 0 && y < ROWS && this.cells[y * COLS + x] === p) {
        n++;
        x += dx;
        y += dy;
      }
      x = col - dx;
      y = row - dy;
      while (x >= 0 && x < COLS && y >= 0 && y < ROWS && this.cells[y * COLS + x] === p) {
        n++;
        x -= dx;
        y -= dy;
      }
      if (n >= 4) return true;
    }
    return false;
  }

  /** Does the player to move have a move that wins at once? Returns the column or −1. */
  immediateWin(p: Player = this.toMove): number {
    for (let c = 0; c < COLS; c++) {
      const row = this.heights[c];
      if (row < ROWS && this.wins(c, row, p)) return c;
    }
    return -1;
  }
}

/** The cells (as [col, row]) of a winning line in a finished game, or null. */
export function winningLine(g: Connect4): [number, number][] | null {
  if (g.outcome !== 1 && g.outcome !== 2) return null;
  const p = g.outcome;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (g.get(col, row) !== p) continue;
      for (const [dx, dy] of DIRS) {
        const line: [number, number][] = [[col, row]];
        let x = col + dx;
        let y = row + dy;
        while (line.length < 4 && x >= 0 && x < COLS && y >= 0 && y < ROWS && g.get(x, y) === p) {
          line.push([x, y]);
          x += dx;
          y += dy;
        }
        if (line.length === 4) return line;
      }
    }
  }
  return null;
}
