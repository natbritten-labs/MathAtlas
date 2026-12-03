/**
 * Rigid motions and symmetry, as things to compute.
 *
 *  - Mirrors: the composite of reflections in a list of lines, what two or
 *    three mirrors are predicted to make from their geometry alone (angle,
 *    gap, whether they meet in a point), and the reverse: two or three
 *    mirrors that make a given isometry.
 *  - Symmetries of a polygon, found by testing every candidate rotation about
 *    its centre and every reflection in a line through it, named r₀ … rₙ₋₁ and
 *    s₁ … sₙ, with the composition table of the group they form (cyclic Cₙ or
 *    dihedral Dₙ).
 *  - Enlargements and spiral similarities: images of a figure, a chain of
 *    repeated images, and the centre of an enlargement found from two pairs of
 *    matching points.
 *
 * Conventions follow `core.ts`: y up, angles in radians, anticlockwise
 * positive; a line is two distinct points. Lists of mirrors are applied in
 * order, the first mirror first.
 */
import {
  type Affine,
  type Isometry,
  type Line,
  type Vec,
  IDENTITY,
  add,
  apply,
  compose,
  cross,
  dilation,
  dist,
  dot,
  heading,
  length,
  normalizeAngle,
  orientedAngle,
  perp,
  projectOntoLine,
  reflection,
  rotation,
  scale,
  sub,
  translation,
  unit,
} from './core';

/* ------------------------------------------------------------------ */
/* Mirrors                                                             */
/* ------------------------------------------------------------------ */

/** The map "reflect in the first mirror, then the second, …" (the identity for no mirrors). */
export function composeReflections(mirrors: readonly Line[]): Affine {
  let m: Affine = { ...IDENTITY };
  for (const l of mirrors) m = compose(reflection(l.a, l.b), m);
  return m;
}

/** Each partial composite: after the first mirror, after the first two, and so on. */
export function reflectionChain(mirrors: readonly Line[]): Affine[] {
  const out: Affine[] = [];
  let m: Affine = { ...IDENTITY };
  for (const l of mirrors) {
    m = compose(reflection(l.a, l.b), m);
    out.push(m);
  }
  return out;
}

/** Unit direction of a line, or null if its two points coincide. */
const direction = (l: Line): Vec | null => unit(sub(l.b, l.a));

/** True if two lines are parallel to within `tol` (the sine of the angle between them). */
export function areParallel(l1: Line, l2: Line, tol = 1e-9): boolean {
  const u = direction(l1);
  const v = direction(l2);
  if (!u || !v) return false;
  return Math.abs(cross(u, v)) < tol;
}

/**
 * The angle from mirror l1 to mirror l2, anticlockwise, in [0, π): lines have
 * no arrow on them, so the angle is only defined up to a half-turn. Null if a
 * line is degenerate.
 */
export function angleBetweenMirrors(l1: Line, l2: Line): number | null {
  const u = direction(l1);
  const v = direction(l2);
  if (!u || !v) return null;
  let a = orientedAngle(u, v);
  if (a < 0) a += Math.PI;
  if (a >= Math.PI - 1e-12) a -= Math.PI;
  return Math.max(0, a);
}

/**
 * What reflecting in l1 and then l2 does, predicted from the two lines alone
 * (not from the matrices): crossing lines give a rotation about the crossing
 * point by twice the angle from l1 to l2; parallel lines give a translation by
 * twice the gap, at right angles to them, from l1 towards l2; the same line
 * twice gives the identity. Null if a line is degenerate.
 */
export function predictTwoMirrors(l1: Line, l2: Line, tol = 1e-9): Isometry | null {
  const u = direction(l1);
  const v = direction(l2);
  if (!u || !v) return null;
  if (Math.abs(cross(u, v)) < tol) {
    // From l1 to l2, at right angles to both.
    const foot = projectOntoLine(l2.a, l1.a, l1.b);
    const gap = sub(l2.a, foot);
    if (length(gap) < tol) return { kind: 'identity' };
    return { kind: 'translation', by: scale(gap, 2) };
  }
  const phi = angleBetweenMirrors(l1, l2) ?? 0;
  // The crossing point, solved directly: l1.a + s·u = l2.a + t·v.
  const s = cross(sub(l2.a, l1.a), v) / cross(u, v);
  const centre = add(l1.a, scale(u, s));
  return { kind: 'rotation', centre, angle: normalizeAngle(2 * phi) };
}

/** Where three lines meet, if they all pass through one point (to `tol`); null otherwise. */
function commonPoint(l1: Line, l2: Line, l3: Line, tol: number): Vec | null {
  const u = direction(l1);
  const v = direction(l2);
  const w = direction(l3);
  if (!u || !v || !w) return null;
  const pairs: [Line, Vec, Line, Vec, Line][] = [
    [l1, u, l2, v, l3],
    [l1, u, l3, w, l2],
    [l2, v, l3, w, l1],
  ];
  // Use the pair that crosses most decisively, and test the third line against that point.
  let best: { x: Vec; other: Line; c: number } | null = null;
  for (const [p, pu, q, qv, other] of pairs) {
    const c = Math.abs(cross(pu, qv));
    if (c < tol) continue;
    const s = cross(sub(q.a, p.a), qv) / cross(pu, qv);
    const x = add(p.a, scale(pu, s));
    if (!best || c > best.c) best = { x, other, c };
  }
  if (!best) return null;
  const d = direction(best.other)!;
  const off = Math.abs(cross(d, sub(best.x, best.other.a)));
  return off < tol ? best.x : null;
}

/**
 * The kind of motion three mirrors make, predicted from the lines alone: a
 * reflection exactly when the three lines meet in one point or are all
 * parallel, a glide reflection otherwise. Null if a line is degenerate.
 */
export function predictThreeMirrors(l1: Line, l2: Line, l3: Line, tol = 1e-9): 'reflection' | 'glide' | null {
  if (!direction(l1) || !direction(l2) || !direction(l3)) return null;
  if (areParallel(l1, l2, tol) && areParallel(l2, l3, tol)) return 'reflection';
  return commonPoint(l1, l2, l3, tol) ? 'reflection' : 'glide';
}

/** Where the three mirrors meet, or null if they do not share a point. */
export function mirrorsMeetAt(l1: Line, l2: Line, l3: Line, tol = 1e-9): Vec | null {
  return commonPoint(l1, l2, l3, tol);
}

/** Reflection in the line through p and q, followed by a slide of `distance` along it (from p towards q). */
export function glideReflection(p: Vec, q: Vec, distance: number): Affine {
  const u = unit(sub(q, p)) ?? { x: 1, y: 0 };
  return compose(translation(scale(u, distance)), reflection(p, q));
}

/**
 * Mirrors whose composite is the given isometry: none for the identity, one
 * for a reflection, two for a translation or rotation, three for a glide
 * reflection (the axis, then two mirrors across it). `near` is a point the
 * mirrors should pass close to, so they stay on the picture; `span` is the
 * distance between the two points that define each line.
 */
export function mirrorsFor(iso: Isometry, near: Vec, span = 2): Line[] {
  const half = span / 2;
  const lineAt = (through: Vec, dir: Vec): Line => ({ a: sub(through, scale(dir, half)), b: add(through, scale(dir, half)) });
  switch (iso.kind) {
    case 'identity':
      return [];
    case 'reflection': {
      const u = unit(iso.direction) ?? { x: 1, y: 0 };
      const foot = projectOntoLine(near, iso.through, add(iso.through, u));
      return [lineAt(foot, u)];
    }
    case 'translation': {
      const v = iso.by;
      const u = unit(v);
      if (!u) return [];
      const across = perp(u);
      // Mirrors at right angles to v, a quarter of v either side of `near`: the gap is half of v.
      return [lineAt(sub(near, scale(v, 0.25)), across), lineAt(add(near, scale(v, 0.25)), across)];
    }
    case 'rotation': {
      // The two mirrors sit either side of the direction towards `near`, so the figure lies between them.
      const alpha = (dist(near, iso.centre) > 1e-9 ? heading(iso.centre, near) : 0) - iso.angle / 4;
      const d1 = { x: Math.cos(alpha), y: Math.sin(alpha) };
      const d2 = { x: Math.cos(alpha + iso.angle / 2), y: Math.sin(alpha + iso.angle / 2) };
      // Both lines through the centre, with the centre at one end so the lines reach towards `near`.
      return [
        { a: iso.centre, b: add(iso.centre, scale(d1, span)) },
        { a: iso.centre, b: add(iso.centre, scale(d2, span)) },
      ];
    }
    case 'glide': {
      const u = unit(iso.direction) ?? { x: 1, y: 0 };
      const foot = projectOntoLine(near, iso.through, add(iso.through, u));
      const across = perp(u);
      return [
        lineAt(foot, u),
        lineAt(sub(foot, scale(iso.by, 0.25)), across),
        lineAt(add(foot, scale(iso.by, 0.25)), across),
      ];
    }
  }
}

/** True if two affine maps agree to within `tol` in every entry. */
export function sameMap(m: Affine, n: Affine, tol = 1e-7): boolean {
  return (
    Math.abs(m.a - n.a) < tol &&
    Math.abs(m.b - n.b) < tol &&
    Math.abs(m.c - n.c) < tol &&
    Math.abs(m.d - n.d) < tol &&
    Math.abs(m.e - n.e) < tol &&
    Math.abs(m.f - n.f) < tol
  );
}

/* ------------------------------------------------------------------ */
/* Symmetries of a polygon                                             */
/* ------------------------------------------------------------------ */

export interface Symmetry {
  kind: 'rotation' | 'reflection';
  /** Rotations: the angle turned, in [0, 2π). Reflections: the mirror's direction, in [0, π). */
  angle: number;
  map: Affine;
  /** perm[i] is the vertex that vertex i lands on. */
  perm: number[];
  /** A short name: r0 (the identity), r1 … for rotations; s1 … for reflections. Written with an underscore, for MathText. */
  name: string;
}

export interface SymmetryGroup {
  centre: Vec;
  /** Corners of the polygon actually used (duplicates and straight-through vertices removed). */
  corners: Vec[];
  /** Rotations first, by angle; then reflections, by mirror direction. Element 0 is the identity. */
  elements: Symmetry[];
  rotations: number;
  reflections: number;
  /** 'C' (cyclic: rotations only) or 'D' (dihedral: as many mirrors as rotations), with n the number of rotations. */
  family: 'C' | 'D';
  n: number;
}

/** Drop repeated vertices and vertices where the outline goes straight on, which are not corners of the shape. */
export function cornersOf(points: readonly Vec[], tol = 1e-9): Vec[] {
  let pts = points.filter((p, i) => dist(p, points[(i + 1) % points.length]) > tol);
  let changed = true;
  while (changed && pts.length > 3) {
    changed = false;
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i + pts.length - 1) % pts.length];
      const next = pts[(i + 1) % pts.length];
      const u = sub(pts[i], prev);
      const v = sub(next, pts[i]);
      const lu = length(u);
      const lv = length(v);
      if (Math.abs(cross(u, v)) < tol * lu * lv && dot(u, v) > 0) {
        pts = pts.filter((_, j) => j !== i);
        changed = true;
        break;
      }
    }
  }
  return pts;
}

/** The vertex nearest p, if it is within tol; otherwise −1. */
function vertexAt(p: Vec, corners: readonly Vec[], tol: number): number {
  let best = -1;
  let bestD = tol;
  corners.forEach((c, i) => {
    const d = dist(p, c);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/**
 * Where the map sends each corner, if it carries the outline onto itself
 * (corners onto corners, and neighbours onto neighbours); null otherwise.
 */
function permutationOf(m: Affine, corners: readonly Vec[], tol: number): number[] | null {
  const n = corners.length;
  const perm: number[] = [];
  for (const c of corners) {
    const j = vertexAt(apply(m, c), corners, tol);
    if (j < 0 || perm.includes(j)) return null;
    perm.push(j);
  }
  const step = (perm[1 % n] - perm[0] + n) % n;
  if (n > 2 && step !== 1 && step !== n - 1) return null;
  for (let i = 0; i < n; i++) {
    if ((perm[(i + 1) % n] - perm[i] + n) % n !== step) return null;
  }
  return perm;
}

/**
 * Every isometry that maps the polygon onto itself, found by testing
 * candidates: a symmetry fixes the centre of the corners and sends the
 * farthest corner to a corner just as far away, so it is one of the rotations
 * about the centre or reflections in lines through the centre that do that.
 * `tol` is relative to the polygon's size. Null for fewer than three corners.
 */
export function findSymmetries(points: readonly Vec[], tol = 1e-6): SymmetryGroup | null {
  const raw = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  const size = raw.reduce((s, p) => Math.max(s, dist(p, raw[0])), 0);
  if (raw.length < 3 || size < 1e-9) return null;
  const abs = tol * size;
  const corners = cornersOf(raw, abs);
  if (corners.length < 3) return null;
  // All corners on one line: no area, no shape.
  const first = corners[0];
  const far = corners.reduce((best, c) => (dist(c, first) > dist(best, first) ? c : best), first);
  const span = sub(far, first);
  if (corners.every((c) => Math.abs(cross(span, sub(c, first))) < abs * length(span))) return null;
  const n = corners.length;
  const centre = { x: corners.reduce((s, p) => s + p.x, 0) / n, y: corners.reduce((s, p) => s + p.y, 0) / n };
  let ref = 0;
  corners.forEach((c, i) => {
    if (dist(c, centre) > dist(corners[ref], centre)) ref = i;
  });
  const r0 = dist(corners[ref], centre);
  if (r0 < abs) return null;

  const found: Symmetry[] = [];
  const push = (kind: Symmetry['kind'], angle: number, map: Affine) => {
    const perm = permutationOf(map, corners, abs);
    if (!perm) return;
    if (found.some((s) => s.perm.every((v, i) => v === perm[i]))) return;
    found.push({ kind, angle, map, perm, name: '' });
  };
  for (let j = 0; j < n; j++) {
    if (Math.abs(dist(corners[j], centre) - r0) > abs) continue;
    // The rotation taking the reference corner to corner j.
    let turn = orientedAngle(sub(corners[ref], centre), sub(corners[j], centre));
    if (j === ref) turn = 0;
    if (turn < 0) turn += 2 * Math.PI;
    if (turn >= 2 * Math.PI - 1e-12) turn = 0;
    push('rotation', turn, rotation(turn, centre));
    // The reflection taking it to corner j: in the line through the centre bisecting the angle between them.
    let mirror = heading(centre, corners[ref]) + turn / 2;
    mirror = ((mirror % Math.PI) + Math.PI) % Math.PI;
    if (mirror >= Math.PI - 1e-12) mirror = 0;
    push('reflection', mirror, reflection(centre, add(centre, { x: Math.cos(mirror), y: Math.sin(mirror) })));
  }
  const rotations = found.filter((s) => s.kind === 'rotation').sort((a, b) => a.angle - b.angle);
  const reflections = found.filter((s) => s.kind === 'reflection').sort((a, b) => a.angle - b.angle);
  rotations.forEach((s, i) => (s.name = `r_${i}`));
  reflections.forEach((s, i) => (s.name = `s_${i + 1}`));
  return {
    centre,
    corners,
    elements: [...rotations, ...reflections],
    rotations: rotations.length,
    reflections: reflections.length,
    family: reflections.length > 0 ? 'D' : 'C',
    n: rotations.length,
  };
}

/** The element of the group with this permutation of the corners, or −1. */
export function elementWithPerm(group: SymmetryGroup, perm: readonly number[]): number {
  return group.elements.findIndex((s) => s.perm.every((v, i) => v === perm[i]));
}

/** "First p, then q" as permutations: corner i goes to p[i], which goes to q[p[i]]. */
export const thenPerm = (p: readonly number[], q: readonly number[]): number[] => p.map((v) => q[v]);

/**
 * The composition table: table[i][j] is the index of the single symmetry
 * that does the same as "first element i, then element j".
 */
export function cayleyTable(group: SymmetryGroup): number[][] {
  return group.elements.map((a) => group.elements.map((b) => elementWithPerm(group, thenPerm(a.perm, b.perm))));
}

/* ------------------------------------------------------------------ */
/* Enlargements and spiral similarities                                */
/* ------------------------------------------------------------------ */

/** The image of a list of points under an affine map. */
export const mapPoints = (m: Affine, points: readonly Vec[]): Vec[] => points.map((p) => apply(m, p));

/** Turn by `angle` and scale by k about the same centre (in either order: they commute). */
export const spiralSimilarity = (centre: Vec, angle: number, k: number): Affine => compose(rotation(angle, centre), dilation(k, centre));

/** The figure and its first `count` images under repeated spiral similarity: element n is the n-th image. */
export function spiralChain(points: readonly Vec[], centre: Vec, angle: number, k: number, count: number): Vec[][] {
  const m = spiralSimilarity(centre, angle, k);
  const out: Vec[][] = [points.slice()];
  for (let i = 0; i < count; i++) out.push(mapPoints(m, out[out.length - 1]));
  return out;
}

/**
 * The enlargement taking A to A2 and B to B2, if there is one (B2 − A2 must
 * be parallel to B − A): its signed factor k and centre (A2 − kA)/(1 − k), or
 * a translation when k = 1. Null if the pairs do not fit an enlargement or k = 0.
 */
export function enlargementFrom(
  A: Vec,
  A2: Vec,
  B: Vec,
  B2: Vec,
  tol = 1e-9,
): { kind: 'enlargement'; k: number; centre: Vec } | { kind: 'translation'; by: Vec } | null {
  const u = sub(B, A);
  const v = sub(B2, A2);
  const lu = length(u);
  if (lu < tol || Math.abs(cross(u, v)) > tol * Math.max(1, lu * length(v))) return null;
  const k = dot(u, v) / (lu * lu);
  if (Math.abs(k) < tol) return null;
  if (Math.abs(1 - k) < tol) return { kind: 'translation', by: sub(A2, A) };
  return { kind: 'enlargement', k, centre: scale(sub(A2, scale(A, k)), 1 / (1 - k)) };
}
