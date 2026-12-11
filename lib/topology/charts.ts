/**
 * Atlases on the circle. A chart is an open arc of the circle together with a homeomorphism onto an
 * open interval of the real line. Where two charts overlap, going down through one and back up
 * through the other is the transition map, computed here from the two charts and nothing else.
 */

export interface Chart {
  name: string;
  /** Is the point at angle θ in this chart's domain? */
  contains: (theta: number) => boolean;
  /** The coordinate of the point at angle θ. */
  coord: (theta: number) => number;
  /** The angle of the point with this coordinate. */
  inverse: (c: number) => number;
  /** Arcs [from, to] of angles covered, for drawing. */
  arcs: [number, number][];
  /** Single points the chart leaves out, where its coordinate jumps or runs off to infinity. */
  cuts: number[];
}

export type AtlasKind = 'stereographic' | 'angle' | 'projection';

const TAU = 2 * Math.PI;
const norm = (theta: number) => ((theta % TAU) + TAU) % TAU;
const near = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1e-9;

/**
 * Stereographic projection from the north pole N = (0, 1) onto the horizontal axis:
 * (x, y) ↦ x / (1 − y). From the south pole: x / (1 + y).
 */
export const stereoNorth: Chart = {
  name: 'from N',
  contains: (t) => !near(t, Math.PI / 2),
  coord: (t) => Math.cos(t) / (1 - Math.sin(t)),
  inverse: (c) => Math.atan2((c * c - 1) / (c * c + 1), (2 * c) / (c * c + 1)),
  arcs: [[Math.PI / 2, Math.PI / 2 + TAU]],
  cuts: [Math.PI / 2],
};

export const stereoSouth: Chart = {
  name: 'from S',
  contains: (t) => !near(t, -Math.PI / 2),
  coord: (t) => Math.cos(t) / (1 + Math.sin(t)),
  inverse: (c) => Math.atan2((1 - c * c) / (c * c + 1), (2 * c) / (c * c + 1)),
  arcs: [[-Math.PI / 2, -Math.PI / 2 + TAU]],
  cuts: [-Math.PI / 2],
};

/** Angle measured in (−π, π), missing the point (−1, 0); and in (0, 2π), missing (1, 0). */
const angleA: Chart = {
  name: 'θ in (−π, π)',
  contains: (t) => !near(t, Math.PI),
  coord: (t) => Math.atan2(Math.sin(t), Math.cos(t)),
  inverse: (c) => c,
  arcs: [[-Math.PI, Math.PI]],
  cuts: [Math.PI],
};

const angleB: Chart = {
  name: 'θ in (0, 2π)',
  contains: (t) => !near(t, 0),
  coord: (t) => norm(t),
  inverse: (c) => c,
  arcs: [[0, TAU]],
  cuts: [0],
};

/** The four half-circle charts: upper and lower halves use x, right and left halves use y. */
const half = (name: string, centre: number, useX: boolean, sign: 1 | -1): Chart => ({
  name,
  contains: (t) => Math.cos(t - centre) > 1e-9,
  coord: (t) => (useX ? Math.cos(t) : Math.sin(t)),
  inverse: (c) => (useX ? Math.atan2(sign * Math.sqrt(Math.max(0, 1 - c * c)), c) : Math.atan2(c, sign * Math.sqrt(Math.max(0, 1 - c * c)))),
  arcs: [[centre - Math.PI / 2, centre + Math.PI / 2]],
  cuts: [],
});

export const ATLASES: Record<AtlasKind, Chart[]> = {
  stereographic: [stereoNorth, stereoSouth],
  angle: [angleA, angleB],
  projection: [half('upper, x', Math.PI / 2, true, 1), half('right, y', 0, false, 1), half('lower, x', -Math.PI / 2, true, -1), half('left, y', Math.PI, false, -1)],
};

/** Does every point of the circle lie in some chart? Checked on a fine grid plus the special points. */
export function covers(charts: Chart[]): boolean {
  const special = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const samples = [...special, ...Array.from({ length: 720 }, (_, k) => (TAU * k) / 720)];
  return samples.every((t) => charts.some((c) => c.contains(t)));
}

/**
 * The transition map from chart i to chart j, sampled over their overlap as (coordinate in i,
 * coordinate in j) pairs, split into pieces wherever the overlap is not connected.
 */
export function transition(ci: Chart, cj: Chart, samples = 720): [number, number][][] {
  const pieces: [number, number][][] = [];
  let current: [number, number][] = [];
  const cuts = [...ci.cuts, ...cj.cuts].map(norm);
  let prevT = -Infinity;
  // Start just after a left-out point, so a piece never wraps round the end of the sweep.
  const start = cuts.length ? cuts[0] : -Math.PI;
  for (let k = 0; k <= samples; k++) {
    const t = start + (TAU * (k + 0.5)) / (samples + 1);
    if (ci.contains(t) && cj.contains(t)) {
      const a = ci.coord(t);
      const b = cj.coord(t);
      // A left-out point between this sample and the last splits the overlap.
      const crossed = cuts.some((c) => [c - TAU, c, c + TAU, c + 2 * TAU].some((x) => x > prevT && x <= t));
      if (crossed && current.length) {
        pieces.push(current);
        current = [];
      }
      prevT = t;
      current.push([a, b]);
    } else {
      prevT = t;
      if (current.length) {
        pieces.push(current);
        current = [];
      }
    }
  }
  if (current.length) pieces.push(current);
  return pieces;
}
