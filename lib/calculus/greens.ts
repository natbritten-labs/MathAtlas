import { gaussLegendre } from './numeric';
import type { Field2 } from './vectorFields';
import type { P2, Path2 } from './lineIntegrals';

/**
 * Green’s theorem, numerically and honestly: closed curves (as paths and as
 * fine polygons), the double integral of a function over the region they
 * bound computed as an iterated integral in vertical slices (no use of Green’s
 * theorem anywhere), the circulation and outward flux of a field round a
 * curve, and the tiled picture in which every small square carries its own
 * circulation and the shared inner edges cancel.
 */

/**
 * The closed, periodic Catmull–Rom spline through the control points, as a
 * path for t ∈ [0, 1] (each span between consecutive points takes 1/n of t).
 */
export function closedSplinePath(points: readonly P2[]): Path2 {
  const n = points.length;
  const at = (k: number) => points[((k % n) + n) % n];
  const locate = (t: number): [number, number] => {
    const u = (((t % 1) + 1) % 1) * n;
    const k = Math.min(n - 1, Math.floor(u));
    return [k, u - k];
  };
  return {
    r: (t) => {
      const [k, s] = locate(t);
      const p0 = at(k - 1);
      const p1 = at(k);
      const p2 = at(k + 1);
      const p3 = at(k + 2);
      const s2 = s * s;
      const s3 = s2 * s;
      const c = (a: number, b: number, c2: number, d: number) =>
        0.5 * (2 * b + (-a + c2) * s + (2 * a - 5 * b + 4 * c2 - d) * s2 + (-a + 3 * b - 3 * c2 + d) * s3);
      return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
    },
    dr: (t) => {
      const [k, s] = locate(t);
      const p0 = at(k - 1);
      const p1 = at(k);
      const p2 = at(k + 1);
      const p3 = at(k + 2);
      const s2 = s * s;
      const c = (a: number, b: number, c2: number, d: number) =>
        0.5 * n * ((-a + c2) + 2 * (2 * a - 5 * b + 4 * c2 - d) * s + 3 * (-a + 3 * b - 3 * c2 + d) * s2);
      return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
    },
  };
}

/** The closed curve r = R(θ) about a centre, counterclockwise, as a path. */
export function polarCurvePath(centre: P2, R: (theta: number) => number, dR: (theta: number) => number): Path2 {
  const w = 2 * Math.PI;
  return {
    r: (t) => {
      const a = w * t;
      const r = R(a);
      return [centre[0] + r * Math.cos(a), centre[1] + r * Math.sin(a)];
    },
    dr: (t) => {
      const a = w * t;
      const r = R(a);
      const d = dR(a);
      return [w * (d * Math.cos(a) - r * Math.sin(a)), w * (d * Math.sin(a) + r * Math.cos(a))];
    },
  };
}

/** The square of half-side h about c, counterclockwise from its bottom-left corner. */
export function squarePath(c: P2, h: number): Path2 {
  const corners: P2[] = [
    [c[0] - h, c[1] - h],
    [c[0] + h, c[1] - h],
    [c[0] + h, c[1] + h],
    [c[0] - h, c[1] + h],
  ];
  return {
    r: (t) => {
      const u = (((t % 1) + 1) % 1) * 4;
      const k = Math.min(3, Math.floor(u));
      const s = u - k;
      const a = corners[k];
      const b = corners[(k + 1) % 4];
      return [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])];
    },
    dr: (t) => {
      const u = (((t % 1) + 1) % 1) * 4;
      const k = Math.min(3, Math.floor(u));
      const a = corners[k];
      const b = corners[(k + 1) % 4];
      return [4 * (b[0] - a[0]), 4 * (b[1] - a[1])];
    },
  };
}

/** n points along a closed path (the last is not repeated). */
export function samplePath(path: Path2, n = 400): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) pts.push(path.r(i / n));
  return pts;
}

/** The signed area of a polygon (shoelace formula): positive when it runs counterclockwise. */
export function shoelaceArea(pts: readonly (readonly [number, number])[]): number {
  let s = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    s += x0 * y1 - x1 * y0;
  }
  return s / 2;
}

/** Even–odd point-in-polygon test. */
export function insidePolygon(pts: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The y-values where the vertical line at x crosses the polygon, sorted. */
function crossings(pts: readonly (readonly [number, number])[], x: number): number[] {
  const ys: number[] = [];
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (xi > x !== xj > x) ys.push(yi + ((x - xi) * (yj - yi)) / (xj - xi));
  }
  return ys.sort((a, b) => a - b);
}

/**
 * ∬_R g dA over the region inside a polygon, as an iterated integral: Gauss
 * nodes in x across `panels` strips, and on each vertical line Gauss nodes
 * in y over every inside interval. Uses only the region, never its boundary
 * integral, so it is an independent check of Green’s theorem.
 */
export function regionIntegral(g: (x: number, y: number) => number, pts: readonly (readonly [number, number])[], panels = 160, order = 6): number {
  let xMin = Infinity;
  let xMax = -Infinity;
  for (const [x] of pts) {
    xMin = Math.min(xMin, x);
    xMax = Math.max(xMax, x);
  }
  const { nodes, weights } = gaussLegendre(order);
  const h = (xMax - xMin) / panels;
  let total = 0;
  for (let p = 0; p < panels; p++) {
    const xm = xMin + (p + 0.5) * h;
    for (let i = 0; i < order; i++) {
      const x = xm + (h / 2) * nodes[i];
      const ys = crossings(pts, x);
      let column = 0;
      for (let k = 0; k + 1 < ys.length; k += 2) {
        const y0 = ys[k];
        const y1 = ys[k + 1];
        const ym = (y0 + y1) / 2;
        const hy = (y1 - y0) / 2;
        // two Gauss panels per interval
        for (const half of [-0.5, 0.5]) {
          for (let j = 0; j < order; j++) {
            const y = ym + hy * (half + nodes[j] / 2);
            const v = g(x, y);
            if (Number.isFinite(v)) column += (hy / 2) * weights[j] * v;
          }
        }
      }
      total += (h / 2) * weights[i] * column;
    }
  }
  return total;
}

/** The outward flux ∮ F · n ds = ∮ P dy − Q dx round a counterclockwise path, by composite Gauss–Legendre. */
export function outwardFlux(F: Field2, path: Path2, panels = 256, order = 6): number {
  const { nodes, weights } = gaussLegendre(order);
  let s = 0;
  for (let p = 0; p < panels; p++) {
    const tm = (p + 0.5) / panels;
    for (let i = 0; i < order; i++) {
      const t = tm + nodes[i] / (2 * panels);
      const [x, y] = path.r(t);
      const [dx, dy] = path.dr(t);
      const v = F.P(x, y) * dy - F.Q(x, y) * dx;
      if (Number.isFinite(v)) s += (weights[i] / (2 * panels)) * v;
    }
  }
  return s;
}

/** The circulation ∮ F · dr = ∮ P dx + Q dy round a path, by composite Gauss–Legendre (skips non-finite samples). */
export function circulation(F: Field2, path: Path2, panels = 256, order = 6): number {
  const { nodes, weights } = gaussLegendre(order);
  let s = 0;
  for (let p = 0; p < panels; p++) {
    const tm = (p + 0.5) / panels;
    for (let i = 0; i < order; i++) {
      const t = tm + nodes[i] / (2 * panels);
      const [x, y] = path.r(t);
      const [dx, dy] = path.dr(t);
      const v = F.P(x, y) * dx + F.Q(x, y) * dy;
      if (Number.isFinite(v)) s += (weights[i] / (2 * panels)) * v;
    }
  }
  return s;
}

export interface TileGrid {
  n: number;
  x0: number;
  y0: number;
  h: number;
  /** tile (i, j) is in the region when its centre is: inside[j * n + i] */
  inside: Uint8Array;
  /**
   * Edge integrals. For the bottom edge of cell row j from x_i to x_{i+1}
   * (j = 0..n): `horiz[j * n + i]` = ∫ F · dr going in +x. For the left edge of
   * column i from y_j to y_{j+1} (i = 0..n): `vert[i * n + j]` = ∫ F · dr in +y.
   * In flux mode the same arrays hold ∫ F · n ds across each edge, with n
   * pointing towards +y (horizontal edges) or +x (vertical edges).
   */
  horiz: Float64Array;
  vert: Float64Array;
  /** per tile: counterclockwise circulation (or outward flux) */
  tile: Float64Array;
  /** ∑ over tiles in the region */
  sum: number;
  /** the same total, from the boundary edges of the union of tiles only */
  boundarySum: number;
  /** count of edges shared by two tiles in the region, and of boundary edges */
  interiorEdges: number;
  boundaryEdges: number;
}

/**
 * Cover [x0, x0 + nh] × [y0, y0 + nh] with an n × n grid, keep the tiles whose
 * centres lie inside the polygon, and integrate the field along every edge
 * once (Gauss–Legendre, `order` nodes). A tile’s counterclockwise circulation
 * is bottom + right − top − left; its outward flux is right − left + top −
 * bottom of the edge fluxes. Shared edges enter two tiles with opposite
 * signs, so the sum over tiles equals the sum over the boundary edges alone.
 */
export function tileGrid(
  F: Field2,
  pts: readonly (readonly [number, number])[],
  box: { x0: number; y0: number; size: number },
  n: number,
  mode: 'circulation' | 'flux' = 'circulation',
  order = 4
): TileGrid {
  const { nodes, weights } = gaussLegendre(order);
  const h = box.size / n;
  const { x0, y0 } = box;
  const inside = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) inside[j * n + i] = insidePolygon(pts, x0 + (i + 0.5) * h, y0 + (j + 0.5) * h) ? 1 : 0;
  const isIn = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && inside[j * n + i] === 1;
  const edge = (ax: number, ay: number, ux: number, uy: number) => {
    // ∫ along the segment from (ax, ay) to (ax + h ux, ay + h uy) of F · u, or of F · (uy, −ux) for flux
    let s = 0;
    for (let k = 0; k < order; k++) {
      const t = (h / 2) * (1 + nodes[k]);
      const x = ax + t * ux;
      const y = ay + t * uy;
      const P = F.P(x, y);
      const Q = F.Q(x, y);
      // circulation: F · u; flux: F · (the normal to the right of u) = P uy − Q ux
      const v = mode === 'circulation' ? P * ux + Q * uy : P * uy - Q * ux;
      if (Number.isFinite(v)) s += (h / 2) * weights[k] * v;
    }
    return s;
  };
  const horiz = new Float64Array((n + 1) * n);
  const vert = new Float64Array((n + 1) * n);
  for (let j = 0; j <= n; j++)
    for (let i = 0; i < n; i++)
      if (isIn(i, j) || isIn(i, j - 1)) horiz[j * n + i] = edge(x0 + i * h, y0 + j * h, 1, 0);
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < n; j++)
      if (isIn(i, j) || isIn(i - 1, j)) vert[i * n + j] = edge(x0 + i * h, y0 + j * h, 0, 1);
  // flux of a +x edge with u = (1, 0) is −Q: the flux downward; flip so horiz carries the +y flux
  if (mode === 'flux') for (let k = 0; k < horiz.length; k++) horiz[k] = -horiz[k];
  const tile = new Float64Array(n * n);
  let sum = 0;
  let boundarySum = 0;
  let interiorEdges = 0;
  let boundaryEdges = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      if (!isIn(i, j)) continue;
      const bottom = horiz[j * n + i];
      const top = horiz[(j + 1) * n + i];
      const left = vert[i * n + j];
      const right = vert[(i + 1) * n + j];
      const c = mode === 'circulation' ? bottom + right - top - left : right - left + top - bottom;
      tile[j * n + i] = c;
      sum += c;
    }
  // the union’s boundary: an edge with a region tile on exactly one side
  for (let j = 0; j <= n; j++)
    for (let i = 0; i < n; i++) {
      const below = isIn(i, j - 1);
      const above = isIn(i, j);
      if (below && above) interiorEdges++;
      else if (below || above) {
        boundaryEdges++;
        const e = horiz[j * n + i];
        // circulation: bottom edges (tile above) go +x, top edges (tile below) go −x
        // flux: outward is −y for a tile above, +y for a tile below
        boundarySum += mode === 'circulation' ? (above ? e : -e) : below ? e : -e;
      }
    }
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < n; j++) {
      const left = isIn(i - 1, j);
      const right = isIn(i, j);
      if (left && right) interiorEdges++;
      else if (left || right) {
        boundaryEdges++;
        const e = vert[i * n + j];
        // circulation: a tile to the left owns this as its right edge, going +y
        boundarySum += left ? e : -e;
      }
    }
  return { n, x0, y0, h, inside, horiz, vert, tile, sum, boundarySum, interiorEdges, boundaryEdges };
}
