/**
 * Penrose P3: the rhomb tiling, by substitution.
 *
 * Two tiles, both rhombi of side 1 — a fat one with angles 72 and 108, a thin
 * one with 36 and 144. This file builds them by deflation, and is arranged so
 * that every number it states is checked rather than trusted.
 *
 * The rhombi are not the unit of the substitution. Inflating a rhomb by the
 * golden ratio and cutting the result into rhombi of the original size leaves
 * some of them cut in half, so the substitution is written on the halves — the
 * two Robinson triangles — and rhombi are recovered afterwards by pairing
 * triangles across the diagonals they were cut on.
 *
 * ## Which half is which
 *
 * Take a rhomb of unit side as the vectors u and v from one corner.
 *
 *   Fat rhomb, 72 degrees between u and v. Diagonals |u + v| = 2cos36 = phi and
 *   |u - v| = 2sin36 = 1.1756. Cutting the *long* one gives triangles with sides
 *   1, 1, phi and apex 108: the golden **gnomon**.
 *
 *   Thin rhomb, 36 degrees. Diagonals 2cos18 = 1.9021 and 2sin18 = 1/phi.
 *   Cutting the *short* one gives sides 1, 1, 1/phi and apex 36: the golden
 *   **triangle**.
 *
 * So half a fat rhomb is a gnomon and half a thin rhomb is a golden triangle,
 * which `halvesOfRhomb` does by measuring rather than by assuming.
 *
 * ## Where the rules come from
 *
 * Read the inflation, not the deflation. A golden triangle with legs phi and
 * base 1: mark P on a leg at distance 1 from the apex A. Then |PC| = 1, because
 * 1 + phi^2 - 2 phi cos36 = 1, so APC has sides 1, 1, phi — a unit gnomon — and
 * PBC has sides 1/phi, 1, 1 — a unit golden triangle. Scaling by 1/phi turns
 * that into the deflation: cut a leg at 1/phi of its length.
 *
 * A gnomon with legs phi and base phi^2: mark P on the base at distance phi from
 * B. Then |AP| = 1, so APC has sides 1, 1, phi — a unit gnomon — and ABP has
 * sides phi, phi, 1, which is a golden triangle *at the parent's scale*, so it
 * gets cut again by the rule above. That is why a gnomon has three children and
 * a golden triangle two.
 *
 * ## The part that is easy to get wrong
 *
 * A Robinson triangle carries a handedness, and the deflation depends on it.
 * The shape does not: an isoceles triangle listed apex-first is the same up to a
 * rotation whichever way round its base is written. What differs is which leg
 * the rule then cuts. The two halves of a rhomb must be listed with their base
 * in the *same* order, which makes one of them a mirror of the other, and their
 * subdivisions mirror images across the diagonal.
 *
 * Getting that wrong is not obviously wrong. Every child is still an exact
 * Robinson triangle at exactly 1/phi the parent's size, the areas still add up,
 * and the edge directions are still the ten multiples of 36 degrees — but the
 * triangles stop assembling into rhombi.
 *
 * Measured on a five-fold sun seed deflated five times, 1,440 triangles: with
 * the halves labelled correctly, 50 have a base no other triangle shares, and
 * every one of those is on the rim — none lies in the inner half of the patch,
 * and the count grows by phi per step, like a perimeter, while the tile count
 * grows by phi^2. With one half's base written backwards, 180 are unpaired and
 * 75 of them are in the inner half, the innermost at 9% of the radius. The
 * count is the weaker signal; how deep the failures reach is the decisive one.
 *
 * `assembleRhombi` is what catches it, and the tests assert both profiles.
 */

import type { Point } from './hat';

/**
 * The golden ratio, and the linear inflation per deflation step. Areas and
 * counts grow by phi^2.
 */
export const PHI = (1 + Math.sqrt(5)) / 2;

/**
 * Half of a rhomb.
 *
 * `golden` is the 36-72-72 golden triangle, half of a thin rhomb; `gnomon` is
 * the 36-108-36 golden gnomon, half of a fat rhomb.
 *
 * `apex` is the 36-degree corner of a golden triangle or the 108-degree corner
 * of a gnomon, and `left` and `right` are the base. The order of the base is the
 * tile's handedness — see the note above — so it is preserved, never normalised.
 */
type HalfKind = 'golden' | 'gnomon';

export interface HalfRhomb {
  kind: HalfKind;
  apex: Point;
  left: Point;
  right: Point;
}

export type RhombKind = 'fat' | 'thin';

export interface Rhomb {
  kind: RhombKind;
  /** Four corners in cyclic order. Which one comes first does not matter. */
  vertices: [Point, Point, Point, Point];
}

const lerp = (p: Point, q: Point, t: number): Point => ({
  x: p.x + (q.x - p.x) * t,
  y: p.y + (q.y - p.y) * t,
});

const distance = (p: Point, q: Point): number => Math.hypot(q.x - p.x, q.y - p.y);

export function halfArea(half: HalfRhomb): number {
  return Math.abs(signedHalfArea(half));
}

/** Signed area; its sign is the tile's handedness. */
export function signedHalfArea(half: HalfRhomb): number {
  const { apex: a, left: b, right: c } = half;
  return ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
}

/** Leg length, apex to base. The tile's scale. */
export function halfScale(half: HalfRhomb): number {
  return distance(half.apex, half.left);
}

/** Base length: 1/phi times the leg for a golden triangle, phi times for a gnomon. */
export function halfBase(half: HalfRhomb): number {
  return distance(half.left, half.right);
}

/** Apex angle in degrees: 36 for a golden triangle, 108 for a gnomon. */
export function apexAngle(half: HalfRhomb): number {
  const { apex: a, left: b, right: c } = half;
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const cos = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

/* ------------------------------------------------------------------ */
/* Deflation                                                           */
/* ------------------------------------------------------------------ */

/** A golden triangle becomes a gnomon and a golden triangle, both 1/phi as big. */
function deflateGolden(half: HalfRhomb): HalfRhomb[] {
  const { apex: a, left: b, right: c } = half;
  const p = lerp(a, b, 1 / PHI);
  return [
    { kind: 'gnomon', apex: p, left: a, right: c },
    { kind: 'golden', apex: c, left: p, right: b },
  ];
}

/**
 * A gnomon becomes a gnomon plus a golden triangle at the *parent's* scale,
 * which is then cut again — three children in all, two gnomons and one golden.
 */
function deflateGnomon(half: HalfRhomb): HalfRhomb[] {
  const { apex: a, left: b, right: c } = half;
  // The base has length phi times the leg; this puts p a leg's length from c.
  const p = lerp(c, b, 1 / PHI);
  return [
    { kind: 'gnomon', apex: p, left: a, right: b },
    ...deflateGolden({ kind: 'golden', apex: c, left: a, right: p }),
  ];
}

export function deflateHalves(halves: readonly HalfRhomb[]): HalfRhomb[] {
  const out: HalfRhomb[] = [];
  for (const half of halves) {
    out.push(...(half.kind === 'golden' ? deflateGolden(half) : deflateGnomon(half)));
  }
  return out;
}

export function deflateTimes(halves: readonly HalfRhomb[], steps: number): HalfRhomb[] {
  let current = [...halves];
  for (let i = 0; i < steps; i++) current = deflateHalves(current);
  return current;
}

/**
 * What one triangle becomes, as a matrix on (golden, gnomon).
 *
 * Recomputed from `deflateHalves` in the tests, so the two cannot drift apart.
 */
export const HALF_SUBSTITUTION: Record<HalfKind, Record<HalfKind, number>> = {
  golden: { golden: 1, gnomon: 1 },
  gnomon: { golden: 1, gnomon: 2 },
};

/**
 * The same substitution on whole rhombi: fat -> 2 fat + 1 thin,
 * thin -> 1 fat + 1 thin.
 *
 * A fat rhomb is two gnomons and a thin one two golden triangles, so this is
 * `HALF_SUBSTITUTION` read on pairs. The matrix [[2, 1], [1, 1]] has trace 3 and
 * determinant 1, so its eigenvalues are (3 +/- sqrt5)/2 and the larger is phi^2;
 * the fat-to-thin ratio tends to phi.
 */
export const RHOMB_SUBSTITUTION: Record<RhombKind, Record<RhombKind, number>> = {
  fat: { fat: 2, thin: 1 },
  thin: { fat: 1, thin: 1 },
};

export function countHalves(halves: readonly HalfRhomb[]): Record<HalfKind, number> {
  const counts: Record<HalfKind, number> = { golden: 0, gnomon: 0 };
  for (const half of halves) counts[half.kind]++;
  return counts;
}

export function substituteRhombs(counts: Record<RhombKind, number>): Record<RhombKind, number> {
  return {
    fat: RHOMB_SUBSTITUTION.fat.fat * counts.fat + RHOMB_SUBSTITUTION.thin.fat * counts.thin,
    thin: RHOMB_SUBSTITUTION.fat.thin * counts.fat + RHOMB_SUBSTITUTION.thin.thin * counts.thin,
  };
}

/* ------------------------------------------------------------------ */
/* Rhombi and their halves                                             */
/* ------------------------------------------------------------------ */

/** Interior angles of a rhomb, in degrees, in vertex order. */
export function rhombAngles(rhomb: Rhomb): number[] {
  const v = rhomb.vertices;
  return v.map((p, i) => {
    const before = v[(i + 3) % 4];
    const after = v[(i + 1) % 4];
    const ax = before.x - p.x;
    const ay = before.y - p.y;
    const bx = after.x - p.x;
    const by = after.y - p.y;
    const cos = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by));
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  });
}

export function rhombArea(rhomb: Rhomb): number {
  const v = rhomb.vertices;
  let total = 0;
  for (let i = 0; i < 4; i++) {
    const p = v[i];
    const q = v[(i + 1) % 4];
    total += p.x * q.y - q.x * p.y;
  }
  return Math.abs(total) / 2;
}

/**
 * Both halves of a rhomb, cut along the diagonal that leaves Robinson triangles.
 *
 * Only one of the two diagonals works. Both cuts give isoceles triangles whose
 * legs are the rhomb's sides, but the apex angle is the interior angle at the
 * corners the cut misses, and only one pair of corners has an angle a Robinson
 * triangle can have: 108 in a fat rhomb, 36 in a thin one. The other cut would
 * give apexes of 72 or 144.
 *
 * Both halves get the base in the same order, which is what makes them mirror
 * images as marked tiles and their subdivisions mirror images too.
 */
export function halvesOfRhomb(rhomb: Rhomb): [HalfRhomb, HalfRhomb] {
  const angles = rhombAngles(rhomb);
  const kind: HalfKind = rhomb.kind === 'fat' ? 'gnomon' : 'golden';
  const apexTarget = rhomb.kind === 'fat' ? 108 : 36;
  const offset = Math.abs(angles[0] - apexTarget) < 1 ? 0 : 1;
  const v = rhomb.vertices;
  const left = v[(offset + 1) % 4];
  const right = v[(offset + 3) % 4];
  return [
    { kind, apex: v[offset], left, right },
    { kind, apex: v[(offset + 2) % 4], left, right },
  ];
}

export function halvesOf(rhombi: readonly Rhomb[]): HalfRhomb[] {
  return rhombi.flatMap(halvesOfRhomb);
}

const unit = (turns: number): Point => ({
  x: Math.cos(2 * Math.PI * turns),
  y: Math.sin(2 * Math.PI * turns),
});

function wheel(count: number, kind: RhombKind): Rhomb[] {
  const out: Rhomb[] = [];
  for (let k = 0; k < count; k++) {
    const u = unit(k / count);
    const v = unit((k + 1) / count);
    out.push({
      kind,
      vertices: [
        { x: 0, y: 0 },
        u,
        { x: u.x + v.x, y: u.y + v.y },
        v,
      ],
    });
  }
  return out;
}

/** Five fat rhombi round a point — the "sun" vertex, since 5 x 72 = 360. */
export function sun(): Rhomb[] {
  return wheel(5, 'fat');
}

/**
 * Ten thin rhombi round a point — a decagonal wheel used as a deflation seed.
 * The ten 36-degree corners do close up, but the matching rules forbid this
 * arrangement in a Penrose tiling: at most four thin corners ever meet at a
 * vertex. (The vertex actually called the "star" is five fat rhombi, told
 * apart from the "sun" by its arrow decoration.)
 */
export function thinWheel(): Rhomb[] {
  return wheel(10, 'thin');
}

/* ------------------------------------------------------------------ */
/* Putting the halves back together                                    */
/* ------------------------------------------------------------------ */

function edgeKey(p: Point, q: Point, quantum: number): string {
  const round = (v: number) => Math.round(v / quantum);
  const a = `${round(p.x)},${round(p.y)}`;
  const b = `${round(q.x)},${round(q.y)}`;
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

interface RhombAssembly {
  rhombi: Rhomb[];
  /** Triangles whose partner lies outside the patch — the boundary. */
  unpaired: HalfRhomb[];
  /**
   * Bases shared by triangles that cannot be halves of one rhomb: different
   * kinds, or more than two of them. A correct deflation produces none.
   */
  mismatched: number;
}

/**
 * Pair triangles back into rhombi across the diagonal each was cut on.
 *
 * The base of a triangle is that diagonal, so two triangles form a rhomb exactly
 * when they share a base. This is the check that the deflation is a *rhomb*
 * substitution rather than merely an area-preserving subdivision.
 */
export function assembleRhombi(halves: readonly HalfRhomb[]): RhombAssembly {
  const scale = halves.length ? halfScale(halves[0]) : 1;
  const quantum = scale * 1e-6;
  const byBase = new Map<string, HalfRhomb[]>();
  for (const half of halves) {
    const key = edgeKey(half.left, half.right, quantum);
    const list = byBase.get(key);
    if (list) list.push(half);
    else byBase.set(key, [half]);
  }

  const rhombi: Rhomb[] = [];
  const unpaired: HalfRhomb[] = [];
  let mismatched = 0;
  for (const group of byBase.values()) {
    if (group.length === 1) {
      unpaired.push(group[0]);
      continue;
    }
    if (group.length !== 2 || group[0].kind !== group[1].kind) {
      mismatched++;
      continue;
    }
    const [first, second] = group;
    rhombi.push({
      kind: first.kind === 'gnomon' ? 'fat' : 'thin',
      vertices: [first.apex, first.left, second.apex, first.right],
    });
  }
  return { rhombi, unpaired, mismatched };
}

export function countRhombi(rhombi: readonly Rhomb[]): Record<RhombKind, number> {
  const counts: Record<RhombKind, number> = { fat: 0, thin: 0 };
  for (const rhomb of rhombi) counts[rhomb.kind]++;
  return counts;
}

/** Fat to thin. Tends to phi. */
export function rhombRatio(counts: Record<RhombKind, number>): number {
  return counts.fat / counts.thin;
}

/**
 * The distinct directions the rhomb edges take, in degrees modulo 180.
 *
 * A P3 tiling uses the ten multiples of 36 degrees, which is five classes once
 * opposite directions are identified — the fivefold symmetry surviving in the
 * edge set of a patch that need not be symmetric at all.
 */
export function edgeDirections(rhombi: readonly Rhomb[], tolerance = 1e-6): number[] {
  const seen: number[] = [];
  for (const rhomb of rhombi) {
    for (let i = 0; i < 4; i++) {
      const p = rhomb.vertices[i];
      const q = rhomb.vertices[(i + 1) % 4];
      let angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
      angle = ((angle % 180) + 180) % 180;
      const near = (a: number) => {
        const gap = Math.abs(a - angle);
        return Math.min(gap, 180 - gap) < tolerance;
      };
      if (!seen.some(near)) seen.push(angle);
    }
  }
  return seen.sort((a, b) => a - b);
}

/** Every rhomb corner in a patch, deduplicated — the tiling's vertex set. */
export function rhombVertices(rhombi: readonly Rhomb[], quantum = 1e-9): Point[] {
  const seen = new Map<string, Point>();
  for (const rhomb of rhombi) {
    for (const p of rhomb.vertices) {
      seen.set(`${Math.round(p.x / quantum)},${Math.round(p.y / quantum)}`, p);
    }
  }
  return Array.from(seen.values());
}
