/**
 * Plane electrostatics from the complex potential
 *
 *   Ω(z) = Σ qₖ log(z − zₖ) = φ + iψ,
 *
 * for line charges qₖ at zₖ (units where 1/(2πε₀) = 1). The electric potential
 * is V = −φ, so equipotentials are level sets of φ = Σ qₖ log|z − zₖ|, and
 * field lines are level sets of the stream function ψ = Σ qₖ arg(z − zₖ). The
 * field itself is E = conj(Ω′(z)) = Σ qₖ (z − zₖ)/|z − zₖ|², pointing away from
 * positive charges.
 *
 * ψ is multi-valued: it jumps by 2πqₖ on any curve around zₖ. Contouring it on
 * a grid with one global branch would draw fake lines along the branch cuts, so
 * each grid cell unwraps the angles at its corners relative to one corner
 * first. With integer charges, every jump is a multiple of the level spacing
 * 2π/n, so the levels mean the same thing on every branch and a charge q sends
 * out exactly n·|q| field lines.
 */

import type { Complex } from './arithmetic';

export interface Charge {
  re: number;
  im: number;
  /** Charge in units; an integer for field lines to close up consistently. */
  q: number;
}

export interface Grid {
  x0: number;
  y0: number;
  /** Spacing between samples. */
  h: number;
  /** Number of samples along x and y. */
  nx: number;
  ny: number;
}

/** E = conj(Ω′(z)) */
export function electricField(charges: Charge[], z: Complex): Complex {
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = z.re - c.re;
    const dy = z.im - c.im;
    const r2 = dx * dx + dy * dy;
    if (r2 === 0) return { re: NaN, im: NaN };
    ex += (c.q * dx) / r2;
    ey += (c.q * dy) / r2;
  }
  return { re: ex, im: ey };
}

/** φ = Re Ω sampled on the grid (row-major, j·nx + i). V = −φ is the electric potential. */
export function sampleRealPotential(charges: Charge[], g: Grid): Float64Array {
  const out = new Float64Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) {
    const y = g.y0 + j * g.h;
    for (let i = 0; i < g.nx; i++) {
      const x = g.x0 + i * g.h;
      let phi = 0;
      for (const c of charges) phi += 0.5 * c.q * Math.log((x - c.re) ** 2 + (y - c.im) ** 2);
      out[j * g.nx + i] = phi;
    }
  }
  return out;
}

/**
 * Segments of a level set inside one cell with corner values v00 (x, y),
 * v10 (x + h, y), v11 (x + h, y + h), v01 (x, y + h). Saddle cells are
 * resolved with the average of the corners. Appends x1, y1, x2, y2 to `out`.
 */
function cellSegments(
  v00: number,
  v10: number,
  v11: number,
  v01: number,
  level: number,
  x: number,
  y: number,
  h: number,
  out: number[],
) {
  const a = v00 - level;
  const b = v10 - level;
  const c = v11 - level;
  const d = v01 - level;
  const pts: number[] = [];
  // A corner exactly on the level counts as above it, so lines through grid nodes are not lost.
  const sa = a >= 0;
  const sb = b >= 0;
  const sc = c >= 0;
  const sd = d >= 0;
  // edges: 0 bottom (00–10), 1 right (10–11), 2 top (01–11), 3 left (00–01)
  if (sa !== sb) pts.push(0, x + (a / (a - b)) * h, y);
  if (sb !== sc) pts.push(1, x + h, y + (b / (b - c)) * h);
  if (sd !== sc) pts.push(2, x + (d / (d - c)) * h, y + h);
  if (sa !== sd) pts.push(3, x, y + (a / (a - d)) * h);
  const n = pts.length / 3;
  const emit = (e: number, f: number) => {
    const x1 = pts[3 * e + 1];
    const y1 = pts[3 * e + 2];
    const x2 = pts[3 * f + 1];
    const y2 = pts[3 * f + 2];
    // Skip the zero-length pieces a level produces when it just touches a corner
    if (x1 !== x2 || y1 !== y2) out.push(x1, y1, x2, y2);
  };
  if (n === 2) {
    emit(0, 1);
  } else if (n === 4) {
    // Saddle: the average of the corners decides which pairs of edges join
    if (((a + b + c + d) / 4 >= 0) === sa) {
      emit(0, 1);
      emit(2, 3);
    } else {
      emit(0, 3);
      emit(1, 2);
    }
  }
}

/**
 * Marching squares on a sampled field: all segments of every level k·step
 * (k an integer) that the field crosses. Cells with a non-finite corner are skipped.
 */
export function contourLevels(values: ArrayLike<number>, g: Grid, step: number, offset = 0): number[] {
  const out: number[] = [];
  for (let j = 0; j + 1 < g.ny; j++) {
    for (let i = 0; i + 1 < g.nx; i++) {
      const v00 = values[j * g.nx + i];
      const v10 = values[j * g.nx + i + 1];
      const v11 = values[(j + 1) * g.nx + i + 1];
      const v01 = values[(j + 1) * g.nx + i];
      if (!Number.isFinite(v00 + v10 + v11 + v01)) continue;
      const lo = Math.min(v00, v10, v11, v01);
      const hi = Math.max(v00, v10, v11, v01);
      for (let k = Math.ceil((lo - offset) / step); k * step + offset <= hi; k++) {
        cellSegments(v00, v10, v11, v01, k * step + offset, g.x0 + i * g.h, g.y0 + j * g.h, g.h, out);
      }
    }
  }
  return out;
}

const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/**
 * Field lines as level sets of ψ, `linesPerUnit` of them per unit of charge,
 * with no false lines along branch cuts. Cells within `clearance` of a charge
 * are skipped (the lines converge there anyway).
 */
export function fieldLineSegments(
  charges: Charge[],
  g: Grid,
  linesPerUnit = 16,
  clearance = 1.5 * g.h,
): number[] {
  const out: number[] = [];
  if (!charges.length) return out;
  const n = g.nx * g.ny;
  const angles = charges.map((c) => {
    const a = new Float64Array(n);
    for (let j = 0; j < g.ny; j++) {
      const y = g.y0 + j * g.h;
      for (let i = 0; i < g.nx; i++) a[j * g.nx + i] = Math.atan2(y - c.im, g.x0 + i * g.h - c.re);
    }
    return a;
  });
  const step = (2 * Math.PI) / linesPerUnit;
  for (let j = 0; j + 1 < g.ny; j++) {
    const y = g.y0 + j * g.h;
    for (let i = 0; i + 1 < g.nx; i++) {
      const x = g.x0 + i * g.h;
      const cx = x + g.h / 2;
      const cy = y + g.h / 2;
      if (charges.some((c) => Math.hypot(cx - c.re, cy - c.im) < clearance)) continue;
      const idx = [j * g.nx + i, j * g.nx + i + 1, (j + 1) * g.nx + i + 1, (j + 1) * g.nx + i];
      const v = [0, 0, 0, 0];
      for (let k = 0; k < charges.length; k++) {
        const a = angles[k];
        const base = a[idx[0]];
        const q = charges[k].q;
        v[0] += q * base;
        for (let m = 1; m < 4; m++) v[m] += q * (base + wrap(a[idx[m]] - base));
      }
      const lo = Math.min(v[0], v[1], v[2], v[3]);
      const hi = Math.max(v[0], v[1], v[2], v[3]);
      for (let k = Math.ceil(lo / step); k * step <= hi; k++) {
        cellSegments(v[0], v[1], v[2], v[3], k * step, x, y, g.h, out);
      }
    }
  }
  return out;
}
