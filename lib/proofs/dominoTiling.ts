/**
 * Domino tilings of a board with squares removed, found as perfect matchings of the bipartite
 * graph of dark and light squares (a domino always covers one of each). When no tiling exists,
 * Hall's theorem gives a certificate: a set S of squares of one colour whose neighbours, of the
 * other colour, number fewer than |S|. Colour balance is necessary; Hall's condition is the
 * whole story.
 */

export const MAX_BOARD = 10;

export interface Board {
  rows: number;
  cols: number;
  /** removed[r * cols + c] is true for a cut-out square. */
  removed: boolean[];
}

export const isDark = (r: number, c: number) => (r + c) % 2 === 1;

export function fullBoard(rows: number, cols: number): Board {
  return { rows, cols, removed: new Array<boolean>(rows * cols).fill(false) };
}

export function toggleSquare(b: Board, r: number, c: number): Board {
  const removed = [...b.removed];
  removed[r * b.cols + c] = !removed[r * b.cols + c];
  return { ...b, removed };
}

export function colourCounts(b: Board): { dark: number; light: number } {
  let dark = 0;
  let light = 0;
  for (let r = 0; r < b.rows; r++)
    for (let c = 0; c < b.cols; c++) {
      if (b.removed[r * b.cols + c]) continue;
      if (isDark(r, c)) dark++;
      else light++;
    }
  return { dark, light };
}

type Domino = [number, number];

export interface TilingResult {
  /** The dominoes, as pairs of square indices, when a tiling exists. */
  tiling: Domino[] | null;
  /** Largest number of dominoes that fit without overlapping (the maximum matching). */
  maxDominoes: number;
  /**
   * When there is no tiling: squares of one colour (`blocked`) whose neighbours of the other colour
   * (`neighbours`) are fewer, so no placement can cover them all.
   */
  hall: { blocked: number[]; neighbours: number[] } | null;
}

/** Search for a domino tiling by augmenting paths (Kuhn's algorithm). */
export function findTiling(b: Board): TilingResult {
  const { rows, cols, removed } = b;
  const present = (i: number) => i >= 0 && i < rows * cols && !removed[i];
  const neighbours = (i: number) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const out: number[] = [];
    if (r > 0) out.push(i - cols);
    if (r < rows - 1) out.push(i + cols);
    if (c > 0) out.push(i - 1);
    if (c < cols - 1) out.push(i + 1);
    return out.filter(present);
  };
  const squares = Array.from({ length: rows * cols }, (_, i) => i).filter(present);
  const dark = squares.filter((i) => isDark(Math.floor(i / cols), i % cols));
  const light = squares.filter((i) => !isDark(Math.floor(i / cols), i % cols));
  const mateOfLight = new Map<number, number>();
  const mateOfDark = new Map<number, number>();

  const augment = (d: number, visited: Set<number>): boolean => {
    for (const l of neighbours(d)) {
      if (visited.has(l)) continue;
      visited.add(l);
      const other = mateOfLight.get(l);
      if (other === undefined || augment(other, visited)) {
        mateOfLight.set(l, d);
        mateOfDark.set(d, l);
        return true;
      }
    }
    return false;
  };
  for (const d of dark) augment(d, new Set());

  const matched = mateOfDark.size;
  if (matched === dark.length && matched === light.length) {
    return { tiling: dark.map((d) => [d, mateOfDark.get(d)!] as Domino), maxDominoes: matched, hall: null };
  }

  // Hall certificate from the side with an unmatched square: everything reachable from the
  // unmatched squares by alternating paths.
  const fromDark = matched < dark.length;
  const side = fromDark ? dark : light;
  const mateOf = (i: number) => (fromDark ? mateOfDark.get(i) : mateOfLight.get(i));
  const mateBack = (i: number) => (fromDark ? mateOfLight.get(i) : mateOfDark.get(i));
  const blocked = new Set<number>();
  const reachedOther = new Set<number>();
  const stack = side.filter((i) => mateOf(i) === undefined);
  for (const i of stack) blocked.add(i);
  while (stack.length) {
    const i = stack.pop()!;
    for (const j of neighbours(i)) {
      if (reachedOther.has(j)) continue;
      reachedOther.add(j);
      const back = mateBack(j);
      if (back !== undefined && !blocked.has(back)) {
        blocked.add(back);
        stack.push(back);
      }
    }
  }
  return {
    tiling: null,
    maxDominoes: matched,
    hall: { blocked: [...blocked].sort((a, b2) => a - b2), neighbours: [...reachedOther].sort((a, b2) => a - b2) },
  };
}
