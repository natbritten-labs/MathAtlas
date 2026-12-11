/**
 * Tangent vector fields on the sphere and the torus, and their zeros with indices. The zeros are
 * found by winding numbers: each surface is covered by charts cut into small squares, the field is
 * written in chart coordinates, and a square whose boundary sees the field wind k times holds zeros
 * of total index k. The Poincaré–Hopf theorem says the indices add up to the Euler characteristic:
 * 2 on the sphere (so a field there must vanish somewhere: the hairy ball theorem) and 0 on the torus.
 */
import type { Pt } from './plane-curves';
import { type V3 } from './horned-sphere';
import { squareWinding, windingSearch, newtonZero } from './fixed-points';

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalise = (a: V3): V3 => {
  const n = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / n, a[1] / n, a[2] / n];
};

export interface SphereFieldParams {
  /** Weight of the rotation about the vertical axis (zeros at the poles, index +1 each). */
  rotate: number;
  /** Weight of the flow from one pole to the other along a tilted axis (a source and a sink). */
  flow: number;
  /** Weight of the "dipole" field with a single zero of index 2 at the north pole. */
  dipole: number;
  /** Tilt of the flow axis from vertical, in radians. */
  tilt: number;
}

/**
 * The field at a point p of the unit sphere (z up). The dipole field is the image of the constant
 * field ∂/∂u under inverse stereographic projection from the north pole, which works out to
 * (1 − z − x², −xy, x(1 − z)): tangent everywhere and zero only at (0, 0, 1).
 */
export function sphereField(p: V3, s: SphereFieldParams): V3 {
  const [x, y, z] = p;
  const rot: V3 = [-y, x, 0];
  const g: V3 = [Math.sin(s.tilt), 0, Math.cos(s.tilt)];
  const gp = dot(g, p);
  const flow: V3 = [g[0] - gp * x, g[1] - gp * y, g[2] - gp * z];
  const dip: V3 = [1 - z - x * x, -x * y, x * (1 - z)];
  return [
    s.rotate * rot[0] + s.flow * flow[0] + s.dipole * dip[0],
    s.rotate * rot[1] + s.flow * flow[1] + s.dipole * dip[1],
    s.rotate * rot[2] + s.flow * flow[2] + s.dipole * dip[2],
  ];
}

interface FieldZero {
  /** Where the zero is, on the surface (3D) and in the parameters used to draw it. */
  point: V3;
  index: number;
}

export interface ZeroReport {
  zeros: FieldZero[];
  /** Sum of the indices over every cell: the Euler characteristic, if no zero sat on a cell edge. */
  indexSum: number | null;
  /** Cells examined. */
  cells: number;
}

/** A fixed, generic rotation of the cube of charts (axis–angle), so zeros at the poles do not sit on chart edges. */
function genericFrame(attempt: number): [V3, V3, V3] {
  const k = normalise([0.3141 + attempt, 0.5772, 0.8183 - 0.3 * attempt]);
  const t = 0.7071 + 0.618 * attempt;
  const c = Math.cos(t);
  const s = Math.sin(t);
  // Rodrigues: the images of the coordinate axes under rotation by t about k.
  const rot = (v: V3): V3 => {
    const kv = cross(k, v);
    const kd = dot(k, v) * (1 - c);
    return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
  };
  return [rot([1, 0, 0]), rot([0, 1, 0]), rot([0, 0, 1])];
}

/** Merge zeros closer than `tol`, adding their indices (a zero on a cell edge can be seen from both sides). */
function mergeZeros(zeros: FieldZero[], tol = 1e-4): FieldZero[] {
  const out: FieldZero[] = [];
  for (const z of zeros) {
    const near = out.find((o) => Math.hypot(o.point[0] - z.point[0], o.point[1] - z.point[1], o.point[2] - z.point[2]) < tol);
    if (near) near.index += z.index;
    else out.push({ point: z.point, index: z.index });
  }
  return out.filter((z) => z.index !== 0);
}

/** Faces of the cube as (normal axis, sign, first tangent axis, second tangent axis), outward-oriented. */
const FACES: [number, number, number, number][] = [
  [0, 1, 1, 2],
  [1, 1, 2, 0],
  [2, 1, 0, 1],
  [0, -1, 2, 1],
  [1, -1, 0, 2],
  [2, -1, 1, 0],
];

/**
 * Zeros of a field on the unit sphere with their indices. Each of the six faces of a (rotated)
 * cube is a chart by central projection, cut into `perFace` × `perFace` squares.
 */
export function sphereZeros(field: (p: V3) => V3, perFace = 6): ZeroReport {
  for (let attempt = 0; attempt < 4; attempt++) {
    const frame = genericFrame(attempt);
    const toWorld = (q: V3): V3 => normalise([
      q[0] * frame[0][0] + q[1] * frame[1][0] + q[2] * frame[2][0],
      q[0] * frame[0][1] + q[1] * frame[1][1] + q[2] * frame[2][1],
      q[0] * frame[0][2] + q[1] * frame[1][2] + q[2] * frame[2][2],
    ]);
    const toLocal = (v: V3): V3 => [dot(v, frame[0]), dot(v, frame[1]), dot(v, frame[2])];
    let sum = 0;
    let failed = false;
    const zeros: FieldZero[] = [];
    let cells = 0;
    for (const [w, s, u, v] of FACES) {
      const chartPoint = ([a, b]: Pt): V3 => {
        const q: [number, number, number] = [0, 0, 0];
        q[w] = s;
        q[u] = a;
        q[v] = b;
        return toWorld(q);
      };
      const chartField = (ab: Pt): Pt => {
        const p = chartPoint(ab);
        const local = toLocal(p);
        const V = toLocal(field(p));
        const pw = s * local[w];
        const a = local[u] / pw;
        const b = local[v] / pw;
        return [V[u] - a * s * V[w], V[v] - b * s * V[w]];
      };
      const h = 2 / perFace;
      for (let i = 0; i < perFace; i++) {
        for (let j = 0; j < perFace; j++) {
          cells++;
          const x0 = -1 + i * h;
          const y0 = -1 + j * h;
          const k = squareWinding(chartField, x0, y0, x0 + h, y0 + h, 12, h);
          if (k === null) {
            failed = true;
            break;
          }
          sum += k;
          if (k !== 0) {
            const found = windingSearch(chartField, x0, y0, h, 14, 120);
            const at = found.zeros.length ? newtonZero(chartField, found.zeros[0]) : ([x0 + h / 2, y0 + h / 2] as Pt);
            zeros.push({ point: chartPoint(at), index: k });
          }
        }
        if (failed) break;
      }
      if (failed) break;
    }
    if (!failed) return { zeros: mergeZeros(zeros), indexSum: sum, cells };
  }
  return { zeros: [], indexSum: null, cells: 0 };
}

/** The torus with radii R (to the tube's centre) and r (of the tube), axis along z. */
const TORUS_R = 1;
const TORUS_TUBE = 0.42;

export function torusPoint(theta: number, phi: number): V3 {
  const w = TORUS_R + TORUS_TUBE * Math.cos(phi);
  return [w * Math.cos(theta), w * Math.sin(theta), TORUS_TUBE * Math.sin(phi)];
}

export interface TorusFieldParams {
  /** Weight of the flow round the central hole (∂/∂θ). */
  around: number;
  /** Weight of the flow round the tube (∂/∂φ). */
  through: number;
  /** Weight of the gradient of the height x: a maximum, a minimum and two saddles. */
  gradient: number;
}

/** The field in coordinates (θ-component, φ-component). */
function torusFieldCoords(theta: number, phi: number, s: TorusFieldParams): Pt {
  const w = TORUS_R + TORUS_TUBE * Math.cos(phi);
  // Gradient of x = w cos θ with the metric diag(w², r²).
  const gTheta = -Math.sin(theta) / w;
  const gPhi = (-Math.sin(phi) * Math.cos(theta)) / TORUS_TUBE;
  return [s.around + s.gradient * gTheta, s.through + s.gradient * gPhi];
}

/** The field as a vector in space at (θ, φ). */
export function torusField(theta: number, phi: number, s: TorusFieldParams): V3 {
  const [vt, vp] = torusFieldCoords(theta, phi, s);
  const w = TORUS_R + TORUS_TUBE * Math.cos(phi);
  const dTheta: V3 = [-w * Math.sin(theta), w * Math.cos(theta), 0];
  const dPhi: V3 = [-TORUS_TUBE * Math.sin(phi) * Math.cos(theta), -TORUS_TUBE * Math.sin(phi) * Math.sin(theta), TORUS_TUBE * Math.cos(phi)];
  return [vt * dTheta[0] + vp * dPhi[0], vt * dTheta[1] + vp * dPhi[1], vt * dTheta[2] + vp * dPhi[2]];
}

/** Zeros of a torus field with indices, on an m × m grid of the parameter square (offset off the axes). */
export function torusZeros(s: TorusFieldParams, m = 12): ZeroReport {
  for (let attempt = 0; attempt < 4; attempt++) {
    const off = 0.1234 + 0.21 * attempt;
    const h = (2 * Math.PI) / m;
    const v = ([t, p]: Pt): Pt => torusFieldCoords(t, p, s);
    let sum = 0;
    let failed = false;
    const zeros: FieldZero[] = [];
    for (let i = 0; i < m && !failed; i++) {
      for (let j = 0; j < m; j++) {
        const x0 = off + i * h;
        const y0 = off * 0.7 + j * h;
        const k = squareWinding(v, x0, y0, x0 + h, y0 + h, 12, h);
        if (k === null) {
          failed = true;
          break;
        }
        sum += k;
        if (k !== 0) {
          const found = windingSearch(v, x0, y0, h, 14, 120);
          const at = found.zeros.length ? newtonZero(v, found.zeros[0]) : ([x0 + h / 2, y0 + h / 2] as Pt);
          zeros.push({ point: torusPoint(at[0], at[1]), index: k });
        }
      }
    }
    if (!failed) return { zeros: mergeZeros(zeros), indexSum: sum, cells: m * m };
  }
  return { zeros: [], indexSum: null, cells: 0 };
}

/** Is the sphere field identically zero (all weights zero)? */
export const sphereFieldVanishes = (s: SphereFieldParams) => s.rotate === 0 && s.flow === 0 && s.dipole === 0;
export const torusFieldVanishes = (s: TorusFieldParams) => s.around === 0 && s.through === 0 && s.gradient === 0;
