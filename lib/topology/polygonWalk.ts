/**
 * Walking in a straight line on a glued polygon.
 *
 * The polygon is regular, with its edges read anticlockwise from the bottom edge. A walker leaving
 * through an edge comes back in through the edge glued to it, at the matching point, and keeps
 * going straight. If the gluing flips orientation, the walker comes back mirror-imaged: its left and
 * right swap. Unglued edges are boundary, and the walk stops there.
 */
import { type Word, letterCounts } from './surfaceWords';

export type P2 = [number, number];

/** Corners of a regular n-gon of circumradius 1 with a horizontal bottom edge, anticlockwise. */
export function polygonCorners(n: number): P2[] {
  const start = -Math.PI / 2 - Math.PI / n;
  return Array.from({ length: n }, (_, k) => {
    const a = start + (2 * Math.PI * k) / n;
    return [Math.cos(a), Math.sin(a)] as P2;
  });
}

interface WalkCrossing {
  /** Index of the edge left through. */
  from: number;
  /** Index of the edge come back in through. */
  to: number;
  label: string;
  /** True when the gluing reverses orientation, so the walker's left and right swap. */
  flips: boolean;
  at: P2;
}

export interface Walk {
  /** Straight pieces inside the polygon. */
  pieces: [P2, P2][];
  crossings: WalkCrossing[];
  end: P2;
  /** Unit heading at the end. */
  heading: P2;
  /** Number of orientation flips so far, mod 2: true means mirror-imaged. */
  mirrored: boolean;
  /** Set when the walk reached an unglued edge. */
  stoppedAt: number | null;
}

const MAX_CROSSINGS = 400;

const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
const mul = (a: P2, k: number): P2 => [a[0] * k, a[1] * k];
const dot = (a: P2, b: P2) => a[0] * b[0] + a[1] * b[1];
const cross = (a: P2, b: P2) => a[0] * b[1] - a[1] * b[0];
const unit = (a: P2): P2 => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};

/** Where each edge's partner is, or −1 for a free edge. Only one-face words are walked. */
function partners(word: Word): number[] {
  return word.map((x, k) => word.findIndex((y, m) => m !== k && y.label === x.label));
}

/**
 * Walk from `start` with heading angle `angle` (radians) for total length `length`.
 */
export function walkPolygon(word: Word, start: P2, angle: number, length: number): Walk {
  const n = word.length;
  const corners = polygonCorners(n);
  const partner = partners(word);
  const counts = letterCounts([word]);
  let pos: P2 = start;
  let dir: P2 = [Math.cos(angle), Math.sin(angle)];
  let left = Math.max(0, length);
  let mirrored = false;
  const pieces: [P2, P2][] = [];
  const crossings: WalkCrossing[] = [];
  let skipEdge = -1;
  for (let guard = 0; guard < MAX_CROSSINGS && left > 1e-12; guard++) {
    // First edge the ray leaves through.
    let best = Infinity;
    let edge = -1;
    let sAt = 0;
    for (let k = 0; k < n; k++) {
      if (k === skipEdge) continue;
      const a = corners[k];
      const b = corners[(k + 1) % n];
      const e = sub(b, a);
      const denom = cross(dir, e);
      if (Math.abs(denom) < 1e-12) continue;
      const ap = sub(a, pos);
      const tRay = cross(ap, e) / denom;
      const s = cross(ap, dir) / denom;
      if (tRay > 1e-10 && s >= -1e-9 && s <= 1 + 1e-9 && tRay < best) {
        best = tRay;
        edge = k;
        sAt = Math.min(1, Math.max(0, s));
      }
    }
    if (edge < 0) break;
    if (best >= left) {
      const end = add(pos, mul(dir, left));
      pieces.push([pos, end]);
      pos = end;
      left = 0;
      break;
    }
    const hit = add(pos, mul(dir, best));
    pieces.push([pos, hit]);
    left -= best;
    const m = partner[edge];
    if (m < 0 || counts.get(word[edge].label) !== 2) {
      pos = hit;
      return { pieces, crossings, end: pos, heading: dir, mirrored, stoppedAt: edge };
    }
    // Keep away from corners, where the gluing is not a single edge.
    const s = Math.min(1 - 1e-6, Math.max(1e-6, sAt));
    // Position along the letter's arrow.
    const tLetter = word[edge].e === 1 ? s : 1 - s;
    const sIn = word[m].e === 1 ? tLetter : 1 - tLetter;
    const a2 = corners[m];
    const b2 = corners[(m + 1) % n];
    const entry = add(a2, mul(sub(b2, a2), sIn));
    // Frames: tangent along the arrow and the outward normal.
    const frame = (k: number) => {
      const a = corners[k];
      const b = corners[(k + 1) % n];
      const along = unit(sub(b, a));
      const tangent = word[k].e === 1 ? along : mul(along, -1);
      const outward: P2 = [along[1], -along[0]]; // anticlockwise polygon: outward is to the right
      return { tangent, outward };
    };
    const f1 = frame(edge);
    const f2 = frame(m);
    const alpha = dot(dir, f1.tangent);
    const beta = dot(dir, f1.outward);
    // Leaving outward through edge k = entering inward through edge m.
    dir = unit(add(mul(f2.tangent, alpha), mul(f2.outward, -beta)));
    const flips = cross(f2.tangent, mul(f2.outward, -1)) * cross(f1.tangent, f1.outward) < 0;
    if (flips) mirrored = !mirrored;
    crossings.push({ from: edge, to: m, label: word[edge].label, flips, at: hit });
    pos = entry;
    skipEdge = m;
  }
  return { pieces, crossings, end: pos, heading: dir, mirrored, stoppedAt: null };
}
