/**
 * The three-dimensional chair: a 2×2×2 block of unit cubes with one corner
 * cube removed. Seven cubes, twenty-four exposed unit faces.
 *
 * Two facts make it the right starting point for Chair44:
 * - Doubled, it splits into eight half-size chairs (it is a rep-tile), so
 *   repeating the split forever builds a hierarchical, non-periodic tiling.
 * - On its own it also tiles space periodically: the map (x, y, z) ↦
 *   x + 2y + 4z (mod 7) sends its seven cubes to seven different residues, so
 *   translates by the lattice {x + 2y + 4z ≡ 0 (mod 7)} fill space exactly.
 * Forcing the hierarchy and forbidding every periodic arrangement is the job
 * Tsiokos's decorations do; the plain chair cannot do it alone.
 */

export type Cell = [number, number, number];

/**
 * A chair is identified by the corner it is missing, as a sign vector: the
 * chair with missing corner (sx, sy, sz) occupies the 2×2×2 block minus the
 * cube in that octant.
 */
export type Corner = [0 | 1, 0 | 1, 0 | 1];

export interface Chair {
  /** Minimum corner of its 2×2×2 bounding block, in units of its own cube size. */
  origin: Cell;
  /** Which of the eight cubes of the block is missing, as 0/1 offsets. */
  missing: Corner;
  /** Edge length of one of its cubes. */
  size: number;
}

export const CORNERS: Corner[] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
];

/** The seven cells of a unit chair with a given missing corner, block at the origin. */
export function chairCells(missing: Corner): Cell[] {
  const cells: Cell[] = [];
  for (const [x, y, z] of CORNERS)
    if (x !== missing[0] || y !== missing[1] || z !== missing[2]) cells.push([x, y, z]);
  return cells;
}

/** The cubes of a placed chair, as (minimum corner, edge length). */
export function chairCubes(chair: Chair): { min: Cell; size: number }[] {
  return chairCells(chair.missing).map(([x, y, z]) => ({
    min: [
      chair.origin[0] + x * chair.size,
      chair.origin[1] + y * chair.size,
      chair.origin[2] + z * chair.size,
    ],
    size: chair.size,
  }));
}

const key = (c: Cell) => `${c[0]},${c[1]},${c[2]}`;

/**
 * Split a chair of cube size 2 (occupying a 4×4×4 block of unit cells minus a
 * 2×2×2 corner) into eight chairs of cube size 1. Found by exact-cover search
 * over all placements; the decomposition with a same-orientation chair in the
 * centre is preferred, which is the classic one.
 */
function findSplit(missing: Corner): { origin: Cell; missing: Corner }[] {
  // Unit cells of the doubled chair.
  const target = new Set<string>();
  for (const [x, y, z] of chairCells(missing))
    for (const [a, b, c] of CORNERS) target.add(key([2 * x + a, 2 * y + b, 2 * z + c]));

  // Every placement of a small chair inside the target.
  const placements: { origin: Cell; missing: Corner; cells: string[] }[] = [];
  for (let ox = 0; ox <= 2; ox++)
    for (let oy = 0; oy <= 2; oy++)
      for (let oz = 0; oz <= 2; oz++)
        for (const m of CORNERS) {
          const cells = chairCells(m).map(([x, y, z]) => key([ox + x, oy + y, oz + z]));
          if (cells.every((c) => target.has(c)))
            placements.push({ origin: [ox, oy, oz], missing: m, cells });
        }

  const centre: Cell = [1, 1, 1];
  const isCentre = (p: { origin: Cell; missing: Corner }) =>
    key(p.origin) === key(centre) && key(p.missing) === key(missing);
  placements.sort((p, q) => Number(isCentre(q)) - Number(isCentre(p)));

  const used = new Set<string>();
  const chosen: typeof placements = [];
  const cellsSorted = [...target].sort();
  const solve = (): boolean => {
    const next = cellsSorted.find((c) => !used.has(c));
    if (!next) return true;
    for (const p of placements) {
      if (!p.cells.includes(next) || p.cells.some((c) => used.has(c))) continue;
      p.cells.forEach((c) => used.add(c));
      chosen.push(p);
      if (solve()) return true;
      chosen.pop();
      p.cells.forEach((c) => used.delete(c));
    }
    return false;
  };
  // Force the centre piece first when it fits.
  const centrePiece = placements.find(isCentre);
  if (centrePiece) {
    centrePiece.cells.forEach((c) => used.add(c));
    chosen.push(centrePiece);
  }
  if (!solve()) throw new Error('chair does not split');
  return chosen.map(({ origin, missing: m }) => ({ origin, missing: m }));
}

const SPLITS = new Map<string, { origin: Cell; missing: Corner }[]>();

export function chairSplit(missing: Corner): { origin: Cell; missing: Corner }[] {
  const k = key(missing);
  if (!SPLITS.has(k)) SPLITS.set(k, findSplit(missing));
  return SPLITS.get(k)!;
}

/** Replace a chair by its eight children, each with half the cube size. */
function subdivide(chair: Chair): Chair[] {
  const half = chair.size / 2;
  return chairSplit(chair.missing).map(({ origin, missing }) => ({
    origin: [
      chair.origin[0] + origin[0] * half,
      chair.origin[1] + origin[1] * half,
      chair.origin[2] + origin[2] * half,
    ],
    missing,
    size: half,
  }));
}

export interface Generation {
  chairs: Chair[];
  /** For each chair, the index of its ancestor `depth` levels up (for colouring). */
  parent: number[];
}

/**
 * Subdivide a chair of cube size 1 `levels` times. `parent[i]` is the index of
 * chair i's ancestor among the chairs of the first subdivision (0..7), or 0.
 */
export function subdivideLevels(levels: number, missing: Corner = [1, 1, 1]): Generation {
  let chairs: Chair[] = [{ origin: [0, 0, 0], missing, size: 1 }];
  let parent: number[] = [0];
  for (let l = 0; l < levels; l++) {
    const nextChairs: Chair[] = [];
    const nextParent: number[] = [];
    chairs.forEach((c, i) => {
      subdivide(c).forEach((child, j) => {
        nextChairs.push(child);
        nextParent.push(l === 0 ? j : parent[i]);
      });
    });
    chairs = nextChairs;
    parent = nextParent;
  }
  return { chairs, parent };
}

/** x + 2y + 4z mod 7: a bijection from the chair's cells onto Z/7. */
export function latticeResidue([x, y, z]: Cell): number {
  return (((x + 2 * y + 4 * z) % 7) + 7) % 7;
}

/**
 * Translates of the chair with missing corner (1,1,1) filling the box
 * [0, n)³ periodically: one chair for every lattice point v with
 * v·(1, 2, 4) ≡ 0 (mod 7), clipped to chairs that touch the box.
 */
export function periodicChairs(n: number): Cell[] {
  const origins: Cell[] = [];
  for (let x = -1; x < n; x++)
    for (let y = -1; y < n; y++)
      for (let z = -1; z < n; z++) if (latticeResidue([x, y, z]) === 0) origins.push([x, y, z]);
  return origins;
}

/** Number of unit faces on a polycube's boundary. */
export function exposedFaces(cells: Cell[]): number {
  const set = new Set(cells.map(key));
  let faces = 0;
  const dirs: Cell[] = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  for (const c of cells)
    for (const d of dirs) if (!set.has(key([c[0] + d[0], c[1] + d[1], c[2] + d[2]]))) faces++;
  return faces;
}
