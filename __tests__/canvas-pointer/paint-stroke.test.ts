import { describe, expect, it } from 'vitest';
import { cancelStroke, paintCell, startStroke, type Grid } from '@/lib/fractals/paint-stroke';

const empty = (w = 6, h = 4): Grid => Array.from({ length: h }, () => Array.from({ length: w }, () => false));
const alive = (g: Grid) => g.flatMap((row, y) => row.flatMap((v, x) => (v ? [`${x},${y}`] : []))).sort();

describe('paint strokes', () => {
  it('cancelling takes back only the cells the stroke painted', () => {
    let g = empty();
    g[0][0] = true; // alive before the stroke
    const stroke = startStroke();
    g = paintCell(g, 1, 1, stroke);
    g = paintCell(g, 2, 1, stroke);
    g = paintCell(g, 0, 0, stroke); // already alive: not the stroke's to take back
    g = paintCell(g, 3, 1, stroke);
    expect(alive(g)).toEqual(['0,0', '1,1', '2,1', '3,1']);
    expect(alive(cancelStroke(g, stroke))).toEqual(['0,0']);
  });

  it('keeps everything when something else changed the grid after the stroke painted', () => {
    let g = empty();
    const stroke = startStroke();
    for (const x of [1, 2, 3]) g = paintCell(g, x, 1, stroke);
    // An independent change, as a tick, Step or preset makes: a new grid.
    const changed = g.map((row) => [...row]);
    changed[3][5] = true;
    expect(cancelStroke(changed, stroke)).toBe(changed);
  });

  it('after an independent change, only cells painted since then are taken back', () => {
    let g = empty();
    const stroke = startStroke();
    g = paintCell(g, 1, 1, stroke);
    g = g.map((row) => [...row]); // a tick that happens to keep the cell
    g[3][5] = true;
    g = paintCell(g, 4, 2, stroke);
    expect(alive(cancelStroke(g, stroke))).toEqual(['1,1', '5,3']);
  });

  it('gives the same result when React calls an updater twice', () => {
    const g = empty();
    const stroke = startStroke();
    const a = paintCell(g, 1, 1, stroke);
    const b = paintCell(g, 1, 1, stroke);
    expect(alive(a)).toEqual(alive(b));
    expect(alive(cancelStroke(a, stroke))).toEqual([]);
    expect(alive(cancelStroke(b, stroke))).toEqual([]);
  });

  it('ignores cells off the grid', () => {
    const g = empty();
    expect(paintCell(g, 99, 0, startStroke())).toBe(g);
  });
});
