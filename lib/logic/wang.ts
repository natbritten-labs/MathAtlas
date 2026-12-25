/** Wang tiles (1961): squares with coloured edges that must match. Tile a patch, or a patch that wraps round, or prove that neither can be done. */
import { ClauseList, type SatOptions } from './sat';

/** Edge colours: top, right, bottom, left. */
export type Tile = readonly [number, number, number, number];
export type Patch = { status: 'tiled'; cells: number[][] } | { status: 'impossible' } | { status: 'gave-up' };
/** Fill w × h cells. With `wrap`, opposite sides must match too, so that the patch repeats for ever. */
export function tilePatch(tiles: readonly Tile[], w: number, h: number, wrap = false, options: SatOptions = { maxConflicts: 20_000 }): Patch {
  if (!tiles.length) return { status: 'impossible' };
  const cl = new ClauseList();
  const at = Array.from({ length: h }, () => Array.from({ length: w }, () => tiles.map(() => cl.fresh())));
  at.forEach((row) => row.forEach((c) => cl.exactlyOne(c)));
  const colours = [...new Set(tiles.flat())];
  const join = (a: number[], b: number[], from: number, to: number) => {
    // A tile here forces one of the matching tiles there.
    for (const c of colours) {
      const there = tiles.flatMap((t, j) => (t[to] === c ? [b[j]] : []));
      tiles.forEach((t, i) => t[from] === c && cl.add(a[i] ^ 1, ...there));
    }
  };
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      if (c + 1 < w || wrap) join(at[r][c], at[r][(c + 1) % w], 1, 3);
      if (r + 1 < h || wrap) join(at[r][c], at[(r + 1) % h][c], 2, 0);
    }
  const r = cl.solve(options);
  if (r.status !== 'sat') return { status: r.status === 'unsat' ? 'impossible' : 'gave-up' };
  const cells = at.map((row) => row.map((c) => c.findIndex((l) => r.model![l >> 1])));
  if (!fits(tiles, cells, wrap)) throw new Error('the tiling does not match');
  return { status: 'tiled', cells };
}
export function fits(tiles: readonly Tile[], cells: readonly (readonly number[])[], wrap = false): boolean {
  const h = cells.length;
  const w = cells[0].length;
  return cells.every((row, r) => row.every((t, c) => (c + 1 < w || wrap ? tiles[t][1] === tiles[row[(c + 1) % w]][3] : true) && (r + 1 < h || wrap ? tiles[t][2] === tiles[cells[(r + 1) % h][c]][0] : true)));
}
/** The smallest repeating patch with sides up to `max`, and how many smaller sizes were left unsettled after `maxConflicts` dead ends each. */
export function repeating(tiles: readonly Tile[], max: number, maxConflicts = 3000): { block: { w: number; h: number; cells: number[][] } | null; unsettled: number } {
  let unsettled = 0;
  const sizes = Array.from({ length: max * max }, (_, i) => [1 + (i % max), 1 + Math.floor(i / max)] as const).sort((a, b) => a[0] * a[1] - b[0] * b[1] || a[0] - b[0]);
  for (const [w, h] of sizes) {
    const p = tilePatch(tiles, w, h, true, { maxConflicts });
    if (p.status === 'tiled') return { block: { w, h, cells: p.cells }, unsettled };
    if (p.status === 'gave-up') unsettled++;
  }
  return { block: null, unsettled };
}
/** Jeandel and Rao's eleven tiles (2015): they cover the plane but never repeat, and no set of ten or fewer does that. As listed by Labbé (arXiv 1808.07768). */
export const JEANDEL_RAO: readonly Tile[] = ([
  // Right, top, left, bottom.
  [2, 4, 2, 1], [2, 2, 2, 0], [1, 1, 3, 1], [1, 2, 3, 2], [3, 1, 3, 3], [0, 1, 3, 1],
  [0, 0, 0, 1], [3, 1, 0, 2], [0, 2, 1, 2], [1, 2, 1, 4], [3, 3, 1, 2],
] as const).map(([right, top, left, bottom]): Tile => [top, right, bottom, left]);
