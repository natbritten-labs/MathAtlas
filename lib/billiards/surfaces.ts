/**
 * Straight-line flow on the surfaces that billiard tables unfold to.
 *
 * The square [0, 1]² unfolds to the torus [0, 2]² with opposite sides glued:
 * a billiard path is a straight line on the torus, folded back by
 * x ↦ distance to the nearest even integer. A line of rational slope p/q
 * closes; an irrational one never does and fills the torus evenly.
 *
 * The L-shaped room — three unit squares — unfolds the same way, by
 * reflecting in its two outer walls, to a plus-shaped surface made of four
 * copies of the L: [−1, 1] × [−2, 2] ∪ [−2, 2] × [−1, 1], each edge glued to
 * the parallel edge opposite it. That surface has genus 2 and one cone point
 * of angle 6π. Fold with (x, y) ↦ (|x|, |y|) to get back the billiard path.
 */

import type { Vec } from './table';

/** Fold a point of the unfolded plane back into the unit square. */
export function foldToSquare(p: Vec): Vec {
  const f = (t: number) => {
    const m = ((t % 2) + 2) % 2;
    return m <= 1 ? m : 2 - m;
  };
  return { x: f(p.x), y: f(p.y) };
}

/** Row and column extents of the plus-shaped surface at a given y (or x). */
function span(t: number): number {
  return Math.abs(t) < 1 ? 2 : 1;
}

/**
 * Follow a straight line on the plus-shaped surface for a distance `length`.
 * Returns the polyline pieces (a new piece starts at each gluing).
 */
export function plusFlow(start: Vec, dir: Vec, length: number): Vec[][] {
  const l = Math.hypot(dir.x, dir.y);
  const d = { x: dir.x / l, y: dir.y / l };
  const pieces: Vec[][] = [];
  let p = { ...start };
  let piece: Vec[] = [p];
  let left = length;
  for (let guard = 0; guard < 100000 && left > 1e-12; guard++) {
    // Distance to the wall of the current row (horizontal motion) and column (vertical motion).
    // Look a hair ahead so a point sitting on |y| = 1 belongs to the row it is entering.
    const xMax = span(p.y + 1e-9 * d.y);
    const yMax = span(p.x + 1e-9 * d.x);
    let tx = Infinity;
    let ty = Infinity;
    if (d.x > 1e-15) tx = (xMax - p.x) / d.x;
    else if (d.x < -1e-15) tx = (-xMax - p.x) / d.x;
    if (d.y > 1e-15) ty = (yMax - p.y) / d.y;
    else if (d.y < -1e-15) ty = (-yMax - p.y) / d.y;
    // The row or column can also change when crossing |y| = 1 or |x| = 1 inside the plus.
    const crossings = [1, -1].flatMap((c) => [
      d.y !== 0 ? (c - p.y) / d.y : Infinity,
      d.x !== 0 ? (c - p.x) / d.x : Infinity,
    ]);
    const tc = Math.min(...crossings.filter((t) => t > 1e-12));
    const t = Math.min(tx, ty, tc, left);
    p = { x: p.x + t * d.x, y: p.y + t * d.y };
    left -= t;
    piece.push(p);
    if (t === tx || t === ty) {
      // glue to the opposite parallel edge
      if (t === tx) p = { x: p.x > 0 ? p.x - 2 * xMax : p.x + 2 * xMax, y: p.y };
      if (t === ty) p = { x: p.x, y: p.y > 0 ? p.y - 2 * yMax : p.y + 2 * yMax };
      pieces.push(piece);
      piece = [p];
    }
  }
  pieces.push(piece);
  return pieces;
}

/** Fold the plus-shaped surface onto the L-shaped room [0, 2]² minus (1, 2]². */
export const foldToL = (p: Vec): Vec => ({ x: Math.abs(p.x), y: Math.abs(p.y) });
