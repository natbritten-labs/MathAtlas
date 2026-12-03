/**
 * Loops in the plane and on the torus, for "The Fundamental Group" demos.
 *
 * A loop is a closed polyline: a list of points, read as closed (the last point joins back to the
 * first). From it we compute the invariants the lesson is about:
 *   - the winding number round a puncture, by adding up the signed angles each segment turns
 *     through (an exact multiple of 2π for a closed curve), with an error if the curve hits the point;
 *   - the word in the free group traced in a plane with several punctures: a cut runs straight up
 *     from each puncture to infinity, and crossing cut j right to left writes the j-th letter, left to
 *     right its inverse; freely reduced (`groups.ts`), that word is the loop's class in π₁;
 *   - the class (p, q) of a loop on the flat torus, from a path drawn in the plane that covers it;
 *   - homotopies that deform a loop into the standard loop of its class (k turns round a circle, or a
 *     straight line on the torus), which is how the demos show two loops with the same invariant
 *     really are the same;
 *   - a summary of π₁ for a surface glued from a polygon word (presentation, H₁, order).
 */

import { abelianise, enumerateCosets, formatAbelian, reduce, type Presentation, type Word } from './groups';
import { analyseSurface, type EdgeLabel, type SurfaceInfo } from './surfaces';

export interface Point {
  x: number;
  y: number;
}

const TAU = 2 * Math.PI;

const finite = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y);

/** Distance from p to the segment ab. */
function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
}

/** The signed angle (−π, π] turned through going from a to b, seen from c. */
function turn(a: Point, b: Point, c: Point): number {
  const ax = a.x - c.x;
  const ay = a.y - c.y;
  const bx = b.x - c.x;
  const by = b.y - c.y;
  return Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
}

/** Check a loop is usable and keeps `clearance` away from every point in `avoid`. */
function checkLoop(path: readonly Point[], avoid: readonly Point[], clearance: number, names?: readonly string[]): string | null {
  if (path.length === 0) return 'the loop is empty';
  if (!path.every(finite)) return 'the loop has a point that is not a number';
  for (let j = 0; j < avoid.length; j++) {
    const c = avoid[j];
    for (let i = 0; i < path.length; i++) {
      if (segmentDistance(c, path[i], path[(i + 1) % path.length]) < clearance) {
        return names ? `the loop passes through the puncture ${names[j] ?? j + 1}` : 'the loop passes through the puncture';
      }
    }
  }
  return null;
}

/**
 * How many times the closed polyline goes anticlockwise round `centre` (negative for clockwise).
 * Returns an error if any segment comes within `clearance` of the centre, where the count is not
 * defined.
 */
export function windingNumber(path: readonly Point[], centre: Point, clearance = 1e-9): { winding: number } | { error: string } {
  const bad = checkLoop(path, [centre], clearance);
  if (bad) return { error: bad };
  let total = 0;
  for (let i = 0; i < path.length; i++) total += turn(path[i], path[(i + 1) % path.length], centre);
  return { winding: Math.round(total / TAU) + 0 };
}

// ---------------------------------------------------------------------------------------------
// Words from cut crossings

interface Crossing {
  /** Which segment of the loop (segment i runs from point i to point i + 1, the last one back to the start). */
  segment: number;
  /** Where on the segment, 0 to 1. */
  t: number;
  at: Point;
  /** The letter written: puncture j gives j + 1 (right to left across its cut) or −(j + 1). */
  letter: number;
  /** Distance along the loop from its start. */
  distance: number;
}

export interface CutWord {
  /** The letters in the order they were crossed, before any cancelling. */
  letters: Word;
  crossings: Crossing[];
  /** The freely reduced word: the loop's class in the free group π₁. */
  reduced: Word;
  /** The length of the loop. */
  length: number;
}

/**
 * The word a loop writes in a plane with punctures, read from where it crosses the cuts that run
 * straight up from each puncture. Crossing a cut right to left (the way an anticlockwise turn round
 * the puncture crosses it) writes the letter, left to right its inverse. Points exactly on a cut are
 * counted as lying to its right, so a crossing through a vertex is counted once.
 */
export function cutWord(path: readonly Point[], punctures: readonly Point[], clearance = 1e-9): CutWord | { error: string } {
  const bad = checkLoop(path, punctures, clearance, punctures.map((_, j) => String(j + 1)));
  if (bad) return { error: bad };
  const crossings: Crossing[] = [];
  let distance = 0;
  const n = path.length;
  for (let i = 0; i < n; i++) {
    const a = path[i];
    const b = path[(i + 1) % n];
    const here: Crossing[] = [];
    punctures.forEach((c, j) => {
      if (a.x < c.x === b.x < c.x) return;
      const t = (c.x - a.x) / (b.x - a.x);
      const y = a.y + t * (b.y - a.y);
      if (y <= c.y) return;
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      here.push({ segment: i, t, at: { x: c.x, y }, letter: b.x < a.x ? j + 1 : -(j + 1), distance: distance + t * seg });
    });
    here.sort((u, v) => u.t - v.t);
    crossings.push(...here);
    distance += Math.hypot(b.x - a.x, b.y - a.y);
  }
  const letters = crossings.map((c) => c.letter);
  return { letters, crossings, reduced: reduce(letters), length: distance };
}

/**
 * For each letter of a word, the index of the letter it cancels against in free reduction, or −1 if
 * it survives. The surviving letters, in order, are exactly `reduce(w)`.
 */
export function reductionPartners(w: readonly number[]): number[] {
  const partner = new Array<number>(w.length).fill(-1);
  const stack: number[] = [];
  for (let i = 0; i < w.length; i++) {
    const top = stack[stack.length - 1];
    if (stack.length && w[top] === -w[i]) {
      partner[i] = top;
      partner[top] = i;
      stack.pop();
    } else stack.push(i);
  }
  return partner;
}

/**
 * A loop from `base` that realises a word: for each letter it runs out along a spoke, goes once round
 * that letter's puncture (anticlockwise for the letter, clockwise for its inverse) and comes back. The
 * base point must lie below every puncture, so the spokes miss the cuts. Spokes and circles are
 * slightly staggered so that repeated letters can be told apart.
 */
export function loopFromWord(word: readonly number[], punctures: readonly Point[], base: Point, radius = 0.45): Point[] {
  const out: Point[] = [{ ...base }];
  const steps = 48;
  word.forEach((x, k) => {
    const c = punctures[Math.abs(x) - 1];
    if (!c) return;
    const offset = Math.max(-0.5, Math.min(0.5, 0.16 * (k - (word.length - 1) / 2)));
    const r = radius * (1 - 0.1 * (k % 3));
    const start = -Math.PI / 2 + offset;
    for (let s = 0; s <= steps; s++) {
      const a = start + Math.sign(x) * (TAU * s) / steps;
      out.push({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });
    }
    out.push({ ...base });
  });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Deforming a loop round one puncture to its standard form

export interface PolarHomotopy {
  winding: number;
  /** The loop at stage s of the deformation: s = 0 is the loop itself, s = 1 the standard loop. */
  at(s: number): Point[];
}

/**
 * Deform a loop based at path[0] into the standard loop of its class round `centre`: k turns of a
 * circle through the base point (squeezed a little in the middle so the turns can be seen), or the
 * base point itself when k = 0. It works in polar coordinates, blending log-radius and the
 * continuously lifted angle, which is the lifting argument behind π₁(circle) = ℤ: the radius never
 * reaches zero, so the loop never crosses the puncture, and the total angle stays 2πk throughout.
 */
export function polarHomotopy(path: readonly Point[], centre: Point, clearance = 1e-9): PolarHomotopy | { error: string } {
  const w = windingNumber(path, centre, clearance);
  if ('error' in w) return w;
  const k = w.winding;
  // Densify so that no step turns through more than 0.15 rad: then no chord of any stage crosses the centre.
  const pts: Point[] = [];
  const n = path.length;
  for (let i = 0; i < n; i++) {
    const a = path[i];
    const b = path[(i + 1) % n];
    const m = Math.max(1, Math.ceil(Math.abs(turn(a, b, centre)) / 0.15));
    for (let j = 0; j < m; j++) pts.push({ x: a.x + ((b.x - a.x) * j) / m, y: a.y + ((b.y - a.y) * j) / m });
  }
  pts.push({ ...path[0] });
  const logR: number[] = [];
  const theta: number[] = [];
  const dist: number[] = [0];
  pts.forEach((p, i) => {
    logR.push(Math.log(Math.hypot(p.x - centre.x, p.y - centre.y)));
    theta.push(i === 0 ? Math.atan2(p.y - centre.y, p.x - centre.x) : theta[i - 1] + turn(pts[i - 1], p, centre));
    if (i > 0) dist.push(dist[i - 1] + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y));
  });
  const total = dist[dist.length - 1];
  const theta0 = theta[0];
  const logR0 = logR[0];
  const stdTheta: number[] = [];
  const stdLogR: number[] = [];
  pts.forEach((_, i) => {
    const t = total > 0 ? dist[i] / total : i / Math.max(1, pts.length - 1);
    stdTheta.push(theta0 + TAU * k * t);
    stdLogR.push(logR0 + (k === 0 ? 0 : Math.log(1 - 0.22 * Math.sin(Math.PI * t))));
  });
  return {
    winding: k,
    at(s: number) {
      const u = Math.max(0, Math.min(1, Number.isFinite(s) ? s : 0));
      return pts.map((_, i) => {
        const th = (1 - u) * theta[i] + u * stdTheta[i];
        const r = Math.exp((1 - u) * logR[i] + u * stdLogR[i]);
        return { x: centre.x + r * Math.cos(th), y: centre.y + r * Math.sin(th) };
      });
    },
  };
}

/** Do loop u, then loop v (moved so it starts where u ends). Both are based loops, so at a common base point nothing moves. */
export function composeLoops(u: readonly Point[], v: readonly Point[]): Point[] {
  if (u.length === 0) return v.map((p) => ({ ...p }));
  if (v.length === 0) return u.map((p) => ({ ...p }));
  const end = u[u.length - 1];
  const dx = end.x - v[0].x;
  const dy = end.y - v[0].y;
  return [...u.map((p) => ({ ...p })), ...v.slice(1).map((p) => ({ x: p.x + dx, y: p.y + dy }))];
}

// ---------------------------------------------------------------------------------------------
// The flat torus: the unit square with opposite sides glued, covered by the plane

/**
 * The class (p, q) of a loop on the torus, from a path drawn in the covering plane: the path must end
 * at a copy of its start, shifted by whole numbers (p, q). p counts trips across the square in the
 * direction of a, q in the direction of b.
 */
export function torusClass(path: readonly Point[], tolerance = 1e-6): { p: number; q: number } | { error: string } {
  if (path.length === 0) return { error: 'the loop is empty' };
  if (!path.every(finite)) return { error: 'the loop has a point that is not a number' };
  const a = path[0];
  const b = path[path.length - 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx - Math.round(dx)) > tolerance || Math.abs(dy - Math.round(dy)) > tolerance) return { error: 'the path does not end at a copy of the base point' };
  return { p: Math.round(dx) + 0, q: Math.round(dy) + 0 };
}

/**
 * Fold a path in the covering plane into the unit square: it is cut wherever it crosses a grid line,
 * and each piece is shifted into [0, 1]². Returns the pieces as polylines.
 */
export function foldToSquare(path: readonly Point[]): Point[][] {
  const out: Point[][] = [];
  if (path.length === 0 || !path.every(finite)) return out;
  if (path.length === 1) {
    const p = path[0];
    return [[{ x: p.x - Math.floor(p.x), y: p.y - Math.floor(p.y) }]];
  }
  let cell: [number, number] | null = null;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    const ts = [0, 1];
    for (const [u, v] of [
      [a.x, b.x],
      [a.y, b.y],
    ]) {
      if (u === v) continue;
      const lo = Math.min(u, v);
      const hi = Math.max(u, v);
      // Cap the number of grid lines considered so a wild input cannot run away.
      for (let g = Math.ceil(lo), count = 0; g <= hi && count < 1000; g++, count++) {
        const t = (g - u) / (v - u);
        if (t > 0 && t < 1) ts.push(t);
      }
    }
    ts.sort((x, y) => x - y);
    for (let j = 0; j + 1 < ts.length; j++) {
      const t0 = ts[j];
      const t1 = ts[j + 1];
      if (t1 - t0 < 1e-12) continue;
      const at = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      const mid = at((t0 + t1) / 2);
      const c: [number, number] = [Math.floor(mid.x), Math.floor(mid.y)];
      const p0 = at(t0);
      const p1 = at(t1);
      const shift = (p: Point) => ({ x: p.x - c[0], y: p.y - c[1] });
      if (cell && cell[0] === c[0] && cell[1] === c[1] && out.length) out[out.length - 1].push(shift(p1));
      else out.push([shift(p0), shift(p1)]);
      cell = c;
    }
  }
  return out;
}

/** The path resampled at n points evenly spaced by length (n copies of the start if it has no length). */
function resample(path: readonly Point[], n: number): Point[] {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  const total = cum[cum.length - 1];
  const out: Point[] = [];
  let seg = 0;
  for (let k = 0; k < n; k++) {
    const d = n === 1 ? 0 : (total * k) / (n - 1);
    while (seg < path.length - 2 && cum[seg + 1] < d) seg++;
    const a = path[seg];
    const b = path[Math.min(seg + 1, path.length - 1)];
    const len = cum[Math.min(seg + 1, path.length - 1)] - cum[seg];
    const t = len > 0 ? Math.max(0, Math.min(1, (d - cum[seg]) / len)) : 0;
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}

/**
 * Pull a path straight with its ends held fixed: at stage s, each point slides a fraction s of the way
 * to the straight segment between the ends. In the covering plane of the torus this is a homotopy of
 * loops on the torus, so it shows every loop of class (p, q) deforms to the straight one, and a loop
 * of class (0, 0) to a point.
 */
export function straightenPath(path: readonly Point[], samples = 240): ((s: number) => Point[]) | null {
  if (path.length === 0 || !path.every(finite)) return null;
  const n = Math.max(2, Math.floor(samples));
  const pts = resample(path, n);
  const a = path[0];
  const b = path[path.length - 1];
  return (s: number) => {
    const u = Math.max(0, Math.min(1, Number.isFinite(s) ? s : 0));
    return pts.map((p, i) => {
      const t = i / (n - 1);
      const lx = a.x + (b.x - a.x) * t;
      const ly = a.y + (b.y - a.y) * t;
      return { x: (1 - u) * p.x + u * lx, y: (1 - u) * p.y + u * ly };
    });
  };
}

// ---------------------------------------------------------------------------------------------
// π₁ of a surface glued from a polygon word

export interface SurfaceGroup {
  info: SurfaceInfo;
  presentation: Presentation;
  /** Edge letters that lie in the spanning tree, so collapse to the base point and give no generator. */
  treeLetters: string[];
  /** The abelianisation H₁, written out. */
  abelian: string;
  /** Number of ℤ summands of H₁: when positive, π₁ is certainly infinite. */
  abelianRank: number;
  /** The order found by coset enumeration, or null if it gave up. */
  order: number | null;
  /** Cosets defined by the enumeration (the work it did). */
  cosetsDefined: number;
  /** π₁ is trivial: the surface is simply connected. */
  simplyConnected: boolean;
}

/** Everything the "π₁ from a gluing word" demo shows, from a parsed word. */
export function surfaceGroup(edges: readonly EdgeLabel[], maxCosets = 5000): SurfaceGroup {
  const info = analyseSurface(edges);
  const presentation = info.pi1;
  const ab = abelianise(presentation);
  const enumeration = enumerateCosets(presentation, [], maxCosets);
  const letters = [...new Set(edges.map((e) => e.letter))];
  return {
    info,
    presentation,
    treeLetters: letters.filter((l) => !presentation.generators.includes(l)),
    abelian: formatAbelian(ab),
    abelianRank: ab.rank,
    order: enumeration.index,
    cosetsDefined: enumeration.defined,
    simplyConnected: enumeration.index === 1,
  };
}
