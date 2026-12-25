/**
 * Finding where a line of sight first meets a surface p(x, y, z) = 0.
 *
 * Along a ray the equation is a polynomial in one variable. It is written in the Bernstein basis of the
 * piece of ray inside the viewing ball, where the number of sign changes among the coefficients bounds
 * the number of roots: none means none, one means exactly one. Pieces with more are cut shorter. So a
 * thin sheet or a sharp point cannot slip between two samples. The fragment shader and the
 * processor version below run the same steps.
 */
import { degree, diff, terms, type Poly } from './poly';
import { qnum } from './rational';
import { withoutRepeats } from './squarefree';

export const MAX_SURFACE_DEGREE = 8;
/** Steps along one ray before giving up, and the shortest piece looked at, as a share of the ray. */
const STEPS = 64;
const SHORTEST = 1 / 4096;
/** Values smaller than this share of the largest on the ray count as zero. The shader, with shorter numbers, needs more. */
const NOISE = 1e-12;
export const SHADER_NOISE = 4e-7;

const choose = (n: number, k: number) => {
  let c = 1;
  for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
  return c;
};

/** Takes values at d+1 nodes on [0, 1] to Bernstein coefficients, row by row. */
export function bernsteinMatrix(d: number): number[][] {
  const nodes = Array.from({ length: d + 1 }, (_, i) => nodeAt(d, i));
  const a = nodes.map((t) => Array.from({ length: d + 1 }, (_, k) => choose(d, k) * t ** k * (1 - t) ** (d - k)));
  // Gauss–Jordan inverse
  const m = a.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]);
  const n = d + 1;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    const v = m[c][c];
    for (let j = 0; j < 2 * n; j++) m[c][j] /= v;
    for (let r = 0; r < n; r++) if (r !== c) {
      const f = m[r][c];
      if (f) for (let j = 0; j < 2 * n; j++) m[r][j] -= f * m[c][j];
    }
  }
  return m.map((r) => r.slice(n));
}
export const nodeAt = (d: number, i: number) => (d === 0 ? 0.5 : 0.5 - 0.5 * Math.cos(((2 * i + 1) * Math.PI) / (2 * d + 2)));

/** Bernstein coefficients of the same polynomial on [a, b] inside [0, 1]. */
export function restrict(b: ArrayLike<number>, from: number, to: number): Float64Array {
  const c = Float64Array.from(b);
  const d = c.length - 1;
  // De Casteljau twice: first keep the piece up to `to`, then drop what comes before `from`
  for (let k = 1; k <= d; k++) for (let i = d; i >= k; i--) c[i] = c[i - 1] * (1 - to) + c[i] * to;
  const s = to > 0 ? from / to : 0;
  for (let k = 1; k <= d; k++) for (let i = 0; i <= d - k; i++) c[i] = c[i] * (1 - s) + c[i + 1] * s;
  return c;
}
/** Sign changes, or −1 when every value is within the noise: there the ray runs along the surface. */
function variations(c: ArrayLike<number>, noise: number): number {
  let [n, last] = [0, 0];
  for (let i = 0; i < c.length; i++) {
    const s = c[i] > noise ? 1 : c[i] < -noise ? -1 : 0;
    if (s && last && s !== last) n++;
    if (s) last = s;
  }
  return last ? n : -1;
}
const evalB = (b: ArrayLike<number>, t: number) => {
  // Horner's scheme for the Bernstein basis
  const d = b.length - 1;
  let [c, p, v] = [1, 1, b[0] * (1 - t)];
  for (let i = 1; i < d; i++) {
    p *= t;
    c = (c * (d - i + 1)) / i;
    v = (v + p * c * b[i]) * (1 - t);
  }
  return d ? v + p * t * b[d] : b[0];
};

/** The first root in [0, 1], or −1. A piece still undecided at the shortest length counts as a hit: the surface touches the ray there. */
export function firstRoot(b: ArrayLike<number>, share = NOISE): number {
  let size = 0;
  for (let i = 0; i < b.length; i++) size = Math.max(size, Math.abs(b[i]));
  if (!(size > 0)) return -1;
  const noise = share * size;
  let [a, h] = [0, 1];
  for (let i = 0; i < STEPS && a < 1; i++) {
    const to = Math.min(1, a + h);
    const c = restrict(b, a, to);
    const v = variations(c, noise);
    if (v === 0) {
      a = to;
      h *= 2;
    } else if (v === 1) {
      let [lo, hi] = [a, to];
      const s = evalB(b, lo) < 0;
      const flip = evalB(b, hi) < 0 === s;
      if (flip) return hi; // the change of sign is at the very end, within rounding
      for (let k = 0; k < 30; k++) {
        const m = (lo + hi) / 2;
        if (evalB(b, m) < 0 === s) lo = m;
        else hi = m;
      }
      return (lo + hi) / 2;
    } else if (v < 0 || h <= SHORTEST) return (a + to) / 2;
    else h /= 2;
  }
  return a < 1 ? a : -1;
}

/** How a polynomial is handed to the shader: a fixed list of monomials, with coefficients that can change every frame. */
export interface SurfaceShape {
  degree: number;
  exponents: [number, number, number][];
}
export interface SurfaceData extends SurfaceShape {
  coefficients: number[];
}

export function surfaceShape(...ps: Poly[]): SurfaceShape {
  const seen = new Map<string, [number, number, number]>();
  for (const p of ps) for (const { e } of terms(p)) seen.set(e.join(), [e[0], e[1], e[2]]);
  return { degree: Math.max(1, ...ps.map(degree)), exponents: [...seen.values()].sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]) };
}
/** Coefficients in the order of the shape, scaled so that the largest is 1. */
export function coefficientsFor(shape: SurfaceShape, p: Poly): number[] {
  const c = shape.exponents.map((e) => {
    const t = p.t.get(e.join());
    return t ? qnum(t.c) : 0;
  });
  const big = Math.max(...c.map(Math.abs), 1e-300);
  return c.map((v) => v / big);
}
/** Repeated factors are taken once: they have the same points, and would leave the surface without a side or a slope. */
export const surfaceData = (p: Poly): SurfaceData => {
  const once = withoutRepeats(p);
  const shape = surfaceShape(once);
  return { ...shape, coefficients: coefficientsFor(shape, once) };
};

const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : `${v}`);

/** Shader code for f and its gradient, Horner style: x outside, then y, then z. */
export function glslSurface(shape: SurfaceShape): string {
  const group = (list: { e: [number, number, number]; i: number; k: number }[], axis: number): string => {
    if (axis === 3) return list.map(({ i, k }) => (k === 1 ? `u[${i}]` : `${num(k)}*u[${i}]`)).join('+') || '0.0';
    const top = Math.max(...list.map((t) => t.e[axis]));
    let s = '';
    for (let p = top; p >= 0; p--) {
      const here = list.filter((t) => t.e[axis] === p);
      const inner = here.length ? group(here, axis + 1) : '';
      if (!s) s = inner;
      else s = `(${s})*p.${'xyz'[axis]}${inner ? `+${inner}` : ''}`;
    }
    return s;
  };
  const all = shape.exponents.map((e, i) => ({ e, i, k: 1 }));
  const partial = (axis: number) => all.filter((t) => t.e[axis] > 0).map((t) => ({ ...t, k: t.e[axis], e: t.e.map((v, j) => v - +(j === axis)) as [number, number, number] }));
  const of = (list: typeof all) => (list.length ? group(list, 0) : '0.0');
  return `float F(vec3 p){return ${of(all)};}\nvec3 G(vec3 p){return vec3(${[0, 1, 2].map((a) => of(partial(a))).join(',')});}`;
}

export type Vec3 = [number, number, number];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const along = (o: Vec3, d: Vec3, t: number): Vec3 => [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]];
export const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export interface Tracer {
  /** Distance along the ray to the surface inside the ball, or −1. */
  hit: (o: Vec3, d: Vec3, radius: number, cut?: number, cutNormal?: Vec3) => number;
  value: (p: Vec3) => number;
  gradient: (p: Vec3) => Vec3;
}

/** The same ray caster on the processor: the fallback where there is no WebGL, and what the tests check. */
export function tracer(p: Poly): Tracer {
  const d = Math.max(1, degree(p));
  const M = bernsteinMatrix(d);
  const fast = (q: Poly) => {
    const ts = terms(q).map((t) => ({ e: t.e, c: qnum(t.c) }));
    const pw = [new Float64Array(d + 1).fill(1), new Float64Array(d + 1).fill(1), new Float64Array(d + 1).fill(1)];
    return (v: Vec3) => {
      for (let a = 0; a < 3; a++) for (let k = 1; k <= d; k++) pw[a][k] = pw[a][k - 1] * v[a];
      let s = 0;
      for (const { e, c } of ts) s += c * pw[0][e[0]] * pw[1][e[1]] * pw[2][e[2]];
      return s;
    };
  };
  const value = fast(p);
  const g = [0, 1, 2].map((i) => fast(diff(p, i)));
  const samples = new Float64Array(d + 1);
  const b = new Float64Array(d + 1);
  return {
    value,
    gradient: (v) => [g[0](v), g[1](v), g[2](v)],
    hit(o, dir, radius, cut, cutNormal) {
      const range = clip(o, dir, radius, cut, cutNormal);
      if (!range) return -1;
      const [near, far] = range;
      for (let i = 0; i <= d; i++) samples[i] = value(along(o, dir, near + (far - near) * nodeAt(d, i)));
      for (let i = 0; i <= d; i++) {
        b[i] = 0;
        for (let j = 0; j <= d; j++) b[i] += M[i][j] * samples[j];
      }
      const t = firstRoot(b);
      return t < 0 ? -1 : near + (far - near) * t;
    },
  };
}
/** The usual cutting direction, a unit vector. */
export const CUT_NORMAL: Vec3 = [0.6, 0.64, 0.48];
/** The piece of a ray inside the ball and on the near side of the cutting plane, if there is one. */
function clip(o: Vec3, d: Vec3, radius: number, cut?: number, cutNormal = CUT_NORMAL): [number, number] | null {
  const b = dot(o, d);
  const disc = b * b - dot(o, o) + radius * radius;
  if (disc <= 0) return null;
  let [near, far] = [Math.max(0, -b - Math.sqrt(disc)), -b + Math.sqrt(disc)];
  if (cut !== undefined) {
    const [dn, on] = [dot(d, cutNormal), dot(o, cutNormal)];
    if (Math.abs(dn) < 1e-9) {
      if (on > cut) return null;
    } else {
      const t = (cut - on) / dn;
      if (dn > 0) far = Math.min(far, t);
      else near = Math.max(near, t);
    }
  }
  return far > near ? [near, far] : null;
}
