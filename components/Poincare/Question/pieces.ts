import { fromBall, greatCircle, toBalls } from '@/lib/poincare/loops';
import { GLUE } from '../shared/canvas';

/**
 * Small pieces shared by the two panels of "Two balls make a 3-sphere": the colours of the two pieces
 * and of the matching marks on their boundaries, and steering a traveller by a direction drawn in a
 * ball's own picture.
 */

/** Colour of piece A (the space's own sky) and piece B. */
export const PIECE_A = '#38bdf8';
export const PIECE_B = '#a3e635';

/** Matching marks on the two boundaries: mark k has the same colour on both pieces. */
export const MARKS = [GLUE[2], GLUE[4], GLUE[5], GLUE[6], GLUE[7], '#f8fafc'];

/** A number to `digits` places with a real minus sign, and no "−0". */
export function signed(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return Number(s) === 0 ? (0).toFixed(digits) : s.replace('-', '−');
}

/** Orthonormalise d against the unit vector p; null if nothing is left. */
function tangent(p: number[], d: number[]): number[] | null {
  const along = d.reduce((s, c, i) => s + c * p[i], 0);
  const t = d.map((c, i) => c - along * p[i]);
  const n = Math.hypot(...t);
  return n > 1e-12 ? t.map((c) => c / n) : null;
}

/**
 * The unit tangent at the sphere point p that points along `direction` in the picture of the ball p is
 * in. Found by stepping a little along `direction` in that picture and mapping back; null if p is not a
 * usable point or the direction is zero.
 */
export function headingFromPicture(p: number[], direction: number[]): number[] | null {
  const here = toBalls(p);
  const len = Math.hypot(...direction);
  if (!here || !(len > 0)) return null;
  const eps = 1e-4;
  const ahead = fromBall(
    here.ball,
    here.position.map((c, i) => c + (eps * direction[i]) / len),
  );
  return tangent(p, ahead.map((c, i) => c - p[i]));
}

/** Move a distance θ along the great circle through p with unit tangent t: the new point and tangent. */
export function travel(p: number[], t: number[], theta: number): { p: number[]; t: number[] } {
  const np = greatCircle(p, t, theta);
  // The tangent is the point a quarter turn further on.
  const nt = greatCircle(p, t, theta + Math.PI / 2);
  if (!np || !nt) return { p, t };
  // Renormalise so rounding errors never pile up.
  const n = Math.hypot(...np);
  const q = np.map((v) => v / n);
  return { p: q, t: tangent(q, nt) ?? nt };
}
