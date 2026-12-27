/**
 * Loops of cubes drawn from the corner direction, where a step along x, y or z looks like a step in one of three
 * directions 120° apart. A loop may close in the drawing without closing in space: then it is an impossible figure, and
 * the depth gained by going round once is the obstruction (Roger Penrose, 1992).
 */
export type Step = 0 | 1 | 2 | 3 | 4 | 5;
/** Steps 0–2 go along +x, +y, +z and 3–5 back again. */
export const MOVES: readonly (readonly [number, number, number])[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
export function cubesOf(steps: readonly Step[]): [number, number, number][] {
  const out: [number, number, number][] = [[0, 0, 0]];
  for (const s of steps) {
    const p = out[out.length - 1];
    out.push([p[0] + MOVES[s][0], p[1] + MOVES[s][1], p[2] + MOVES[s][2]]);
  }
  return out;
}
/** Whether the picture closes, and by how much the depth fails to: the end is (k, k, k) for a picture that closes. */
export function closes(steps: readonly Step[]): { picture: boolean; gain: number } {
  const [x, y, z] = cubesOf(steps)[steps.length];
  return { picture: steps.length > 2 && x === y && y === z, gain: x + y + z };
}
/** Cells of the triangular pattern covered by the three visible sides of a cube, as (u, v, half), with the side: 0, 1, 2 facing x, y, z. */
export function sidesOf([x, y, z]: readonly [number, number, number]): { cell: string; side: number }[] {
  // In the drawing, x, y, z steps are a, b and −a−b.
  const [u, v] = [x - z, y - z];
  return SIDES.map(([du, dv, half, side]) => ({ cell: `${u + du},${v + dv},${half}`, side }));
}
/**
 * The hexagon of a cube is six small triangles; two make each visible side. A lattice square with corner (u, v) in the
 * directions a and b is split into the triangles 0: (0,0),(1,0),(1,1) and 1: (0,0),(0,1),(1,1).
 */
const SIDES: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 0, 2], [0, 0, 1, 2], [0, -1, 1, 0], [-1, -1, 0, 0], [-1, 0, 0, 1], [-1, -1, 1, 1],
];
/** The corners of a small triangle, in steps of a and b. */
export function triangleOf(cell: string): [number, number][] {
  const [u, v, half] = cell.split(',').map(Number);
  return half === 0 ? [[u, v], [u + 1, v], [u + 1, v + 1]] : [[u, v], [u, v + 1], [u + 1, v + 1]];
}
/**
 * Which side shows in each small triangle. Two cubes that cover the same place are compared as if the way between them
 * were the shorter one round the loop, so each part of the drawing looks right even when the whole cannot be.
 */
export function paintLoop(steps: readonly Step[]): Map<string, { cube: number; side: number }> {
  const cubes = cubesOf(steps);
  const { picture, gain } = closes(steps);
  const n = picture ? steps.length : cubes.length;
  const depth = (i: number) => cubes[i][0] + cubes[i][1] + cubes[i][2];
  const over = new Map<string, { cube: number; side: number }[]>();
  for (let i = 0; i < n; i++) for (const { cell, side } of sidesOf(cubes[i])) {
    const list = over.get(cell);
    if (list) list.push({ cube: i, side });
    else over.set(cell, [{ cube: i, side }]);
  }
  const nearer = (i: number, j: number) => {
    const lift = !picture || Math.abs(i - j) <= n / 2 ? 0 : i < j ? gain : -gain;
    return depth(i) + lift > depth(j);
  };
  const out = new Map<string, { cube: number; side: number }>();
  for (const [cell, list] of over) out.set(cell, list.reduce((a, b) => (nearer(a.cube, b.cube) ? a : b)));
  return out;
}
export const PRESETS: { id: string; name: string; steps: Step[] }[] = [
  { id: 'triangle', name: 'Penrose triangle', steps: [...rep(0, 4), ...rep(1, 4), ...rep(2, 4)] },
  { id: 'square', name: 'Honest square', steps: [...rep(0, 4), ...rep(1, 4), ...rep(3, 4), ...rep(4, 4)] },
  { id: 'hexagon', name: 'Honest six-sider', steps: [...rep(0, 3), ...rep(1, 3), ...rep(5, 3), ...rep(3, 3), ...rep(4, 3), ...rep(2, 3)] },
  { id: 'stairs', name: 'Impossible frame', steps: [...rep(0, 5), ...rep(1, 6), ...rep(3, 2), ...rep(2, 3), ...rep(4, 3)] },
];
function rep(s: Step, n: number): Step[] {
  return new Array<Step>(n).fill(s);
}
