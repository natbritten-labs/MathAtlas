/**
 * The mathematics of a flock that obeys a matrix. A bird is a vector v in the unit ball, and the
 * matrix M puts it at Mv. These functions make matrices by pulling one bird, find the lines through
 * the middle that a matrix carries into themselves, and lead from one matrix to another in such a
 * way that every moment on the way is a matrix too.
 */
import { eigenvaluesSmall } from './basis';
import { eigenvectorsFor, svd } from './decompositions';
import { approxEqual, det, dot, fromColumns, identity, inverse, matMul, matVec, norm, transpose, vScale, vSub, type Matrix, type Vec } from './dense';
import { interpolateFromIdentity, rotationAxis } from './maps';

const times = (a: Matrix, b: Matrix) => matMul(a, b) as Matrix;
const mix = (a: Matrix, b: Matrix, t: number): Matrix => a.map((row, i) => row.map((x, j) => x + (b[i][j] - x) * t));

/** The matrix that multiplies each of three directions by its own number: PDP⁻¹ */
export function stretchAlong(directions: readonly Vec[], factors: readonly number[]): Matrix {
  const p = fromColumns(directions.map((d) => vScale(d, 1 / norm(d))));
  const back = inverse(p);
  if (!back) throw new Error('The three directions must not lie in one plane');
  return times(p, back.map((row, i) => vScale(row, factors[i])));
}

/** M = turn · stretch, with a proper rotation and a symmetric matrix. The stretch has a negative number in it when M mirrors. */
export function polar(m: Matrix): { turn: Matrix; stretch: Matrix } {
  const { U, S, V } = svd(m);
  const sign = det(times(U, transpose(V))) < 0 ? -1 : 1;
  const numbers = [S[0], S[1], sign * S[2]];
  const left = U.map((row) => [row[0], row[1], sign * row[2]]);
  const back = transpose(V);
  return { turn: times(left, back), stretch: times(V, back.map((row, i) => vScale(row, numbers[i]))) };
}

/** The axis and the angle, from 0 to π, of a rotation matrix */
export function axisAngle(r: Matrix): { axis: Vec; angle: number } {
  const twice = [r[2][1] - r[1][2], r[0][2] - r[2][0], r[1][0] - r[0][1]];
  const angle = Math.atan2(norm(twice) / 2, (r[0][0] + r[1][1] + r[2][2] - 1) / 2);
  if (angle < 1e-9) return { axis: [0, 1, 0], angle: 0 };
  if (Math.PI - angle > 1e-4) return { axis: vScale(twice, 1 / norm(twice)), angle };
  // At half a turn R + I is 2nnᵀ, so its longest column points along the axis
  const sum = r.map((row, i) => row.map((x, j) => x + (i === j ? 1 : 0)));
  const longest = transpose(sum).reduce((a, b) => (norm(b) > norm(a) ? b : a));
  const axis = vScale(longest, 1 / norm(longest));
  return { axis: dot(axis, twice) < 0 ? vScale(axis, -1) : axis, angle };
}

/** A fraction t of the way from one matrix to another: the rotations are turned into each other, the stretches blended */
export function between(from: Matrix, to: Matrix, t: number): Matrix {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const [a, b] = [polar(from), polar(to)];
  const { axis, angle } = axisAngle(times(b.turn, transpose(a.turn)));
  return times(times(rotationAxis(axis, angle * t)!, a.turn), mix(a.stretch, b.stretch, t));
}

/**
 * A fraction t of the matrix A acting. It goes straight from I to A, so a bird on an eigenvector
 * never leaves its line on the way. Only a rotation is turned instead, which keeps its axis too.
 */
export function partOf(a: Matrix, t: number): Matrix {
  const rotation = approxEqual(matMul(a, transpose(a)) as Matrix, identity(3), 1e-9) && det(a) > 0;
  return rotation ? between(identity(3), a, t) : interpolateFromIdentity(a, t);
}

export interface Kept {
  /** Single lines through the middle that go into themselves, longest stretch first, with their eigenvalues */
  lines: { direction: Vec; factor: number }[];
  /** A whole plane in which every line goes into itself */
  plane: { across: [Vec, Vec]; factor: number } | null;
  /** Every line goes into itself: the matrix only makes the ball larger or smaller */
  all: boolean;
}

/** The lines through the middle that M carries into themselves: its real eigenvectors */
export function keptLines(m: Matrix): Kept {
  const groups: { value: number; count: number }[] = [];
  const scale = Math.max(1, ...m.flat().map(Math.abs));
  for (const { re, im } of eigenvaluesSmall(m)) {
    if (im !== 0) continue;
    const g = groups.find((h) => Math.abs(h.value - re) < 1e-6 * scale);
    if (g) g.count += 1;
    else groups.push({ value: re, count: 1 });
  }
  const kept: Kept = { lines: [], plane: null, all: false };
  for (const { value, count } of groups) {
    const found = eigenvectorsFor(m, value).slice(0, count);
    if (found.length === 3) kept.all = true;
    else if (found.length === 2) kept.plane = { across: [found[0], found[1]], factor: value };
    else if (found.length === 1) kept.lines.push({ direction: found[0], factor: value });
  }
  kept.lines.sort((a, b) => Math.abs(b.factor) - Math.abs(a.factor));
  return kept;
}

/**
 * Pull the bird v (a unit vector) to a new place. Of all matrices that send v there, this is the one
 * nearest to M: birds at right angles to v do not move at all.
 */
export function pull(m: Matrix, v: Vec, to: Vec): Matrix {
  const change = vSub(to, matVec(m, v) as Vec);
  return m.map((row, i) => row.map((x, j) => x + change[i] * v[j]));
}

/** How far the flock reaches up and down from its middle, and in the direction in which it reaches furthest */
export function reach(m: Matrix): { height: number; length: number } {
  return { height: norm(m[1]), length: svd(m).S[0] };
}

/** As much of the way from one matrix to another as keeps the flock out of the water and in the picture */
export function within(from: Matrix, to: Matrix, height: number, length: number): Matrix {
  const fits = (m: Matrix) => { const r = reach(m); return r.height <= height && r.length <= length; };
  if (fits(to)) return to;
  let [low, high] = [0, 1];
  for (let i = 0; i < 18; i++) {
    const middle = (low + high) / 2;
    if (fits(mix(from, to, middle))) low = middle;
    else high = middle;
  }
  return mix(from, to, low);
}

/** A flock that has become very thin is taken to be flat */
export function pressFlat(m: Matrix, thin: number): Matrix {
  const { U, S, V } = svd(m);
  if (S[2] > thin) return m;
  const back = transpose(V);
  return times(U, [vScale(back[0], S[0]), vScale(back[1], S[1]), [0, 0, 0]]);
}
