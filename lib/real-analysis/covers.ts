/** Covering a stretch of the line with open intervals, and what a finite choice of them can do. */

export interface Open {
  c: number;
  r: number;
}

/**
 * Walk from left to right. At each point still bare, take the interval that covers it and reaches
 * furthest on. `gauge` gives the interval belonging to each centre. Gives up at `limit` intervals.
 */
export function finiteCover(centres: readonly number[], gauge: (x: number) => number, lo: number, hi: number, limit = 400): { chosen: Open[]; done: boolean; reached: number } {
  const all = centres.map((c) => ({ c, r: gauge(c) })).filter((o) => o.r > 0);
  const chosen: Open[] = [];
  let at = lo;
  // `at` itself is not covered yet
  while (chosen.length < limit) {
    let best: Open | null = null;
    for (const o of all) if (o.c - o.r < at && o.c + o.r > at && (!best || o.c + o.r > best.c + best.r)) best = o;
    if (!best) return { chosen, done: false, reached: at };
    chosen.push(best);
    at = best.c + best.r;
    if (at > hi) return { chosen, done: true, reached: hi };
  }
  return { chosen, done: false, reached: at };
}

/**
 * Cover (0, 1] from the right with the intervals (c/2, 3c/2) of its own points: each stops short of 0.
 * Returns how many are needed to get below `floor`.
 */
export function openEndCover(floor: number): Open[] {
  const out: Open[] = [];
  let at = 1;
  while (at >= floor && out.length < 2000) {
    // the interval (c/2, 3c/2) that still holds `at` and reaches lowest has 3c/2 just above it
    const c = Math.min(1, (at / 1.5) * 1.0001);
    out.push({ c, r: c / 2 });
    at = c / 2;
  }
  return out;
}

/** Is every point of [lo, hi] inside one of the open intervals? If not, a bare point. */
export function bareSpot(list: readonly Open[], lo: number, hi: number): number | null {
  const sorted = [...list].filter((o) => o.r > 0).sort((a, b) => a.c - a.r - (b.c - b.r));
  let at = lo;
  for (const o of sorted) {
    if (o.c - o.r >= at) break;
    if (o.c + o.r > at) at = o.c + o.r;
    if (at > hi) return null;
  }
  return at > hi ? null : at;
}

/** Lebesgue's number: every stretch shorter than this lies inside one interval of the cover. Found from the overlaps of a finite cover in order. */
export function lebesgueNumber(chosen: readonly Open[], lo: number, hi: number): number {
  // For each x, how far to the nearest edge of the best interval around it; worst x is where two of these cross
  const depth = (x: number) => Math.max(...chosen.map((o) => o.r - Math.abs(x - o.c)));
  const spots = [lo, hi];
  for (const a of chosen) for (const b of chosen) if (a.c < b.c) spots.push((a.c + a.r + b.c - b.r) / 2);
  return 2 * Math.min(...spots.filter((x) => x >= lo && x <= hi).map(depth));
}
