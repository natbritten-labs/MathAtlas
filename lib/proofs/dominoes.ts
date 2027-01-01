/**
 * The layout behind the Proof Techniques room: one domino for every square of a board, stood up in nested
 * rows, so that row n holds the nth number of a sum and, once it has fallen, completes a larger figure.
 *
 *  - `odds`: nested Ls. Row n is the L of squares (u, v) whose larger coordinate is n. The dominoes of its
 *    two arms fall outwards, away from the corner of the board. The piece where the arms meet stands on its
 *    point, across the diagonal, and falls along it. Its two wings reach behind the last domino of each arm
 *    of the next L, and the last domino of each arm of its own L falls against its wings.
 *  - `triangle`: row n holds n + 1 dominoes side by side, set half a place over from the row before.
 *
 * Rows are counted from 0 here and from 1 in everything that is shown. Lengths are in places of the closest
 * layout, where one square of the board is 1 wide.
 */
import { checkSumFormula, parseExpression, type ExpPoly } from './inductionAlgebra';
import { SUM_PRESETS } from './induction';

export type Layout = 'odds' | 'triangle';
type Arm = 'u' | 'v' | 'corner';
export interface Piece { row: number; at: number; arm: Arm }

/** An arm domino: `foot` is how far inside its square the edge lies on which it turns */
export const TILE = { tall: 0.97, wide: 0.87, thick: 0.1, foot: 0.04 };
/** The corner piece: a square tile stood on one point, with that point cut off so that it has an edge to stand on */
export const CORNER = { side: 0.94, foot: 0.05, cut: 0.06, thick: 0.1 };
const HALF = Math.SQRT1_2;

/** Every piece of one row, square by square along the row */
export function* rowPieces(layout: Layout, row: number): Generator<Piece> {
  if (layout === 'triangle') {
    for (let at = 0; at <= row; at++) yield { row, at, arm: 'u' };
    return;
  }
  for (let v = 0; v < row; v++) yield { row, at: v, arm: 'u' };
  yield { row, at: row, arm: 'corner' };
  for (let u = row - 1; u >= 0; u--) yield { row, at: u, arm: 'v' };
}

/** Counts pieces row by row, and remembers the totals */
export function createTally(layout: Layout) {
  const sizes: number[] = [];
  const totals = [0];
  const reach = (rows: number) => {
    while (sizes.length < rows) {
      let size = 0;
      for (const piece of rowPieces(layout, sizes.length)) if (piece.row === sizes.length) size++;
      sizes.push(size);
      totals.push(totals[totals.length - 1] + size);
    }
  };
  return {
    /** Pieces in one row, counted from 0 */
    size(row: number) { reach(row + 1); return sizes[row]; },
    /** Pieces in the first `rows` rows */
    total(rows: number) { reach(rows); return totals[rows]; },
  };
}

type V3 = [number, number, number];
/** A box in space: its middle, its three directions and half its size along each */
export interface Box { middle: V3; axes: [V3, V3, V3]; half: V3 }

/** Where a piece is when it has turned by `angle` from upright. Places are (u, height, v). */
export function boxOf(layout: Layout, { row, at, arm }: Piece, angle: number, pitch: number): Box {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  if (arm === 'corner') {
    // The full square, with the cut point still on it. Only tests and taps use this box, and the missing point is under the floor.
    const d = row * pitch + CORNER.foot;
    const r = CORNER.side * HALF - CORNER.cut;
    const turn = CORNER.cut * HALF;
    const away: V3 = [HALF * s, c, HALF * s];
    const out: V3 = [HALF * c, -s, HALF * c];
    const side: V3 = [HALF, 0, -HALF];
    const middle: V3 = [0, 1, 2].map((i) => (i === 1 ? 0 : d + turn) + away[i] * r - out[i] * CORNER.thick / 2) as V3;
    const edge = (k: number) => away.map((v, i) => (v + k * side[i]) * HALF) as V3;
    return { middle, axes: [edge(1), edge(-1), out], half: [CORNER.side / 2, CORNER.side / 2, CORNER.thick / 2] };
  }
  const pivot = row * pitch + TILE.foot;
  const along = (at + 0.5 - (layout === 'triangle' ? (row + 1) / 2 : 0)) * pitch;
  const reach = pivot + s * TILE.tall / 2 - c * TILE.thick / 2;
  const height = c * TILE.tall / 2 + s * TILE.thick / 2;
  const place = (a: number, h: number, b: number): V3 => (arm === 'u' ? [a, h, b] : [b, h, a]);
  return {
    middle: place(reach, height, along),
    axes: [place(0, 0, 1), place(s, c, 0), place(c, -s, 0)],
    half: [TILE.wide / 2, TILE.tall / 2, TILE.thick / 2],
  };
}

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** How deep two boxes lie in one another, by the separating axis theorem: 0 or less if they are apart */
export function depth(a: Box, b: Box): number {
  const between: V3 = [b.middle[0] - a.middle[0], b.middle[1] - a.middle[1], b.middle[2] - a.middle[2]];
  let least = Infinity;
  const tryAxis = (axis: V3) => {
    const size = Math.hypot(...axis);
    if (size < 1e-9) return;
    let reach = 0;
    for (const box of [a, b]) for (let i = 0; i < 3; i++) reach += box.half[i] * Math.abs(dot(box.axes[i], axis));
    least = Math.min(least, (reach - Math.abs(dot(between, axis))) / size);
  };
  for (const box of [a, b]) box.axes.forEach(tryAxis);
  for (const p of a.axes) for (const q of b.axes) tryAxis(cross(p, q));
  return least;
}

/** One push: the rows from `from` up to, and not including, `to` fall. Null if nothing ends the wave. */
export interface Run { from: number; to: number | null }

/**
 * Which rows a push brings down. Each row needs the one before it: the wave ends at the first row that has
 * been taken away or has already fallen, and it does not get past the first row if the step does not reach.
 */
export function runFrom(start: number, reaches: boolean, blocked: Iterable<number>): Run | null {
  let end = Infinity;
  for (const row of blocked) {
    if (row === start) return null;
    if (row > start) end = Math.min(end, row);
  }
  if (!reaches) end = Math.min(end, start + 1);
  return { from: start, to: Number.isFinite(end) ? end : null };
}

export type ClaimId = 'odds' | 'naturals' | 'base-fails';
export interface Claim { id: ClaimId; layout: Layout; first: boolean; step: boolean }

function read(text: string): ExpPoly {
  const parsed = parseExpression(text);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.expr;
}

/** A claim of the lesson on induction, with both halves of its proof checked by the lesson's own algebra */
export function claimOf(id: ClaimId): Claim {
  const preset = SUM_PRESETS.find((p) => p.id === id)!;
  const { baseHolds, stepHolds } = checkSumFormula(read(preset.summand), read(preset.closed), preset.start);
  return { id, layout: id === 'odds' ? 'odds' : 'triangle', first: baseHolds, step: stepHolds };
}
