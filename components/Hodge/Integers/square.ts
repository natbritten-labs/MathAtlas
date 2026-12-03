import type { Board } from '@/components/Geometry/shared/board';
import { lerp, rotate, vec, type Vec } from '@/lib/geometry/core';
import type { SquareSurface, SurfaceId } from '@/lib/hodge/torsion';
import { INK } from '../shared/canvas';

/**
 * Drawing a square with glued sides, the loops on it, and the "round twice" animation on the projective
 * plane. World coordinates: the square is [0, 1] × [0, 1], y up.
 */

const CORNERS: Vec[] = [vec(0, 0), vec(1, 0), vec(1, 1), vec(0, 1)];
export const EDGE_COLOUR: Record<string, string> = { a: INK.loopA, b: INK.loopB };
const VERTEX_COLOURS = ['#e2e8f0', '#22d3ee', '#f472b6'];

/** A closed loop on the glued square, drawn as a straight chord between two glued boundary points. */
export interface LoopSpec {
  id: string;
  name: string;
  /** Its cellular class: integer coefficients on the edges a, b. */
  chain: number[];
  from: Vec;
  to: Vec;
}

export const LOOPS: Record<SurfaceId, LoopSpec[]> = {
  sphere: [{ id: 'corner', name: 'round the corner', chain: [0, 0], from: vec(0.6, 0), to: vec(0, 0.6) }],
  torus: [
    { id: 'across', name: 'across (like a)', chain: [1, 0], from: vec(0, 0.5), to: vec(1, 0.5) },
    { id: 'up', name: 'up (like b)', chain: [0, 1], from: vec(0.5, 0), to: vec(0.5, 1) },
  ],
  klein: [
    { id: 'across', name: 'across (like a + b)', chain: [1, 1], from: vec(0, 0.5), to: vec(1, 0.5) },
    { id: 'up', name: 'up (like b)', chain: [0, 1], from: vec(0.5, 0), to: vec(0.5, 1) },
  ],
  projective: [{ id: 'across', name: 'once across (like a + b)', chain: [1, 1], from: vec(0.3, 0), to: vec(0.7, 1) }],
};

/** Draw the square: shaded face, coloured sides with one or two arrowheads, and the glued corners. */
export function drawSquare(b: Board, surface: SquareSurface, cornerVertex: number[], fill: string) {
  b.polygon(CORNERS, { colour: 'rgba(148, 163, 184, 0.25)', width: 1, fill });
  const dirs = [vec(1, 0), vec(0, 1), vec(-1, 0), vec(0, -1)];
  surface.sides.forEach((s, k) => {
    const p = CORNERS[k];
    const q = CORNERS[(k + 1) % 4];
    const colour = EDGE_COLOUR[s.label] ?? INK.text;
    b.segment(p, q, { colour, width: 3 });
    const d = s.forward ? dirs[k] : vec(-dirs[k].x, -dirs[k].y);
    const heads = s.label === 'a' ? 1 : 2;
    for (let h = 0; h < heads; h++) {
      const centre = lerp(p, q, 0.5 + (h - (heads - 1) / 2) * 0.09);
      const tip = vec(centre.x + d.x * 0.045, centre.y + d.y * 0.045);
      const tail = vec(centre.x - d.x * 0.045, centre.y - d.y * 0.045);
      b.arrow(tail, tip, colour, 3);
    }
    // The label just outside the side.
    // Left of an anticlockwise side points into the square, so the label goes the other way.
    const out = vec(-dirs[k].y, dirs[k].x);
    const mid = lerp(p, q, 0.5);
    b.text(vec(mid.x - out.x * 0.1, mid.y - out.y * 0.1), s.label, { colour, align: 'center', dy: 4, font: 'bold 14px ui-sans-serif, system-ui' });
  });
  CORNERS.forEach((c, k) => {
    const v = cornerVertex[k];
    b.point(c, VERTEX_COLOURS[v % VERTEX_COLOURS.length], 5);
  });
}

/** The corner colours, so a legend can name the vertices. */
export const vertexColour = (v: number) => VERTEX_COLOURS[v % VERTEX_COLOURS.length];

/** A point a fraction t along a polyline (by length). */
function along(points: Vec[], t: number): Vec {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
  const total = lengths.reduce((s, x) => s + x, 0);
  let target = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (target <= lengths[i] || i === lengths.length - 1) return lerp(points[i], points[i + 1], lengths[i] > 0 ? Math.min(1, target / lengths[i]) : 0);
    target -= lengths[i];
  }
  return points[points.length - 1];
}

const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/** Number of phases in the projective-plane animation: once, twice, slide, turn, fill. */
export const TWICE_PHASES = 5;

export const TWICE_CAPTIONS = [
  'Once across: the loop closes up, because the two ends are glued.',
  'Round again: the same loop twice, the class 2c.',
  'Slide each pass onto the edges: the bottom and the right side.',
  'Turn the second pass a half-turn about the centre: the gluing carries it onto the top and the left side.',
  'Together they run once round the whole boundary, a b a b: the edge of the square. Twice the loop bounds.',
];

/**
 * The projective-plane animation at time t ∈ [0, 5]: the chord from A to its glued partner B traversed
 * once and twice, both passes slid onto the lower route A → (1, 0) → (1, 1) → B, the second pass turned
 * by π about the centre (the gluing (x, y) ↦ (1 − x, 1 − y) on the boundary), and the square filled.
 */
export function drawTwice(b: Board, loop: LoopSpec, t: number) {
  const A = loop.from;
  const B = loop.to;
  const lower = [A, vec(1, 0), vec(1, 1), B];
  const centre = vec(0.5, 0.5);
  const N = 60;
  const slide = smooth(t - 2);
  const turn = smooth(t - 3) * Math.PI;
  const pass = (rotation: number) => {
    const pts: Vec[] = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      const chord = lerp(A, B, s);
      const p = lerp(chord, along(lower, s), slide);
      pts.push(rotation ? rotate(p, rotation, centre) : p);
    }
    return pts;
  };
  const fill = smooth(t - 4);
  if (fill > 0) b.polygon(CORNERS, { colour: 'rgba(0,0,0,0)', width: 0, fill: `rgba(34, 211, 238, ${0.28 * fill})` });

  const first = pass(0);
  const second = pass(turn);
  const traced = (pts: Vec[], upTo: number) => pts.slice(0, Math.max(1, Math.round(upTo * N)) + 1);
  if (t < 1) {
    b.path(traced(first, t), { colour: INK.loopA, width: 4 });
    b.point(along(first, t), '#ffffff', 5);
  } else {
    b.path(first, { colour: INK.loopA, width: 4 });
    if (t < 2) {
      b.path(traced(second, t - 1), { colour: INK.coexact, width: 4, dash: [7, 5] });
      b.point(along(second, t - 1), '#ffffff', 5);
    } else b.path(second, { colour: INK.coexact, width: 4, dash: [7, 5] });
  }
  // Mark the glued end points.
  b.point(A, INK.accent, 6);
  b.point(B, INK.accent, 6);
  if (t < 2.2) {
    b.text(A, 'start', { colour: INK.accent, dy: 16, align: 'center' });
    b.text(B, 'same point', { colour: INK.accent, dy: -10, align: 'center' });
  }
}
