/**
 * Sperner's lemma (1928) on a triangle cut into n² small triangles. The corners get colours 0, 1
 * and 2; a vertex on an edge of the big triangle may only use the colours of that edge's two
 * corners; inside vertices may use any colour. Then the number of small triangles showing all
 * three colours is odd, and the "door-to-door" walk finds one: a door is an edge coloured 0 and 1,
 * and a walk that enters a small triangle through a door either stops there (all three colours) or
 * leaves through its only other door.
 */

interface SpernerVertex {
  i: number;
  j: number;
  /** The colours Sperner's rule allows here. */
  allowed: number[];
}

export interface SpernerGrid {
  n: number;
  vertices: SpernerVertex[];
  /** Small triangles as triples of vertex indices. */
  triangles: [number, number, number][];
  /** Index of the vertex at (i, j). */
  index: (i: number, j: number) => number;
}

/** The subdivided triangle. Vertex (i, j) has barycentric weights i/n, j/n, (n − i − j)/n on corners 0, 1, 2. */
export function spernerGrid(n: number): SpernerGrid {
  const size = Math.max(1, Math.min(30, Math.floor(n)));
  const vertices: SpernerVertex[] = [];
  const ids = new Map<string, number>();
  for (let i = 0; i <= size; i++) {
    for (let j = 0; i + j <= size; j++) {
      const k = size - i - j;
      const allowed = [i > 0 ? 0 : -1, j > 0 ? 1 : -1, k > 0 ? 2 : -1].filter((c) => c >= 0);
      ids.set(`${i},${j}`, vertices.length);
      vertices.push({ i, j, allowed });
    }
  }
  const index = (i: number, j: number) => ids.get(`${i},${j}`) ?? -1;
  const triangles: [number, number, number][] = [];
  for (let i = 0; i < size; i++) {
    for (let j = 0; i + j < size; j++) {
      triangles.push([index(i, j), index(i + 1, j), index(i, j + 1)]);
      if (i + j < size - 1) triangles.push([index(i + 1, j), index(i + 1, j + 1), index(i, j + 1)]);
    }
  }
  return { n: size, vertices, triangles, index };
}

/** The plain colouring: each vertex takes the allowed colour with the largest weight (ties to the lowest). */
export function defaultColouring(grid: SpernerGrid): number[] {
  return grid.vertices.map(({ i, j, allowed }) => {
    const w = [i, j, grid.n - i - j];
    return allowed.reduce((best, c) => (w[c] > w[best] ? c : best), allowed[0]);
  });
}

/** A random colouring that obeys Sperner's rule. */
export function randomColouring(grid: SpernerGrid, rand: () => number): number[] {
  return grid.vertices.map(({ allowed }) => allowed[Math.floor(rand() * allowed.length)]);
}

/** Does a colouring obey Sperner's rule? */
export const obeysSperner = (grid: SpernerGrid, colours: readonly number[]) => grid.vertices.every((v, k) => v.allowed.includes(colours[k]));

/** Indices of the small triangles showing all three colours. */
export function rainbowTriangles(grid: SpernerGrid, colours: readonly number[]): number[] {
  const out: number[] = [];
  grid.triangles.forEach((t, k) => {
    const s = new Set(t.map((v) => colours[v]));
    if (s.size === 3) out.push(k);
  });
  return out;
}

const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const isDoor = (colours: readonly number[], a: number, b: number) => (colours[a] === 0 && colours[b] === 1) || (colours[a] === 1 && colours[b] === 0);

export interface Walk {
  /** The boundary door the walk enters by, as a vertex pair. */
  start: [number, number];
  /** Small triangles visited, in order. */
  triangles: number[];
  /** The doors crossed after the start, as vertex pairs. */
  doors: [number, number][];
  /** 'rainbow' if it ends in a triangle with all three colours, 'boundary' if it walks back out. */
  end: 'rainbow' | 'boundary';
}

/** Doors on the 0–1 edge of the big triangle (where k = n − i − j = 0), in order along it. */
export function boundaryDoors(grid: SpernerGrid, colours: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = grid.n; i > 0; i--) {
    const a = grid.index(i, grid.n - i);
    const b = grid.index(i - 1, grid.n - i + 1);
    if (isDoor(colours, a, b)) out.push([a, b]);
  }
  return out;
}

/**
 * Walk from every boundary door in turn. Each walk is a path through doors; two walks that join
 * two boundary doors are the same path, so a door already used is skipped. Because the boundary
 * has an odd number of doors, at least one walk ends in a rainbow triangle.
 */
export function doorWalks(grid: SpernerGrid, colours: readonly number[]): Walk[] {
  const byEdge = new Map<string, number[]>();
  grid.triangles.forEach((t, k) => {
    for (const [a, b] of [
      [t[0], t[1]],
      [t[1], t[2]],
      [t[2], t[0]],
    ]) {
      const key = edgeKey(a, b);
      const list = byEdge.get(key);
      if (list) list.push(k);
      else byEdge.set(key, [k]);
    }
  });
  const used = new Set<string>();
  const walks: Walk[] = [];
  for (const door of boundaryDoors(grid, colours)) {
    if (used.has(edgeKey(door[0], door[1]))) continue;
    used.add(edgeKey(door[0], door[1]));
    const triangles: number[] = [];
    const doors: [number, number][] = [];
    let tri = byEdge.get(edgeKey(door[0], door[1]))![0];
    let through = edgeKey(door[0], door[1]);
    let end: Walk['end'] = 'boundary';
    for (let guard = 0; guard <= grid.triangles.length; guard++) {
      triangles.push(tri);
      const t = grid.triangles[tri];
      if (new Set(t.map((v) => colours[v])).size === 3) {
        end = 'rainbow';
        break;
      }
      const exits = ([
        [t[0], t[1]],
        [t[1], t[2]],
        [t[2], t[0]],
      ] as [number, number][]).filter(([a, b]) => isDoor(colours, a, b) && edgeKey(a, b) !== through);
      if (!exits.length) break;
      const [a, b] = exits[0];
      through = edgeKey(a, b);
      doors.push([a, b]);
      const neighbours = byEdge.get(through)!.filter((k) => k !== tri);
      if (!neighbours.length) {
        used.add(through);
        break;
      }
      tri = neighbours[0];
    }
    walks.push({ start: door, triangles, doors, end });
  }
  return walks;
}
