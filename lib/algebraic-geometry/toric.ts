/** Smooth complete toric surfaces: a ring of arrows, and a polygon with one edge for each arrow. */
export interface Edge {
  /** The arrow, pointing inwards at right angles to the edge. */
  v: readonly [number, number];
  /** The edge lies on the line v·x = −h. */
  h: number;
}
export type Toric = readonly Edge[];
const at = <T,>(a: readonly T[], i: number) => a[((i % a.length) + a.length) % a.length];

export const STARTS: { name: string; edges: Toric }[] = [
  { name: 'The plane', edges: [{ v: [1, 0], h: 1 }, { v: [0, 1], h: 1 }, { v: [-1, -1], h: 1 }] },
  { name: 'A line times a line', edges: [{ v: [1, 0], h: 1 }, { v: [0, 1], h: 1 }, { v: [-1, 0], h: 1 }, { v: [0, -1], h: 1 }] },
  { name: 'A twisted ruled surface', edges: [{ v: [1, 0], h: 1.3 }, { v: [0, 1], h: 0.7 }, { v: [-1, 2], h: 2.2 }, { v: [0, -1], h: 0.7 }] },
];
/** How often each boundary curve meets a nudged copy of itself: its neighbours add up to −(this) times its arrow. */
export function selfMeeting(t: Toric, i: number): number {
  const [a, b, v] = [at(t, i - 1).v, at(t, i + 1).v, at(t, i).v];
  const s = [a[0] + b[0], a[1] + b[1]];
  return -(v[0] !== 0 ? s[0] / v[0] : s[1] / v[1]) + 0;
}
/** The corner shared by edge i and the next one. */
export function corner(t: Toric, i: number): [number, number] {
  const [p, q] = [at(t, i), at(t, i + 1)];
  const d = p.v[0] * q.v[1] - p.v[1] * q.v[0];
  return [(-p.h * q.v[1] + q.h * p.v[1]) / d, (-q.h * p.v[0] + p.h * q.v[0]) / d];
}
/** Length of an edge, counted in steps of its shortest whole-number vector. */
export function edgeLength(t: Toric, i: number): number {
  const [a, b] = [corner(t, i - 1), corner(t, i)];
  const v = at(t, i).v;
  return Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.hypot(...v);
}
/** Blows up the point at a corner: the corner is cut off by a new edge. */
export function cut(t: Toric, i: number): Toric {
  const [p, q] = [at(t, i), at(t, i + 1)];
  const j = ((i % t.length) + t.length) % t.length;
  const room = 0.4 * Math.min(edgeLength(t, i), edgeLength(t, i + 1));
  const edge: Edge = { v: [p.v[0] + q.v[0], p.v[1] + q.v[1]], h: p.h + q.h - room };
  return [...t.slice(0, j + 1), edge, ...t.slice(j + 1)];
}
/** A boundary curve can be shrunk to a smooth point exactly when it meets itself −1 times. */
export const canShrink = (t: Toric, i: number) => t.length > 3 && selfMeeting(t, i) === -1;
export const shrink = (t: Toric, i: number): Toric => (canShrink(t, i) ? t.filter((_, k) => k !== i) : t);
export const isMinimal = (t: Toric) => !t.some((_, i) => canShrink(t, i));
/** Which minimal surface this is, if it is one. */
export function nameOf(t: Toric): string | null {
  if (!isMinimal(t)) return null;
  if (t.length === 3) return 'the projective plane';
  const n = Math.max(...t.map((_, i) => Math.abs(selfMeeting(t, i))));
  return n === 0 ? 'a line times a line' : `the ruled surface with twist ${n}`;
}
