/**
 * A search for squares inscribed in a closed polygonal curve: four points of the curve that are the
 * corners of a square. Toeplitz asked in 1911 whether every Jordan curve has one; for polygons the
 * answer is yes (Emch, 1916), and the general question is still open.
 *
 * Method: take pairs of points (a, b) of the curve as one side of a square, both ways round; the
 * other two corners are b + R(b − a) and a + R(b − a), with R a quarter turn. A coarse pass scores
 * every pair by how far those corners are from the curve, using a precomputed distance grid; the
 * best pairs are then polished by a local search on the two curve parameters with exact distances.
 */
import { type Pt, distanceToPolygon, perimeter } from './plane-curves';

export interface InscribedSquare {
  corners: [Pt, Pt, Pt, Pt];
  side: number;
  /** Largest distance from a corner to the curve (the first two are on it exactly). */
  error: number;
}

/** The point at arc-length fraction s ∈ [0, 1) along a closed polygon. */
function makeParam(poly: readonly Pt[]) {
  const n = poly.length;
  const cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + Math.hypot(poly[(i + 1) % n][0] - poly[i][0], poly[(i + 1) % n][1] - poly[i][1]));
  const total = cum[n];
  return (s: number): Pt => {
    const target = ((((s % 1) + 1) % 1) * total);
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= target) lo = mid;
      else hi = mid;
    }
    const a = poly[lo];
    const b = poly[(lo + 1) % n];
    const len = cum[lo + 1] - cum[lo];
    const t = len > 0 ? (target - cum[lo]) / len : 0;
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  };
}

/** The other two corners of the square on side ab, turning left (sign 1) or right (sign −1). */
function otherCorners(a: Pt, b: Pt, sign: 1 | -1): [Pt, Pt] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const rx = -sign * dy;
  const ry = sign * dx;
  return [
    [b[0] + rx, b[1] + ry],
    [a[0] + rx, a[1] + ry],
  ];
}

/** A grid of distances to the curve, for quick approximate lookups. */
function distanceGrid(poly: readonly Pt[], res: number) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const pad = 0.05 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-9);
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  const w = Math.max(...xs) + pad - x0;
  const h = Math.max(...ys) + pad - y0;
  const grid = new Float64Array(res * res);
  for (let i = 0; i < res; i++) for (let j = 0; j < res; j++) grid[i * res + j] = distanceToPolygon(poly, [x0 + ((i + 0.5) * w) / res, y0 + ((j + 0.5) * h) / res]);
  return (p: Pt) => {
    const i = Math.floor(((p[0] - x0) / w) * res);
    const j = Math.floor(((p[1] - y0) / h) * res);
    if (i < 0 || j < 0 || i >= res || j >= res) return Infinity;
    return grid[i * res + j];
  };
}

/**
 * Inscribed squares found on the curve, best first, at most `maxResults`, ignoring squares whose
 * side is under `minSide` of the curve's perimeter and squares that repeat one already found.
 */
export function findInscribedSquares(poly: readonly Pt[], opts: { samples?: number; maxResults?: number; minSide?: number; tolerance?: number } = {}): InscribedSquare[] {
  if (poly.length < 3) return [];
  const samples = opts.samples ?? 140;
  const maxResults = opts.maxResults ?? 4;
  const per = perimeter(poly);
  if (!(per > 0)) return [];
  const minSide = (opts.minSide ?? 0.03) * per;
  const tolerance = (opts.tolerance ?? 1e-6) * per;
  const at = makeParam(poly);
  const approx = distanceGrid(poly, 96);
  const pts = Array.from({ length: samples }, (_, k) => at(k / samples));

  // Coarse pass.
  const scored: { s: number; t: number; sign: 1 | -1; score: number }[] = [];
  for (let i = 0; i < samples; i++) {
    for (let j = i + 1; j < samples; j++) {
      const a = pts[i];
      const b = pts[j];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < minSide) continue;
      for (const sign of [1, -1] as const) {
        const [c, d] = otherCorners(a, b, sign);
        const score = Math.max(approx(c), approx(d));
        if (score < 0.03 * per) scored.push({ s: i / samples, t: j / samples, sign, score });
      }
    }
  }
  scored.sort((p, q) => p.score - q.score);

  // Polish the best candidates by pattern search on (s, t), with exact distances.
  const results: InscribedSquare[] = [];
  const errorOf = (s: number, t: number, sign: 1 | -1) => {
    const a = at(s);
    const b = at(t);
    const [c, d] = otherCorners(a, b, sign);
    return Math.max(distanceToPolygon(poly, c), distanceToPolygon(poly, d));
  };
  for (const cand of scored.slice(0, 24)) {
    let { s, t } = cand;
    let err = errorOf(s, t, cand.sign);
    let step = 1 / samples;
    for (let it = 0; it < 300 && step > 1e-12 && err > tolerance * 1e-3; it++) {
      let improved = false;
      for (const [ds, dt] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
        [step, step],
        [-step, -step],
        [step, -step],
        [-step, step],
      ]) {
        const e = errorOf(s + ds, t + dt, cand.sign);
        if (e < err) {
          err = e;
          s += ds;
          t += dt;
          improved = true;
          break;
        }
      }
      if (!improved) step /= 2;
    }
    if (err > tolerance) continue;
    const a = at(s);
    const b = at(t);
    const side = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (side < minSide) continue;
    const [c, d] = otherCorners(a, b, cand.sign);
    const corners: [Pt, Pt, Pt, Pt] = [a, b, c, d];
    const centre: Pt = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    const repeat = results.some((r) => {
      const rc: Pt = [(r.corners[0][0] + r.corners[2][0]) / 2, (r.corners[0][1] + r.corners[2][1]) / 2];
      return Math.hypot(rc[0] - centre[0], rc[1] - centre[1]) < 0.02 * per && Math.abs(r.side - side) < 0.02 * per;
    });
    if (repeat) continue;
    results.push({ corners, side, error: err });
    if (results.length >= maxResults) break;
  }
  return results;
}
