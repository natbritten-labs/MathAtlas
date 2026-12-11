/**
 * The skeleton of the first stages of Alexander's horned sphere (1924). A ball sprouts a pair of
 * horns that curve towards each other: drawn as a ring with a gap. In the gap of every ring, each
 * tip sprouts a new, smaller ring, and the two new rings are linked like links of a chain. The
 * limit of the process is a sphere whose outside is not simply connected.
 *
 * A ring is a circle centre + R(cos φ e1 + sin φ e2), attached to its parent at φ = 0 and broken by
 * a gap of half-angle `halfGap` centred at φ = gapAngle. Its horns are the two arcs from φ = 0 to
 * the gap, one each way round.
 */

export type V3 = readonly [number, number, number];

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (a: V3) => Math.sqrt(dot3(a, a));

export interface Ring {
  stage: number;
  centre: V3;
  e1: V3;
  e2: V3;
  radius: number;
  gapAngle: number;
  halfGap: number;
  tube: number;
  /** Index of the parent ring, or −1 for the first pair of horns. */
  parent: number;
}

/** Half-angle of every gap. Smaller gaps make smaller children. */
export const HALF_GAP = 0.5;
/** Child centre offset as a fraction of the child radius; below 1 the two children link. */
const OFFSET = 0.4;
const TUBE = 0.075;
export const HORNED_MAX_STAGE = 5;

/** A point of a ring at angle φ. */
export function ringPoint(r: Ring, phi: number): V3 {
  return add(r.centre, add(scale(r.e1, r.radius * Math.cos(phi)), scale(r.e2, r.radius * Math.sin(phi))));
}

/** The two horns of a ring as angle ranges [from, to] (the second runs backwards). */
function hornRanges(r: Ring): [number, number][] {
  return [
    [0, r.gapAngle - r.halfGap],
    [0, r.gapAngle + r.halfGap - 2 * Math.PI],
  ];
}

/**
 * All rings up to `stages` stages: 1 ring at stage 1, then 2, 4, 8, … The ball is the unit sphere
 * at the origin, and the first ring rises out of its top with its gap at the top.
 */
export function hornedSphereRings(stages: number): Ring[] {
  const s = Math.max(1, Math.min(HORNED_MAX_STAGE, Math.floor(stages)));
  const R0 = 0.72;
  const first: Ring = {
    stage: 1,
    centre: [0, 0.92 + R0, 0],
    e1: [0, -1, 0],
    e2: [1, 0, 0],
    radius: R0,
    gapAngle: Math.PI,
    halfGap: HALF_GAP,
    tube: TUBE * R0,
    parent: -1,
  };
  const rings: Ring[] = [first];
  let frontier = [0];
  for (let stage = 2; stage <= s; stage++) {
    const nextFrontier: number[] = [];
    for (const idx of frontier) {
      const p = rings[idx];
      const radial: V3 = add(scale(p.e1, Math.cos(p.gapAngle)), scale(p.e2, Math.sin(p.gapAngle)));
      const u: V3 = add(scale(p.e1, -Math.sin(p.gapAngle)), scale(p.e2, Math.cos(p.gapAngle)));
      const normal = cross3(p.e1, p.e2);
      const mid = add(p.centre, scale(radial, p.radius * Math.cos(p.halfGap)));
      const a = p.radius * Math.sin(p.halfGap);
      const r = a / (1 + OFFSET);
      const d = OFFSET * r;
      // Tip at −a·u gets a ring in the parent's plane; tip at +a·u a ring perpendicular to it.
      const children: Ring[] = [
        { stage, centre: add(mid, scale(u, -d)), e1: scale(u, -1), e2: radial, radius: r, gapAngle: Math.PI / 2, halfGap: HALF_GAP, tube: TUBE * r, parent: idx },
        { stage, centre: add(mid, scale(u, d)), e1: u, e2: normal, radius: r, gapAngle: Math.PI / 2, halfGap: HALF_GAP, tube: TUBE * r, parent: idx },
      ];
      for (const c of children) {
        rings.push(c);
        nextFrontier.push(rings.length - 1);
      }
    }
    frontier = nextFrontier;
  }
  return rings;
}

/** Points along a ring's horns, `n` per horn. */
export function hornPolylines(r: Ring, n = 48): V3[][] {
  return hornRanges(r).map(([from, to]) => Array.from({ length: n + 1 }, (_, k) => ringPoint(r, from + ((to - from) * k) / n)));
}

/**
 * The Gauss linking number of two closed polygons in space, by the discrete double sum of the
 * Gauss integral (exact for polygons when computed with solid angles; here with fine midpoint
 * sampling, rounded). Used to check that sibling rings, completed across their gaps, are linked.
 */
export function linkingNumber(a: V3[], b: V3[]): number {
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    const a0 = a[i];
    const a1 = a[(i + 1) % a.length];
    const da = sub(a1, a0);
    const ma = scale(add(a0, a1), 0.5);
    for (let j = 0; j < b.length; j++) {
      const b0 = b[j];
      const b1 = b[(j + 1) % b.length];
      const db = sub(b1, b0);
      const mb = scale(add(b0, b1), 0.5);
      const r = sub(ma, mb);
      const len = norm3(r);
      total += dot3(r, cross3(da, db)) / (len * len * len);
    }
  }
  return total / (4 * Math.PI);
}

/** The full circle of a ring (gap closed), as `n` points. */
export const fullCircle = (r: Ring, n = 200): V3[] => Array.from({ length: n }, (_, k) => ringPoint(r, (2 * Math.PI * k) / n));

/** The smallest distance between points of two polylines. */
export function polylineDistance(a: V3[], b: V3[]): number {
  let best = Infinity;
  for (const p of a) for (const q of b) best = Math.min(best, norm3(sub(p, q)));
  return best;
}
