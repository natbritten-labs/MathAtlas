/**
 * Tropical geometry & amoeba utilities
 *
 * Pure math helpers for the "Amoebas & Tropical Curves" lesson:
 * - fiber phase-sampling for amoeba membership
 * - tropical polynomial evaluation over the (min, +) semiring
 * - exact corner-locus computation (the tropical curve)
 * - dual subdivision of the Newton polygon
 */

/** A term a · x^i y^j of a Laurent polynomial with positive real coefficient modulus. */
export interface AmoebaTerm {
  i: number;
  j: number;
  /** Coefficient (real; the amoeba demos use positive moduli). */
  a: number;
}

/** A tropical monomial c ⊙ X^i Y^j, i.e. the affine function c + i·X + j·Y. */
export interface TropicalMonomial {
  i: number;
  j: number;
  c: number;
}

export interface Bounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/** A maximal straight piece of the corner locus, tagged with the two monomial
 *  indices (p, q) whose tie defines it — (i_p, j_p)–(i_q, j_q) is its dual edge. */
interface TropicalSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  p: number;
  q: number;
}

/** A vertex of the tropical curve with the indices of all monomials achieving
 *  the optimum there. Its dual cell is the convex hull of their exponents. */
interface TropicalVertex {
  x: number;
  y: number;
  achievers: number[];
}

interface DualSubdivision {
  /** Edges of the subdivision as pairs of monomial indices. */
  edges: { p: number; q: number }[];
  /** 2-cells of the subdivision: convex polygons of exponent points (i, j),
   *  each dual to one vertex of the tropical curve. */
  cells: [number, number][][];
}

/**
 * Factory for a fast fiber sampler. Phase tables cos(iθ + jφ), sin(iθ + jφ)
 * depend only on the exponents, so they are precomputed once; per query only
 * the real moduli r_k = a_k e^{iu + jv} change.
 *
 * Returns a function (u, v) → min over sampled phases of |f| / Σ|terms|,
 * a normalized "distance to vanishing" in [0, 1]. Values near 0 certify a
 * near-zero of f on the fiber, i.e. amoeba membership.
 */
export function createFiberSampler(
  terms: AmoebaTerm[],
  phaseSteps = 20
): (u: number, v: number) => number {
  const n = terms.length;
  const S = phaseSteps * phaseSteps;
  const cosT: Float64Array[] = [];
  const sinT: Float64Array[] = [];
  for (let k = 0; k < n; k++) {
    cosT[k] = new Float64Array(S);
    sinT[k] = new Float64Array(S);
  }
  for (let a = 0; a < phaseSteps; a++) {
    const theta = (2 * Math.PI * a) / phaseSteps;
    for (let b = 0; b < phaseSteps; b++) {
      const phi = (2 * Math.PI * b) / phaseSteps;
      const s = a * phaseSteps + b;
      for (let k = 0; k < n; k++) {
        const ang = terms[k].i * theta + terms[k].j * phi;
        cosT[k][s] = Math.cos(ang);
        sinT[k][s] = Math.sin(ang);
      }
    }
  }

  const r = new Float64Array(n);
  return (u: number, v: number): number => {
    let tot = 0;
    for (let k = 0; k < n; k++) {
      r[k] = terms[k].a * Math.exp(terms[k].i * u + terms[k].j * v);
      tot += Math.abs(r[k]);
    }
    if (tot === 0) return 1;
    let best = Infinity;
    for (let s = 0; s < S; s++) {
      let re = 0;
      let im = 0;
      for (let k = 0; k < n; k++) {
        re += r[k] * cosT[k][s];
        im += r[k] * sinT[k][s];
      }
      const mag = re * re + im * im;
      if (mag < best) best = mag;
    }
    return Math.sqrt(best) / tot;
  };
}

/** Tropical evaluation over (min, +): min over monomials of c + i·X + j·Y. */
function tropicalEval(mons: TropicalMonomial[], X: number, Y: number): number {
  let best = Infinity;
  for (const m of mons) {
    const val = m.c + m.i * X + m.j * Y;
    if (val < best) best = val;
  }
  return best;
}

const EPS = 1e-9;

/**
 * Exact corner locus of a tropical polynomial, clipped to a bounding box.
 * mode 'min' (default): locus where min(c + iX + jY) is achieved at least twice.
 * mode 'max': locus where max(c + iX + jY) is achieved at least twice —
 * the natural limit shape of Maslov dequantization with coefficients t^c.
 */
export function cornerLocus(
  mons: TropicalMonomial[],
  bounds: Bounds,
  mode: 'min' | 'max' = 'min'
): TropicalSegment[] {
  // max over ℓ_k is achieved twice exactly where min over -ℓ_k is achieved twice.
  const ms =
    mode === 'max' ? mons.map((m) => ({ i: -m.i, j: -m.j, c: -m.c })) : mons;

  const segments: TropicalSegment[] = [];
  const n = ms.length;

  for (let p = 0; p < n; p++) {
    for (let q = p + 1; q < n; q++) {
      const di = ms[p].i - ms[q].i;
      const dj = ms[p].j - ms[q].j;
      const dc = ms[p].c - ms[q].c;
      if (di === 0 && dj === 0) continue; // same slope: never a transverse tie

      // Line di·X + dj·Y + dc = 0; parametrize P(s) = P0 + s·d.
      let p0x: number;
      let p0y: number;
      if (Math.abs(di) >= Math.abs(dj)) {
        p0x = -dc / di;
        p0y = 0;
      } else {
        p0x = 0;
        p0y = -dc / dj;
      }
      const dx = -dj;
      const dy = di;

      // Clip parameter interval to the bounding box.
      let s0 = -Infinity;
      let s1 = Infinity;
      const clip = (pos: number, dir: number, lo: number, hi: number): boolean => {
        if (Math.abs(dir) < EPS) return pos >= lo - EPS && pos <= hi + EPS;
        const a = (lo - pos) / dir;
        const b = (hi - pos) / dir;
        s0 = Math.max(s0, Math.min(a, b));
        s1 = Math.min(s1, Math.max(a, b));
        return true;
      };
      if (!clip(p0x, dx, bounds.xMin, bounds.xMax)) continue;
      if (!clip(p0y, dy, bounds.yMin, bounds.yMax)) continue;
      if (s0 > s1) continue;

      // Along the line, ℓ_p = ℓ_q; require ℓ_p ≤ ℓ_r for every other monomial.
      const Ap = ms[p].c + ms[p].i * p0x + ms[p].j * p0y;
      const Bp = ms[p].i * dx + ms[p].j * dy;
      let ok = true;
      for (let r = 0; r < n && ok; r++) {
        if (r === p || r === q) continue;
        const Ar = ms[r].c + ms[r].i * p0x + ms[r].j * p0y;
        const Br = ms[r].i * dx + ms[r].j * dy;
        const alpha = Ap - Ar; // need alpha + s·beta ≤ 0
        const beta = Bp - Br;
        if (Math.abs(beta) < EPS) {
          if (alpha > EPS) ok = false;
        } else if (beta > 0) {
          s1 = Math.min(s1, (EPS - alpha) / beta);
        } else {
          s0 = Math.max(s0, (EPS - alpha) / beta);
        }
        if (s0 > s1) ok = false;
      }
      if (!ok || s1 - s0 < 1e-7) continue;

      segments.push({
        x1: p0x + s0 * dx,
        y1: p0y + s0 * dy,
        x2: p0x + s1 * dx,
        y2: p0y + s1 * dy,
        p,
        q,
      });
    }
  }
  return segments;
}

/**
 * Vertices of the tropical curve (mode as in cornerLocus): points where the
 * optimum is achieved by at least three monomials, with the achiever set.
 */
export function tropicalVertices(
  mons: TropicalMonomial[],
  bounds: Bounds,
  mode: 'min' | 'max' = 'min'
): TropicalVertex[] {
  const ms =
    mode === 'max' ? mons.map((m) => ({ i: -m.i, j: -m.j, c: -m.c })) : mons;
  const n = ms.length;
  const verts: TropicalVertex[] = [];
  const tol = 1e-6;

  for (let p = 0; p < n; p++) {
    for (let q = p + 1; q < n; q++) {
      for (let r = q + 1; r < n; r++) {
        // Solve ℓ_p = ℓ_q and ℓ_p = ℓ_r.
        const a1 = ms[p].i - ms[q].i;
        const b1 = ms[p].j - ms[q].j;
        const c1 = ms[q].c - ms[p].c;
        const a2 = ms[p].i - ms[r].i;
        const b2 = ms[p].j - ms[r].j;
        const c2 = ms[r].c - ms[p].c;
        const det = a1 * b2 - a2 * b1;
        if (Math.abs(det) < EPS) continue;
        const X = (c1 * b2 - c2 * b1) / det;
        const Y = (a1 * c2 - a2 * c1) / det;
        if (X < bounds.xMin - tol || X > bounds.xMax + tol) continue;
        if (Y < bounds.yMin - tol || Y > bounds.yMax + tol) continue;

        const val = ms[p].c + ms[p].i * X + ms[p].j * Y;
        if (val > tropicalEval(ms, X, Y) + tol) continue;

        if (verts.some((w) => Math.abs(w.x - X) < tol && Math.abs(w.y - Y) < tol)) {
          continue;
        }
        const achievers: number[] = [];
        for (let k = 0; k < n; k++) {
          if (ms[k].c + ms[k].i * X + ms[k].j * Y <= val + tol) achievers.push(k);
        }
        verts.push({ x: X, y: Y, achievers });
      }
    }
  }
  return verts;
}

/** 2D convex hull (monotone chain), counter-clockwise, no repeated last point. */
function convexHull2D(points: [number, number][]): [number, number][] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const unique = pts.filter(
    (p, idx) => idx === 0 || p[0] !== pts[idx - 1][0] || p[1] !== pts[idx - 1][1]
  );
  if (unique.length <= 2) return unique;
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const p of unique) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: [number, number][] = [];
  for (let k = unique.length - 1; k >= 0; k--) {
    const p = unique[k];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

/**
 * Dual subdivision of the Newton polygon induced by the tropical curve:
 * every curve edge ↔ an edge of the subdivision (between the two tied
 * exponents), every curve vertex ↔ a 2-cell (hull of the tied exponents).
 */
export function dualSubdivision(
  mons: TropicalMonomial[],
  bounds: Bounds,
  mode: 'min' | 'max' = 'min'
): DualSubdivision {
  const segments = cornerLocus(mons, bounds, mode);
  const seen = new Set<string>();
  const edges: { p: number; q: number }[] = [];
  for (const s of segments) {
    const key = `${s.p}-${s.q}`;
    if (!seen.has(key)) {
      seen.add(key);
      edges.push({ p: s.p, q: s.q });
    }
  }

  const cells: [number, number][][] = [];
  for (const v of tropicalVertices(mons, bounds, mode)) {
    const hull = convexHull2D(v.achievers.map((k) => [mons[k].i, mons[k].j]));
    if (hull.length >= 3) cells.push(hull);
  }
  return { edges, cells };
}

/** Convex hull of the exponent set — the Newton polygon itself. */
export function newtonPolygon(mons: TropicalMonomial[]): [number, number][] {
  return convexHull2D(mons.map((m) => [m.i, m.j]));
}
