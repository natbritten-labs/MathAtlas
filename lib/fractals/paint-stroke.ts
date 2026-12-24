import type { Sheet } from './automata';

/**
 * A paint stroke on a cellular-automaton grid that a pinch can take back.
 *
 * A stroke brings cells to life one at a time. If it is cancelled (a second
 * finger arrives, or the browser cancels the pointer for a pinch), only the
 * cells this stroke painted are cleared, and only when nothing else has
 * changed the grid since: a simulation tick, Step, Clear or a preset replaces
 * the grid, and from then on the cells painted before it belong to that new
 * state. Later painting in the same stroke starts a fresh set to take back.
 *
 * Sheets are immutable here (each change makes a new one), so "nothing else
 * changed the grid" is a check that the current grid is one this stroke made.
 * Both functions are pure apart from updating the stroke, and calling either
 * twice with the same grid (as React's StrictMode does with state updaters)
 * gives the same result.
 */

export interface PaintStroke {
  /** Cells painted since the grid last changed by other means, by their place in the sheet. */
  painted: Set<number>;
  /** Grids this stroke produced. */
  made: WeakSet<Sheet>;
}

export function startStroke(): PaintStroke {
  return { painted: new Set(), made: new WeakSet() };
}

/** Bring cell (x, y) to life as part of the stroke. */
export function paintCell(grid: Sheet, x: number, y: number, stroke: PaintStroke): Sheet {
  const k = y * grid.width + x;
  if (x < 0 || y < 0 || x >= grid.width || y >= grid.height || grid.cells[k]) return grid;
  // Something else replaced the grid since this stroke last painted:
  // the cells painted before are now part of that state.
  if (!stroke.made.has(grid)) stroke.painted.clear();
  const next = { ...grid, cells: grid.cells.slice() };
  next.cells[k] = 1;
  stroke.painted.add(k);
  stroke.made.add(next);
  return next;
}

/** Undo the stroke's own painting, if nothing else has changed the grid since. */
export function cancelStroke(grid: Sheet, stroke: PaintStroke): Sheet {
  if (stroke.painted.size === 0 || !stroke.made.has(grid)) return grid;
  const next = { ...grid, cells: grid.cells.slice() };
  for (const k of stroke.painted) next.cells[k] = 0;
  return next;
}
