import { type Expr, add, compile3, diff, parse, simplify, sub, toText } from './expr';
import { gaussLegendre } from './numeric';

/**
 * Vector fields in space and the integrals of Stokes and Gauss: oriented
 * parametric surfaces, the flux ∬_S F · n dS by composite Gauss–Legendre (and
 * adaptively, for fields with point charges near the surface), circulation
 * round the unit circle, symbolic div and curl via the CAS, fields of point
 * charges with Gauss’s law, and a family of “butterfly nets” that all share
 * the same rim.
 */

export type V3 = [number, number, number];

/** A field in space, writing F(x, y, z) into `out` (so per-frame loops do not allocate). */
export type Field3 = (x: number, y: number, z: number, out: V3) => void;

export const evalField = (F: Field3, x: number, y: number, z: number): V3 => {
  const out: V3 = [0, 0, 0];
  F(x, y, z, out);
  return out;
};

export interface CompiledField3 {
  F: Field3;
  curl: Field3;
  div: (x: number, y: number, z: number) => number;
  curlText: [string, string, string];
  divText: string;
}

/** Parse P, Q, R in x, y, z; differentiate for div F = P_x + Q_y + R_z and curl F = (R_y − Q_z, P_z − R_x, Q_x − P_y). */
export function compileField3(P: string, Q: string, R: string): CompiledField3 {
  const vars = ['x', 'y', 'z'];
  const p = parse(P, vars);
  const q = parse(Q, vars);
  const r = parse(R, vars);
  const d: Expr = simplify(add(add(diff(p, 'x'), diff(q, 'y')), diff(r, 'z')));
  const c: [Expr, Expr, Expr] = [
    simplify(sub(diff(r, 'y'), diff(q, 'z'))),
    simplify(sub(diff(p, 'z'), diff(r, 'x'))),
    simplify(sub(diff(q, 'x'), diff(p, 'y'))),
  ];
  const fp = compile3(p);
  const fq = compile3(q);
  const fr = compile3(r);
  const c0 = compile3(c[0]);
  const c1 = compile3(c[1]);
  const c2 = compile3(c[2]);
  return {
    F: (x, y, z, out) => {
      out[0] = fp(x, y, z);
      out[1] = fq(x, y, z);
      out[2] = fr(x, y, z);
    },
    curl: (x, y, z, out) => {
      out[0] = c0(x, y, z);
      out[1] = c1(x, y, z);
      out[2] = c2(x, y, z);
    },
    div: compile3(d),
    curlText: [toText(c[0]), toText(c[1]), toText(c[2])],
    divText: toText(d),
  };
}

/**
 * An oriented surface r(u, v) for (u, v) ∈ [0, 1]², written into `out`. Its
 * orientation is that of r_u × r_v.
 */
export type Surface = (u: number, v: number, out: V3) => void;

const ru: V3 = [0, 0, 0];
const rv: V3 = [0, 0, 0];
const ra: V3 = [0, 0, 0];
const rb: V3 = [0, 0, 0];

/** The normal vector r_u × r_v at (u, v) (not unit: its length is the area stretch), by central differences. */
export function surfaceNormal(S: Surface, u: number, v: number, out: V3, h = 1e-6) {
  S(u + h, v, ra);
  S(u - h, v, rb);
  for (let k = 0; k < 3; k++) ru[k] = (ra[k] - rb[k]) / (2 * h);
  S(u, v + h, ra);
  S(u, v - h, rb);
  for (let k = 0; k < 3; k++) rv[k] = (ra[k] - rb[k]) / (2 * h);
  out[0] = ru[1] * rv[2] - ru[2] * rv[1];
  out[1] = ru[2] * rv[0] - ru[0] * rv[2];
  out[2] = ru[0] * rv[1] - ru[1] * rv[0];
}

/**
 * ∬_S F · n dS = ∬ F(r(u, v)) · (r_u × r_v) du dv by composite Gauss–Legendre:
 * `nu` × `nv` panels with `order` nodes each way.
 */
export function surfaceFlux(F: Field3, S: Surface, { nu = 16, nv = 32, order = 4 } = {}): number {
  const { nodes, weights } = gaussLegendre(order);
  const p: V3 = [0, 0, 0];
  const n: V3 = [0, 0, 0];
  const f: V3 = [0, 0, 0];
  let total = 0;
  for (let a = 0; a < nu; a++)
    for (let i = 0; i < order; i++) {
      const u = (a + 0.5 + nodes[i] / 2) / nu;
      const wu = weights[i] / (2 * nu);
      for (let b = 0; b < nv; b++)
        for (let j = 0; j < order; j++) {
          const v = (b + 0.5 + nodes[j] / 2) / nv;
          S(u, v, p);
          surfaceNormal(S, u, v, n);
          F(p[0], p[1], p[2], f);
          const d = f[0] * n[0] + f[1] * n[1] + f[2] * n[2];
          if (Number.isFinite(d)) total += wu * (weights[j] / (2 * nv)) * d;
        }
    }
  return total;
}

const GL3 = gaussLegendre(3);

/** Flux through the parameter rectangle [u0, u1] × [v0, v1] with a 3 × 3 Gauss rule. */
function patchFlux(F: Field3, S: Surface, u0: number, u1: number, v0: number, v1: number, p: V3, n: V3, f: V3): number {
  const { nodes, weights } = GL3;
  let s = 0;
  for (let i = 0; i < 3; i++) {
    const u = (u0 + u1) / 2 + ((u1 - u0) / 2) * nodes[i];
    for (let j = 0; j < 3; j++) {
      const v = (v0 + v1) / 2 + ((v1 - v0) / 2) * nodes[j];
      S(u, v, p);
      surfaceNormal(S, u, v, n);
      F(p[0], p[1], p[2], f);
      const d = f[0] * n[0] + f[1] * n[1] + f[2] * n[2];
      if (Number.isFinite(d)) s += weights[i] * weights[j] * d;
    }
  }
  return (s * (u1 - u0) * (v1 - v0)) / 4;
}

/**
 * Adaptive flux: start from a `grid` × `grid` cover of the parameter square
 * and split any patch whose 3 × 3 Gauss estimate disagrees with the sum over
 * its four quarters by more than `tol` times its share of the square,
 * down to `maxDepth` levels. This copes with point charges close to the
 * surface, where the integrand is sharply peaked.
 */
export function adaptiveFlux(F: Field3, S: Surface, { tol = 1e-3, grid = 6, maxDepth = 7 } = {}): number {
  const p: V3 = [0, 0, 0];
  const n: V3 = [0, 0, 0];
  const f: V3 = [0, 0, 0];
  const rec = (u0: number, u1: number, v0: number, v1: number, whole: number, depth: number): number => {
    const um = (u0 + u1) / 2;
    const vm = (v0 + v1) / 2;
    const q1 = patchFlux(F, S, u0, um, v0, vm, p, n, f);
    const q2 = patchFlux(F, S, um, u1, v0, vm, p, n, f);
    const q3 = patchFlux(F, S, u0, um, vm, v1, p, n, f);
    const q4 = patchFlux(F, S, um, u1, vm, v1, p, n, f);
    const parts = q1 + q2 + q3 + q4;
    const share = (u1 - u0) * (v1 - v0);
    if (depth >= maxDepth || Math.abs(parts - whole) <= tol * share) return parts;
    return (
      rec(u0, um, v0, vm, q1, depth + 1) +
      rec(um, u1, v0, vm, q2, depth + 1) +
      rec(u0, um, vm, v1, q3, depth + 1) +
      rec(um, u1, vm, v1, q4, depth + 1)
    );
  };
  let total = 0;
  for (let a = 0; a < grid; a++)
    for (let b = 0; b < grid; b++) {
      const u0 = a / grid;
      const u1 = (a + 1) / grid;
      const v0 = b / grid;
      const v1 = (b + 1) / grid;
      total += rec(u0, u1, v0, v1, patchFlux(F, S, u0, u1, v0, v1, p, n, f), 0);
    }
  return total;
}

// ——— surfaces ———

/**
 * A surface swept round the z-axis from an apex (u = 0) out to a rim (u = 1):
 * r(u, v) = (ρ cos θ, ρ sin θ, z) with θ = 2πv. Oriented by r_u × r_v, which
 * at a flat disk points up (+z), matching a counterclockwise rim.
 */
function revolved(profile: (s: number, theta: number) => [number, number], shiftX?: (s: number, theta: number, z: number) => number): Surface {
  return (u, v, out) => {
    const theta = 2 * Math.PI * v;
    const [rho, z] = profile(u, theta);
    out[0] = rho * Math.cos(theta) + (shiftX ? shiftX(u, theta, z) : 0);
    out[1] = rho * Math.sin(theta);
    out[2] = z;
  };
}

export const disk = (R: number): Surface => revolved((s) => [R * s, 0]);
export const hemisphere = (R: number): Surface => revolved((s) => [R * Math.sin((Math.PI / 2) * s), R * Math.cos((Math.PI / 2) * s)]);
export const paraboloidCap = (R: number, H: number): Surface => revolved((s) => [R * s, H * (1 - s * s)]);
/** The sphere of radius R about the origin, outward normal. */
const sphere = (R: number): Surface => revolved((s) => [R * Math.sin(Math.PI * s), R * Math.cos(Math.PI * s)]);

/** The side of the cylinder of radius R from z = −H to H, outward normal. */
export const cylinderSide = (R: number, H: number): Surface => (u, v, out) => {
  const theta = 2 * Math.PI * v;
  out[0] = R * Math.cos(theta);
  out[1] = R * Math.sin(theta);
  out[2] = H - 2 * H * u;
};

/** A flat parallelogram corner + u·eu + v·ev, oriented by eu × ev. */
const parallelogram = (corner: V3, eu: V3, ev: V3): Surface => (u, v, out) => {
  out[0] = corner[0] + u * eu[0] + v * ev[0];
  out[1] = corner[1] + u * eu[1] + v * ev[1];
  out[2] = corner[2] + u * eu[2] + v * ev[2];
};

/** The six faces of the box centred at c with half-side h, each oriented outwards. */
export function boxFaces(c: V3, h: number): Surface[] {
  const L = 2 * h;
  const [x, y, z] = c;
  return [
    parallelogram([x + h, y - h, z - h], [0, L, 0], [0, 0, L]), // +x: ŷ × ẑ = x̂
    parallelogram([x - h, y - h, z - h], [0, 0, L], [0, L, 0]), // −x
    parallelogram([x - h, y + h, z - h], [0, 0, L], [L, 0, 0]), // +y: ẑ × x̂ = ŷ
    parallelogram([x - h, y - h, z - h], [L, 0, 0], [0, 0, L]), // −y
    parallelogram([x - h, y - h, z + h], [L, 0, 0], [0, L, 0]), // +z
    parallelogram([x - h, y - h, z - h], [0, L, 0], [L, 0, 0]), // −z
  ];
}

/** A sphere of radius R centred at c. */
export const sphereAt = (c: V3, R: number): Surface => {
  const S = sphere(R);
  return (u, v, out) => {
    S(u, v, out);
    out[0] += c[0];
    out[1] += c[1];
    out[2] += c[2];
  };
};

/** Rotate a surface by tilting its +z axis towards +x by `alpha` and then turning about z by `beta`, and lift it by `dz`. */
export function tilted(S: Surface, alpha: number, beta: number, dz = 0): Surface {
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  const cb = Math.cos(beta);
  const sb = Math.sin(beta);
  return (u, v, out) => {
    S(u, v, out);
    const [x, y, z] = out;
    // about y by alpha: (x, z) → (x cos α + z sin α, −x sin α + z cos α)
    const x1 = x * ca + z * sa;
    const z1 = -x * sa + z * ca;
    out[0] = x1 * cb - y * sb;
    out[1] = x1 * sb + y * cb;
    out[2] = z1 + dz;
  };
}

/** The unit normal of a surface tilted by (alpha, beta) whose own normal was +z. */
export function tiltedAxis(alpha: number, beta: number): V3 {
  return [Math.sin(alpha) * Math.cos(beta), Math.sin(alpha) * Math.sin(beta), Math.cos(alpha)];
}

// ——— circulation and nets ———

/** ∮ F · dr round the circle of radius R in the plane z = 0, counterclockwise seen from above. */
export function rimCirculation(F: Field3, R = 1, panels = 32, order = 6): number {
  const { nodes, weights } = gaussLegendre(order);
  const f: V3 = [0, 0, 0];
  let s = 0;
  for (let p = 0; p < panels; p++)
    for (let i = 0; i < order; i++) {
      const t = (2 * Math.PI * (p + 0.5 + nodes[i] / 2)) / panels;
      const c = Math.cos(t);
      const sn = Math.sin(t);
      F(R * c, R * sn, 0, f);
      const d = R * (-f[0] * sn + f[1] * c);
      if (Number.isFinite(d)) s += ((Math.PI * weights[i]) / panels) * d;
    }
  return s;
}

export interface NetShape {
  /** 0: flat disk, 0.5: hemisphere, 1: a deep net */
  bulge: number;
  /** 0..1: ripples in the fabric */
  wobble: number;
  /** −1..1: the bottom of the net swings sideways */
  tilt: number;
}

/**
 * A butterfly net on the unit circle: a surface of revolution about the
 * z-axis from its tip (u = 0) to the rim (u = 1), deformed by ripples and a
 * sideways swing that both vanish at the rim, so every member of the family
 * has exactly the same boundary circle, with the same orientation.
 */
export function netSurface({ bulge, wobble, tilt }: NetShape): Surface {
  const b = Math.max(0, Math.min(1, bulge));
  return revolved(
    (s, theta) => {
      const sq = Math.sin((Math.PI / 2) * s);
      const cq = Math.cos((Math.PI / 2) * s);
      let rho: number;
      let z: number;
      if (b <= 0.5) {
        const k = b / 0.5;
        rho = (1 - k) * s + k * sq;
        z = k * cq;
      } else {
        const m = (b - 0.5) / 0.5;
        rho = sq * (1 + 0.35 * m * Math.sin(Math.PI * s));
        z = (1 + 1.6 * m) * cq;
      }
      const bump = Math.sin(Math.PI * s);
      rho *= 1 + 0.28 * wobble * bump * Math.sin(3 * theta + 4 * s);
      z *= 1 + 0.25 * wobble * bump * Math.cos(2 * theta);
      return [rho, z];
    },
    (_s, _theta, z) => 0.55 * tilt * z
  );
}

// ——— point charges ———

export interface Charge {
  p: V3;
  q: number;
}

/** F = ∑ q (r − p)/|r − p|³, the field of point charges (Coulomb, with 4πε₀ = 1). */
export function chargeField(charges: readonly Charge[]): Field3 {
  return (x, y, z, out) => {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    for (const { p, q } of charges) {
      const dx = x - p[0];
      const dy = y - p[1];
      const dz = z - p[2];
      const r2 = dx * dx + dy * dy + dz * dz;
      const k = q / (r2 * Math.sqrt(r2));
      out[0] += k * dx;
      out[1] += k * dy;
      out[2] += k * dz;
    }
  };
}
