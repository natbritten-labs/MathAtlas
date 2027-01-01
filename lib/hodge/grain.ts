/**
 * The brushing on the body in `./sculpture`: a flow along its skin, made of a calm part, springs and
 * drains (a gradient) and whorls (a rotation), calculated with the discrete calculus of `./dec`.
 *
 *  - `calmFlows`: the flows with no springs, drains or whorls. Each is named by its amounts, the
 *    integrals round the 2g loops of the body, and there is exactly one for every choice of amounts.
 *  - `Storm`: the rest. The gradient dα keeps one number per vertex and the rotation ⋆⁻¹d₁ᵀs one per
 *    triangle. Smoothing the flow, ∂ω/∂t = −Δω, is the ordinary spreading of heat in each of those two
 *    lists, so a step costs little, and the calm part is never touched.
 *  - `stillPoints`: where a flow stands still, and how it turns there. The sum is always 2 − 2g.
 *  - `bandAround`: carries the arrows from the skin to a thin layer of cells around it, for drawing.
 */
import { combine, complexStructure, cotanStars } from './complex-structure';
import { d0, d1T, faceVectors, harmonicBasis, inner1, type Stars } from './dec';
import { dualHarmonicBasis } from './harmonic';
import type { Mesh } from './mesh';
import type { Body } from './sculpture';

// ---------------------------------------------------------------- calm flows

export interface CalmFlows {
  stars: Stars;
  /** Flow i has amount 1 round loop i and none round the others */
  each: Float64Array[];
  /** The energy of the flow with amounts c is Σ cᵢ energy[i][j] cⱼ */
  energy: number[][];
  /** Turning every stroke by a right angle turns the amounts c into turn · c */
  turn: number[][];
}

/** All the calm flows of a body, or null if the loops do not tell them apart */
export function calmFlows({ mesh, loops }: Body): CalmFlows | null {
  const stars = cotanStars(mesh);
  const each = dualHarmonicBasis(harmonicBasis(mesh, stars), loops);
  const structure = each && complexStructure(mesh, stars, each);
  if (!each || !structure) return null;
  return { stars, each, energy: each.map((a) => each.map((b) => inner1(stars, a, b))), turn: structure.J };
}

/** The energy of the calm flow with these amounts */
export function calmEnergy(energy: readonly (readonly number[])[], amounts: readonly number[]): number {
  return energy.reduce((sum, row, i) => sum + amounts[i] * row.reduce((s, x, j) => s + x * amounts[j], 0), 0);
}

// ---------------------------------------------------------------- springs, drains and whorls

/** Heat spreading over places joined in pairs: mass · du/dt = Σ weight · (neighbour − u) */
class Spreading {
  private diagonal: Float64Array;
  private r: Float64Array; private z: Float64Array; private p: Float64Array; private q: Float64Array;
  constructor(private mass: Float64Array, private pairs: Int32Array, private weight: Float64Array) {
    const n = mass.length;
    this.diagonal = new Float64Array(n);
    weight.forEach((w, e) => { this.diagonal[pairs[2 * e]] += w; this.diagonal[pairs[2 * e + 1]] += w; });
    [this.r, this.z, this.p, this.q] = [0, 1, 2, 3].map(() => new Float64Array(n));
  }
  /** One implicit step, in place, by conjugate gradients. It is stable however long the step. */
  step(u: Float64Array, dt: number, tolerance = 1e-5) {
    const { mass, pairs, weight, diagonal, r, z, p, q } = this, n = u.length;
    const apply = (x: Float64Array) => {
      for (let i = 0; i < n; i++) q[i] = mass[i] * x[i];
      for (let e = 0; e < weight.length; e++) {
        const a = pairs[2 * e], b = pairs[2 * e + 1], flux = dt * weight[e] * (x[a] - x[b]);
        q[a] += flux;
        q[b] -= flux;
      }
    };
    apply(u);
    let rz = 0, size = 0;
    for (let i = 0; i < n; i++) {
      const d = mass[i] + dt * diagonal[i], b = mass[i] * u[i];
      r[i] = b - q[i];
      z[i] = p[i] = r[i] / d;
      rz += r[i] * z[i];
      size += (b * b) / d;
    }
    for (let k = 0; k < 800 && rz > tolerance * tolerance * size; k++) {
      apply(p);
      let pq = 0;
      for (let i = 0; i < n; i++) pq += p[i] * q[i];
      if (!(pq > 0)) break;
      const by = rz / pq;
      let next = 0;
      for (let i = 0; i < n; i++) {
        u[i] += by * p[i];
        r[i] -= by * q[i];
        z[i] = r[i] / (mass[i] + dt * diagonal[i]);
        next += r[i] * z[i];
      }
      for (let i = 0; i < n; i++) p[i] = z[i] + (next / rz) * p[i];
      rz = next;
    }
  }
}

export type Spot = 'whorl' | 'spring' | 'drain';
export interface Mark { kind: Spot; place: readonly [number, number, number]; width: number; strength: number }

/** Everything in a flow that is not calm */
export class Storm {
  /** One number per vertex. Its gradient runs out of the springs and into the drains. */
  slope: Float64Array;
  /** One number per triangle. The flow circles its peaks and hollows. */
  swirl: Float64Array;
  private middles: Float64Array;
  private ofSlope: Spreading;
  private ofSwirl: Spreading;

  constructor(private mesh: Mesh, private stars: Stars) {
    const { vertexCount: V, edgeCount: E, faceCount: F, positions: p, faces } = mesh;
    this.slope = new Float64Array(V);
    this.swirl = new Float64Array(F);
    this.ofSlope = new Spreading(stars.star0, mesh.edges, stars.star1);
    const across = new Int32Array(2 * E);
    for (let f = 0; f < F; f++) for (let k = 0; k < 3; k++) across[2 * mesh.faceEdges[3 * f + k] + (mesh.faceSigns[3 * f + k] > 0 ? 0 : 1)] = f;
    this.ofSwirl = new Spreading(stars.star2.map((x) => 1 / x), across, stars.star1.map((x) => 1 / x));
    // Each triangle is measured at the middle of the circle through its corners, where the calculus expects it
    this.middles = new Float64Array(3 * F);
    for (let f = 0; f < F; f++) {
      const [a, b, c] = [3 * faces[3 * f], 3 * faces[3 * f + 1], 3 * faces[3 * f + 2]];
      const far = (i: number, j: number) => (p[i] - p[j]) ** 2 + (p[i + 1] - p[j + 1]) ** 2 + (p[i + 2] - p[j + 2]) ** 2;
      const [A, B, C] = [far(b, c), far(c, a), far(a, b)], w = [A * (B + C - A), B * (C + A - B), C * (A + B - C)], all = w[0] + w[1] + w[2];
      for (let k = 0; k < 3; k++) this.middles[3 * f + k] = (w[0] * p[a + k] + w[1] * p[b + k] + w[2] * p[c + k]) / all;
    }
  }

  /** Brush a mark into the metal */
  add({ kind, place: [x, y, z], width, strength }: Mark) {
    const whorl = kind === 'whorl', list = whorl ? this.swirl : this.slope, p = whorl ? this.middles : this.mesh.positions;
    const by = strength * width * (kind === 'spring' ? -1 : 1), narrow = 1 / (2 * width * width);
    for (let i = 0; i < list.length; i++) {
      const far = ((p[3 * i] - x) ** 2 + (p[3 * i + 1] - y) ** 2 + (p[3 * i + 2] - z) ** 2) * narrow;
      if (far < 16) list[i] += by * Math.exp(-far);
    }
  }

  /** Let it smooth itself for a while */
  smooth(dt: number, tolerance?: number) {
    this.ofSlope.step(this.slope, dt, tolerance);
    this.ofSwirl.step(this.swirl, dt, tolerance);
  }
  clear() { this.slope.fill(0); this.swirl.fill(0); }

  /** The springs and drains, as a flow */
  gradient(): Float64Array { return d0(this.mesh, this.slope); }
  /** The whorls, as a flow */
  rotation(): Float64Array {
    const out = d1T(this.mesh, this.swirl);
    for (let e = 0; e < out.length; e++) out[e] /= this.stars.star1[e];
    return out;
  }
}

/** The whole flow: the calm one with these amounts, and the storm */
export function wholeFlow(calm: CalmFlows, amounts: readonly number[], storm: Storm): Float64Array {
  const out = storm.gradient(), whorls = storm.rotation(), still = combine(calm.each, amounts, out.length);
  for (let e = 0; e < out.length; e++) out[e] += whorls[e] + still[e];
  return out;
}

// ---------------------------------------------------------------- where it stands still

/**
 * The places where a flow stands still, read from the signs along the edges alone. Walk once round a
 * vertex or a triangle and count how often the flow changes between leaving and arriving (or between
 * forwards and backwards). With c changes the flow turns 1 − c/2 times. The numbers always add up to
 * V − E + F. A calm flow has no springs, drains or whorls, so each of its numbers is 0 or below, and
 * for two holes two four-way points of −1 are left.
 */
export function stillPoints(mesh: Mesh, flow: ArrayLike<number>): { at: 'vertex' | 'face'; id: number; turns: number }[] {
  const { faceEdges, faceSigns, faces, faceCount, vertexCount } = mesh;
  const changes = new Int32Array(vertexCount), out: { at: 'vertex' | 'face'; id: number; turns: number }[] = [];
  for (let f = 0; f < faceCount; f++) {
    const along = [0, 1, 2].map((k) => faceSigns[3 * f + k] * flow[faceEdges[3 * f + k]] >= 0);
    let here = 0;
    for (let k = 0; k < 3; k++) {
      // The corner between side k and the next is at the end of side k
      if (along[k] === along[(k + 1) % 3]) changes[faces[3 * f + ((k + 1) % 3)]]++;
      else here++;
    }
    if (here !== 2) out.push({ at: 'face', id: f, turns: 1 - here / 2 });
  }
  for (let v = 0; v < vertexCount; v++) if (changes[v] !== 2) out.push({ at: 'vertex', id: v, turns: 1 - changes[v] / 2 });
  return out;
}

// ---------------------------------------------------------------- for drawing

/** An arrow at each vertex: the average of the triangles round it, laid flat on the skin */
export function arrows(mesh: Mesh, flow: ArrayLike<number>, outwards: ArrayLike<number>): Float32Array {
  const each = faceVectors(mesh, flow), { faces, positions: p, vertexCount, faceCount } = mesh;
  const sum = new Float32Array(3 * vertexCount), total = new Float32Array(vertexCount);
  for (let f = 0; f < faceCount; f++) {
    const [a, b, c] = [3 * faces[3 * f], 3 * faces[3 * f + 1], 3 * faces[3 * f + 2]];
    const [ux, uy, uz, wx, wy, wz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    const area = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx);
    for (const v of [a, b, c]) {
      for (let k = 0; k < 3; k++) sum[v + k] += area * each[3 * f + k];
      total[v / 3] += area;
    }
  }
  for (let v = 0; v < vertexCount; v++) {
    const [x, y, z] = [outwards[3 * v], outwards[3 * v + 1], outwards[3 * v + 2]];
    const up = sum[3 * v] * x + sum[3 * v + 1] * y + sum[3 * v + 2] * z;
    sum[3 * v] = (sum[3 * v] - up * x) / total[v];
    sum[3 * v + 1] = (sum[3 * v + 1] - up * y) / total[v];
    sum[3 * v + 2] = (sum[3 * v + 2] - up * z) / total[v];
  }
  return sum;
}

/** A block of cubic cells that holds the body */
export interface Block { from: [number, number, number]; cell: number; size: [number, number, number] }
export function blockAround(mesh: Mesh, cell: number, margin: number): Block {
  const from = [0, 0, 0] as Block['from'], size = [0, 0, 0] as Block['size'];
  for (let c = 0; c < 3; c++) {
    let [low, high] = [Infinity, -Infinity];
    for (let v = c; v < mesh.positions.length; v += 3) { low = Math.min(low, mesh.positions[v]); high = Math.max(high, mesh.positions[v]); }
    from[c] = low - margin;
    size[c] = Math.ceil((high - low + 2 * margin) / cell) + 1;
  }
  return { from, cell, size };
}

/** The cells near the skin. Each takes its value from the nearest point of the skin: three vertices and their shares. */
export interface Band { cells: Uint32Array; corners: Uint32Array; shares: Float32Array }
export function bandAround(mesh: Mesh, { from, cell, size }: Block, reach: number): Band {
  const all = size[0] * size[1] * size[2], best = new Float32Array(all).fill(reach * reach);
  const corner = new Uint32Array(3 * all), share = new Float32Array(3 * all), { positions: p, faces } = mesh;
  for (let f = 0; f < faces.length; f += 3) {
    const ids = [faces[f], faces[f + 1], faces[f + 2]], [a, b, c] = ids.map((v) => [p[3 * v], p[3 * v + 1], p[3 * v + 2]]);
    const lo = [0, 0, 0], hi = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.max(0, Math.ceil((Math.min(a[k], b[k], c[k]) - reach - from[k]) / cell));
      hi[k] = Math.min(size[k] - 1, Math.floor((Math.max(a[k], b[k], c[k]) + reach - from[k]) / cell));
    }
    for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
      const q = [from[0] + i * cell, from[1] + j * cell, from[2] + k * cell], w = nearestShares(q, a, b, c);
      let far = 0;
      for (let m = 0; m < 3; m++) far += (w[0] * a[m] + w[1] * b[m] + w[2] * c[m] - q[m]) ** 2;
      const id = (k * size[1] + j) * size[0] + i;
      if (far < best[id]) { best[id] = far; corner.set(ids, 3 * id); share.set(w, 3 * id); }
    }
  }
  const cells: number[] = [];
  for (let id = 0; id < all; id++) if (share[3 * id] + share[3 * id + 1] + share[3 * id + 2] > 0) cells.push(id);
  const out = { cells: Uint32Array.from(cells), corners: new Uint32Array(3 * cells.length), shares: new Float32Array(3 * cells.length) };
  cells.forEach((id, n) => {
    out.corners.set(corner.subarray(3 * id, 3 * id + 3), 3 * n);
    out.shares.set(share.subarray(3 * id, 3 * id + 3), 3 * n);
  });
  return out;
}

/** The shares of the three corners in the point of a triangle nearest to q */
function nearestShares(q: number[], a: number[], b: number[], c: number[]): [number, number, number] {
  const dot = (ux: number, uy: number, uz: number, v: number[], w: number[]) => ux * (v[0] - w[0]) + uy * (v[1] - w[1]) + uz * (v[2] - w[2]);
  const d1 = dot(q[0] - a[0], q[1] - a[1], q[2] - a[2], b, a), d2 = dot(q[0] - a[0], q[1] - a[1], q[2] - a[2], c, a);
  if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const d3 = dot(q[0] - b[0], q[1] - b[1], q[2] - b[2], b, a), d4 = dot(q[0] - b[0], q[1] - b[1], q[2] - b[2], c, a);
  if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
  const d5 = dot(q[0] - c[0], q[1] - c[1], q[2] - c[2], b, a), d6 = dot(q[0] - c[0], q[1] - c[1], q[2] - c[2], c, a);
  if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
  const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); return [1 - t, t, 0]; }
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); return [1 - t, 0, t]; }
  if (va <= 0 && d4 >= d3 && d5 >= d6) { const t = (d4 - d3) / (d4 - d3 + d5 - d6); return [0, 1 - t, t]; }
  const sum = va + vb + vc;
  return [va / sum, vb / sum, vc / sum];
}
