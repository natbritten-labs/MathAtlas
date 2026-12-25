/**
 * Cubic surfaces and their 27 lines, computed in two independent ways.
 *
 * From six points: the plane cubics through six points of the plane form a four-dimensional family.
 * Four of them, taken as coordinates, carry the plane onto a cubic surface in space. Each of the six points
 * opens up into a line (a), each conic through five of them closes up into a line (b), and each line
 * through two of them stays a line (c): 6 + 6 + 15 = 27.
 *
 * From any equation: the 27 lines of a surface where they are known are followed, through complex values,
 * while its equation is changed into the given one.
 */
import { abs, add, cx, div, mul, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { nullspace, symmetricEigen } from './linear';

export type CPoint = [Complex, Complex];
export type C4 = [Complex, Complex, Complex, Complex];
/** A line in projective space, as two of its points. */
export type Line4 = [C4, C4];

/** Exponents of the ten cubic monomials in x, y, 1 and their weights, which make the inner product invariant under turning. */
const MONO3: [number, number, number][] = [];
for (let i = 3; i >= 0; i--) for (let j = 3 - i; j >= 0; j--) MONO3.push([i, j, 3 - i - j]);
const FACT = [1, 1, 2, 6];
const WEIGHT3 = MONO3.map(([a, b, c]) => Math.sqrt(6 / (FACT[a] * FACT[b] * FACT[c])));

/** The twenty monomials X^a Y^b Z^c W^d of degree three. */
export const MONO4: [number, number, number, number][] = [];
for (let a = 3; a >= 0; a--) for (let b = 3 - a; b >= 0; b--) for (let c = 3 - a - b; c >= 0; c--) MONO4.push([a, b, c, 3 - a - b - c]);

const cpow = (z: Complex, k: number) => (k === 0 ? cx(1) : k === 1 ? z : k === 2 ? mul(z, z) : mul(mul(z, z), z));

/** One of the six points of the plane, with third coordinate 1, as a row of weighted monomials. */
const row3 = (x: Complex, y: Complex, z: Complex = cx(1)): Complex[] => MONO3.map(([a, b, c], i) => scale(mul(mul(cpow(x, a), cpow(y, b)), cpow(z, c)), WEIGHT3[i]));

/** Weighted coefficients of the five forms whose sum is zero, for a regular pentagon of radius 2 and its centre. They are products of three lines. */
function clebschForms(): number[][] {
  // The six axes through opposite corners of an icosahedron, one of them upright; three perpendicular
  // axes through opposite edge midpoints give one form, and a fifth of a turn gives the next.
  const s = 1 / Math.sqrt(5);
  const corner = (k: number) => [2 * s * Math.cos((2 * Math.PI * k) / 5), 2 * s * Math.sin((2 * Math.PI * k) / 5), s];
  const top = [0, 0, 1];
  const unit = (v: number[]) => v.map((x) => x / Math.hypot(...v));
  const axis1 = unit(top.map((v, i) => v + corner(0)[i]));
  const axis2 = unit([0, 1, 0]);
  const axis3 = [axis1[1] * axis2[2] - axis1[2] * axis2[1], axis1[2] * axis2[0] - axis1[0] * axis2[2], axis1[0] * axis2[1] - axis1[1] * axis2[0]];
  return Array.from({ length: 5 }, (_, k) => {
    const [c, d] = [Math.cos((2 * Math.PI * k) / 5), Math.sin((2 * Math.PI * k) / 5)];
    const turned = [axis1, axis2, axis3].map(([x, y, z]) => [c * x - d * y, d * x + c * y, z]);
    const coeff = new Map<string, number>();
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let e = 0; e < 3; e++) {
      const key = [0, 1, 2].map((i) => +(a === i) + +(b === i) + +(e === i)).join();
      coeff.set(key, (coeff.get(key) ?? 0) + turned[0][a] * turned[1][b] * turned[2][e]);
    }
    return MONO3.map((m, i) => (coeff.get(m.join()) ?? 0) / WEIGHT3[i]);
  });
}
/** Reference coordinates: a tetrahedral view of Clebsch's surface, with the last coordinate the plane that is sent to infinity. */
const REFERENCE = (() => {
  const f = clebschForms();
  const combo = (w: number[]) => {
    const v = MONO3.map((_, i) => w.reduce((s, c, k) => s + c * f[k][i], 0));
    const l = Math.hypot(...v);
    return v.map((x) => x / l);
  };
  return [combo([1, 1, -1, -1, 0]), combo([1, -1, 1, -1, 0]), combo([1, -1, -1, 1, 0]), combo([-1, -1, -1, -1, 4])];
})();

export type LineId = `a${number}` | `b${number}` | `c${number}${number}`;
export const LINE_IDS: LineId[] = [
  ...[1, 2, 3, 4, 5, 6].map((i): LineId => `a${i}`),
  ...[1, 2, 3, 4, 5, 6].map((i): LineId => `b${i}`),
  ...[1, 2, 3, 4, 5].flatMap((i) => [2, 3, 4, 5, 6].filter((j) => j > i).map((j): LineId => `c${i}${j}`)),
];

/** Whether two of the 27 lines meet, from their names alone. */
export function linesMeet(p: LineId, q: LineId): boolean {
  if (p === q) return false;
  const [s, t] = [p, q].sort();
  const [ds, dt] = [s.slice(1), t.slice(1)];
  if (s[0] === t[0]) return s[0] === 'c' && ![...ds].some((d) => dt.includes(d));
  if (t[0] === 'c') return dt.includes(ds);
  return ds !== dt;
}
/** The 45 planes that hold three of the lines. */
export const TRITANGENTS: [LineId, LineId, LineId][] = LINE_IDS.flatMap((p, i) =>
  LINE_IDS.slice(i + 1).flatMap((q, j) => (linesMeet(p, q) ? LINE_IDS.slice(i + j + 2).filter((r) => linesMeet(p, r) && linesMeet(q, r)).map((r): [LineId, LineId, LineId] => [p, q, r]) : [])),
);
/** The 36 double-sixes: two sixes of lines that miss each other within a six, each line meeting five of the other six. */
export const DOUBLE_SIXES: [LineId[], LineId[]][] = (() => {
  const sixes: LineId[][] = [];
  const grow = (set: LineId[], from: number) => {
    if (set.length === 6) {
      sixes.push(set);
      return;
    }
    for (let i = from; i < 27; i++) if (set.every((l) => !linesMeet(l, LINE_IDS[i]))) grow([...set, LINE_IDS[i]], i + 1);
  };
  grow([], 0);
  const out: [LineId[], LineId[]][] = [];
  for (const s of sixes) {
    const partner = s.map((l) => LINE_IDS.find((m) => !s.includes(m) && !linesMeet(l, m) && s.every((k) => k === l || linesMeet(k, m)))!);
    if (LINE_IDS.indexOf(s[0]) < LINE_IDS.indexOf([...partner].sort((a, b) => LINE_IDS.indexOf(a) - LINE_IDS.indexOf(b))[0])) out.push([s, partner]);
  }
  return out;
})();

export interface SixPoints {
  /** Points of the plane. With `pairs` = k, the last 2k are k pairs of complex conjugates. */
  points: CPoint[];
  pairs: number;
}
/** Six complex points from six draggable ones: the last 2k are read as k pairs, middle ± i·(half the difference). */
export function withPairs(handles: readonly (readonly [number, number])[], pairs: number): SixPoints {
  const real = handles.slice(0, 6 - 2 * pairs).map(([x, y]): CPoint => [cx(x), cx(y)]);
  for (let k = 0; k < pairs; k++) {
    const [p, r] = [handles[6 - 2 * pairs + 2 * k], handles[7 - 2 * pairs + 2 * k]];
    const m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2];
    const h = [(p[0] - r[0]) / 2, (p[1] - r[1]) / 2];
    real.push([cx(m[0], h[0]), cx(m[1], h[1])], [cx(m[0], -h[0]), cx(m[1], -h[1])]);
  }
  return { points: real, pairs };
}
const partnerOf = (i: number, pairs: number) => (i < 6 - 2 * pairs ? i : i ^ 1);

export interface CubicSurface {
  /** Coefficients of the twenty monomials MONO4, largest 1. */
  coefficients: number[];
  /** The four cubics, weighted, that send the plane to space. */
  map: number[][];
  lines: Record<LineId, Line4>;
  real: LineId[];
  /** How far from bad position the points are: 0 means a line through three, a conic through six, or two together. */
  trouble: { kind: 'together' | 'line' | 'conic'; who: number[] }[];
}

const det3 = (a: Complex[], b: Complex[], c: Complex[]) =>
  add(sub(mul(a[0], sub(mul(b[1], c[2]), mul(b[2], c[1]))), mul(a[1], sub(mul(b[0], c[2]), mul(b[2], c[0])))), mul(a[2], sub(mul(b[0], c[1]), mul(b[1], c[0]))));
const cdet = (m: Complex[][]): Complex => {
  const a = m.map((r) => [...r]);
  let d = cx(1);
  for (let c = 0; c < a.length; c++) {
    let p = c;
    for (let r = c + 1; r < a.length; r++) if (abs(a[r][c]) > abs(a[p][c])) p = r;
    if (abs(a[p][c]) === 0) return cx(0);
    if (p !== c) {
      [a[c], a[p]] = [a[p], a[c]];
      d = scale(d, -1);
    }
    d = mul(d, a[c][c]);
    for (let r = c + 1; r < a.length; r++) {
      const f = div(a[r][c], a[c][c]);
      for (let j = c; j < a.length; j++) a[r][j] = sub(a[r][j], mul(f, a[c][j]));
    }
  }
  return d;
};
const homog = ([x, y]: CPoint) => {
  const l = Math.hypot(abs(x), abs(y), 1);
  return [scale(x, 1 / l), scale(y, 1 / l), cx(1 / l)];
};
const conicRow = (p: Complex[]) => [mul(p[0], p[0]), mul(p[0], p[1]), mul(p[1], p[1]), mul(p[0], p[2]), mul(p[1], p[2]), mul(p[2], p[2])];

/** Weighted cubic monomials at a homogeneous point, combined into the four coordinates. */
const send = (map: number[][], p: Complex[]): C4 => {
  const r = row3(p[0], p[1], p[2]);
  return map.map((m) => m.reduce((s, c, i) => add(s, scale(r[i], c)), cx(0))) as C4;
};
const normal = (v: C4): C4 => {
  // Divide by the largest entry, so that real points come out real.
  const top = v.reduce((m, z) => (abs(z) > abs(m) ? z : m));
  return (abs(top) > 0 ? v.map((z) => div(z, top)) : v) as C4;
};

/** `equation` = false leaves the coefficients out, which takes most of the time. */
export function surfaceFromPoints({ points, pairs }: SixPoints, equation = true): CubicSurface {
  const H = points.map(homog);
  const trouble: CubicSurface['trouble'] = [];
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
    if (Math.hypot(...[0, 1].map((k) => abs(sub(points[i][k], points[j][k])))) < 0.02) trouble.push({ kind: 'together', who: [i, j] });
    else for (let k = j + 1; k < 6; k++) if (abs(det3(H[i], H[j], H[k])) < 1.5e-3) trouble.push({ kind: 'line', who: [i, j, k] });
  }
  if (!trouble.length && abs(cdet(H.map(conicRow))) < 1e-6) trouble.push({ kind: 'conic', who: [0, 1, 2, 3, 4, 5] });

  const rows: number[][] = [];
  points.forEach(([x, y], i) => {
    if (partnerOf(i, pairs) < i) return;
    const r = row3(x, y);
    rows.push(r.map((z) => z.re));
    if (partnerOf(i, pairs) !== i) rows.push(r.map((z) => z.im));
  });
  const { basis } = nullspace(rows, 10);
  // The reference coordinates, laid onto this family as closely as possible and made orthonormal again.
  const laid = REFERENCE.map((r) => {
    const c = basis.map((b) => b.reduce((s, v, i) => s + v * r[i], 0));
    return MONO3.map((_, i) => basis.reduce((s, b, k) => s + c[k] * b[i], 0));
  });
  const gram = laid.map((u) => laid.map((v) => u.reduce((s, x, i) => s + x * v[i], 0)));
  const { values, vectors } = symmetricEigen(gram);
  const root = gram.map((_, i) => gram.map((__, j) => vectors.reduce((s, v, k) => s + (v[i] * v[j]) / Math.sqrt(Math.max(values[k], 1e-9)), 0)));
  const map = root.map((r) => MONO3.map((_, i) => r.reduce((s, c, k) => s + c * laid[k][i], 0)));

  const lines = {} as Record<LineId, Line4>;
  const name = (i: number) => i + 1;
  for (let i = 0; i < 6; i++) {
    // the opened-up point: derivatives of the four cubics in two directions
    const [x, y] = points[i];
    const d = (axis: 0 | 1): C4 => map.map((m) => MONO3.reduce((s, e, k) => {
      const p = e[axis];
      if (!p) return s;
      const v = axis === 0 ? mul(cpow(x, p - 1), cpow(y, e[1])) : mul(cpow(x, e[0]), cpow(y, p - 1));
      return add(s, scale(v, p * WEIGHT3[k] * m[k]));
    }, cx(0))) as C4;
    lines[`a${name(i)}`] = [normal(d(0)), normal(d(1))];
    // the conic through the other five, swept out by lines through one of them
    const five = points.filter((_, k) => k !== i);
    lines[`b${name(i)}`] = conicImage(map, five);
    for (let j = i + 1; j < 6; j++) {
      const [p, r] = [H[i], H[j]];
      const mix = (s: Complex, t: Complex) => p.map((v, k) => add(mul(v, s), mul(r[k], t)));
      lines[`c${name(i)}${name(j)}`] = [normal(send(map, mix(cx(1), cx(1)))), normal(send(map, mix(cx(1), cx(-1))))];
    }
  }
  const s = (i: number) => partnerOf(i - 1, pairs) + 1;
  const real = LINE_IDS.filter((id) => {
    const n = [...id.slice(1)].map(Number);
    const image = n.map(s).sort();
    return image.join('') === n.join('');
  });
  for (const id of real) lines[id] = realise(lines[id]);
  return { coefficients: equation ? cubicThrough(map) : [], map, lines, real, trouble };
}

function conicImage(map: number[][], five: CPoint[]): Line4 {
  // The conic through five points, then a second point on it for two slopes through the first.
  const H = five.map(homog);
  const rows = H.map(conicRow);
  // the kernel of a 5 × 6 complex matrix, by minors
  const k = Array.from({ length: 6 }, (_, c) => scale(cdet(rows.map((r) => r.filter((_, i) => i !== c))), c % 2 ? -1 : 1));
  const Q = (p: Complex[]) => conicRow(p).reduce((sum, v, i) => add(sum, mul(v, k[i])), cx(0));
  const base = H[0];
  const images: C4[] = [];
  for (const dir of [[1, 0.3, 0], [0.2, 1, 0.1], [-0.7, 0.4, 1], [0.5, -1, 0.3]]) {
    const D = dir.map((v) => cx(v));
    const [q1, q2] = [Q(base.map((v, i) => add(v, D[i]))), Q(base.map((v, i) => sub(v, D[i])))];
    const [linear, square] = [scale(sub(q1, q2), 0.5), scale(add(q1, q2), 0.5)];
    // Q(base + tD) = t·linear + t²·square, so the other point is at t = −linear/square
    const p = base.map((v, i) => sub(mul(v, square), mul(D[i], linear)));
    const l = Math.hypot(...p.map(abs));
    if (l > 1e-12) images.push(normal(send(map, p.map((v) => scale(v, 1 / l)))));
  }
  // the two images furthest apart
  const spare = [[1, 0.2, 0, 0.1], [0.1, 0, 1, 0.3]].map((v) => v.map((x) => cx(x)) as C4);
  let best: [number, Line4] = [-1, images.length > 1 ? [images[0], images[1]] : [spare[0], spare[1]]];
  for (let i = 0; i < images.length; i++) for (let j = i + 1; j < images.length; j++) {
    const d = spread(images[i], images[j]);
    if (d > best[0]) best = [d, [images[i], images[j]]];
  }
  return best[1];
}
const spread = (u: C4, v: C4) => {
  let s = 0;
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) s += abs(sub(mul(u[i], v[j]), mul(u[j], v[i]))) ** 2;
  return Math.sqrt(s) / (Math.hypot(...u.map(abs)) * Math.hypot(...v.map(abs)));
};
/** Two real points spanning a line that equals its own complex conjugate. */
function realise([u, v]: Line4): Line4 {
  const parts = [u, v].flatMap((p) => [p.map((z) => z.re), p.map((z) => z.im)]).filter((p) => Math.hypot(...p) > 1e-9);
  if (parts.length < 2) parts.push([1, 0.2, 0, 0.1], [0.1, 0, 1, 0.3]);
  let best: [number, number[], number[]] = [-1, parts[0], parts[0]];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const [a, b] = [parts[i], parts[j]];
    const d = spread(a.map((x) => cx(x)) as C4, b.map((x) => cx(x)) as C4) * Math.min(1, Math.hypot(...a), Math.hypot(...b));
    if (d > best[0]) best = [d, a, b];
  }
  return [best[1].map((x) => cx(x)) as C4, best[2].map((x) => cx(x)) as C4];
}

const SAMPLES = Array.from({ length: 44 }, (_, i) => {
  // a spiral of evenly spread directions
  const z = 1 - (i + 0.5) / 44;
  const [r, t] = [Math.sqrt(1 - z * z), i * 2.399963];
  return [r * Math.cos(t), r * Math.sin(t), z].map((v) => cx(v));
});
const WEIGHT4 = MONO4.map((e) => Math.sqrt(6 / e.reduce((p, k) => p * FACT[k], 1)));
/** The one cubic that vanishes on the image of the plane. */
function cubicThrough(map: number[][]): number[] {
  const m = MONO4.map(() => new Array<number>(20).fill(0));
  for (const s of SAMPLES) {
    const p = send(map, s).map((z) => z.re);
    const l = Math.hypot(...p) || 1;
    const r = MONO4.map((e, i) => WEIGHT4[i] * e.reduce((v, k, a) => v * (p[a] / l) ** k, 1));
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) m[i][j] += r[i] * r[j];
  }
  const c = symmetricEigen(m).vectors[0].map((v, i) => v * WEIGHT4[i]);
  const top = c.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
  return c.map((v) => v / top);
}

export function cubicValue(c: readonly number[], p: readonly Complex[]): Complex {
  let s = cx(0);
  const pw = p.map((z) => [cx(1), z, mul(z, z), mul(mul(z, z), z)]);
  MONO4.forEach((e, i) => {
    if (c[i]) s = add(s, scale(mul(mul(pw[0][e[0]], pw[1][e[1]]), mul(pw[2][e[2]], pw[3][e[3]])), c[i]));
  });
  return s;
}
export const midpoint = ([u, v]: Line4, s: number, t: number): C4 => u.map((z, i) => add(scale(z, s), scale(v[i], t))) as C4;

/** The volume spanned by two lines, 0 when they meet, scaled so that far apart is about 1. */
export function skewness(a: Line4, b: Line4): number {
  const unit = (v: C4) => {
    const l = Math.hypot(...v.map(abs));
    return v.map((z) => scale(z, 1 / l));
  };
  return abs(cdet([a[0], a[1], b[0], b[1]].map(unit))) / (spread(...a) * spread(...b) || 1);
}
/** How far three lines in one plane are from passing through one point. 0 means an Eckardt point. */
export function concurrency(a: Line4, b: Line4, c: Line4): { gap: number; point: C4 } {
  const unit = (v: C4) => {
    const l = Math.hypot(...v.map(abs));
    return v.map((z) => scale(z, 1 / l)) as C4;
  };
  const [A, B, C] = [a, b, c].map(([u, v]): Line4 => [unit(u), unit(v)]);
  // a0·s + a1·t on b: solved in the two coordinates where it is best conditioned
  const point = meetingPoint(A, B);
  // distance of the point from the line c, as the size of the 3 × 3 minors
  let s = 0;
  for (let skip = 0; skip < 4; skip++) {
    const k = [0, 1, 2, 3].filter((i) => i !== skip);
    s += abs(det3(k.map((i) => C[0][i]), k.map((i) => C[1][i]), k.map((i) => point[i]))) ** 2;
  }
  return { gap: Math.sqrt(s) / spread(...C), point };
}
function meetingPoint(A: Line4, B: Line4): C4 {
  let best: [number, C4] = [-1, A[0]];
  for (let skip = 0; skip < 4; skip++) {
    const k = [0, 1, 2, 3].filter((i) => i !== skip);
    const m = (v: C4) => k.map((i) => v[i]);
    // s·A0 + t·A1 lies in the plane of B0, B1 within these three coordinates
    const [s, t] = [det3(m(A[1]), m(B[0]), m(B[1])), scale(det3(m(A[0]), m(B[0]), m(B[1])), -1)];
    const size = Math.hypot(abs(s), abs(t));
    if (size > best[0]) best = [size, A[0].map((z, i) => scale(add(mul(z, s), mul(A[1][i], t)), 1 / (size || 1))) as C4];
  }
  const l = Math.hypot(...best[1].map(abs)) || 1;
  return best[1].map((z) => scale(z, 1 / l)) as C4;
}
export function eckardtPoints(s: CubicSurface, tolerance = 2e-3): { lines: [LineId, LineId, LineId]; point: C4; real: boolean; gap: number }[] {
  return TRITANGENTS.flatMap((lines) => {
    const { gap, point } = concurrency(s.lines[lines[0]], s.lines[lines[1]], s.lines[lines[2]]);
    return gap < tolerance ? [{ lines, point, gap, real: isRealPoint(point) }] : [];
  });
}
const isRealPoint = (p: C4) => {
  const n = normal(p);
  return n.every((z) => Math.abs(z.im) < 1e-5);
};

/** A real projective line in the affine picture: a point and a unit direction. Null when it lies at infinity. */
export function affineLine([u, v]: Line4, size = 1): { at: [number, number, number]; dir: [number, number, number] } | null {
  const [p, q] = [u.map((z) => z.re), v.map((z) => z.re)];
  // the point at infinity, and the finite point nearest the origin
  const d = [0, 1, 2].map((i) => p[i] * q[3] - q[i] * p[3]);
  const l = Math.hypot(...d);
  const w = Math.abs(p[3]) > Math.abs(q[3]) ? p : q;
  if (Math.abs(w[3]) < 1e-9 || l < 1e-12) return null;
  const dir = d.map((x) => x / l);
  const at = [0, 1, 2].map((i) => (size * w[i]) / w[3]);
  const k = at.reduce((s, x, i) => s + x * dir[i], 0);
  return { at: at.map((x, i) => x - k * dir[i]) as [number, number, number], dir: dir as [number, number, number] };
}
/** Coefficients after W = 1 and X = x/size, matching the exponents MONO4 without the last entry. */
export const affineCoefficients = (c: readonly number[], size = 1) => {
  const out = c.map((v, i) => v / size ** (3 - MONO4[i][3]));
  const top = Math.max(...out.map(Math.abs)) || 1;
  return out.map((v) => v / top);
};

export const PENTAGON: [number, number][] = [[0, 0], ...[0, 1, 2, 3, 4].map((k): [number, number] => [2 * Math.sin((2 * Math.PI * k) / 5), 2 * Math.cos((2 * Math.PI * k) / 5)])];

// ---------------------------------------------------------------- any cubic

/** Fixed turns of space. In at least one of them no line of interest is parallel to the directions the unknowns are measured in. */
const TURNS: number[][][] = [
  [[0.61, 0.33, -0.52, 0.41], [-0.27, 0.83, 0.36, 0.22], [0.48, -0.19, 0.71, 0.35], [-0.39, -0.31, 0.12, 0.79]],
  [[0.17, -0.71, 0.44, 0.53], [0.88, 0.21, -0.13, 0.37], [-0.24, 0.52, 0.79, 0.11], [0.35, 0.47, -0.29, 0.58]],
  [[-0.43, 0.57, 0.23, 0.67], [0.31, 0.72, -0.61, -0.14], [0.83, -0.05, 0.37, 0.29], [0.19, 0.41, 0.66, -0.52]],
].map((m) => {
  const out: number[][] = [];
  for (const r of m) {
    const v = [...r];
    for (const u of out) {
      const d = v.reduce((s, x, i) => s + x * u[i], 0);
      for (let i = 0; i < 4; i++) v[i] -= d * u[i];
    }
    const l = Math.hypot(...v);
    out.push(v.map((x) => x / l));
  }
  return out;
});
const NODES: [number, number][] = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]];

const [pr, pi] = [new Float64Array(16), new Float64Array(16)];
/** Value and gradient of a cubic form with complex coefficients at a point, in plain numbers for speed. */
function formAt(cr: Float64Array, ci: Float64Array, p: Float64Array, out: Float64Array) {
  // p: 4 complex entries; out: value then four partial derivatives, complex
  out.fill(0);
  for (let a = 0; a < 4; a++) {
    const [x, y] = [p[2 * a], p[2 * a + 1]];
    const [x2, y2] = [x * x - y * y, 2 * x * y];
    pr.set([1, x, x2, x2 * x - y2 * y], 4 * a);
    pi.set([0, y, y2, x2 * y + y2 * x], 4 * a);
  }
  for (let i = 0; i < 20; i++) {
    const e = MONO4[i];
    if (cr[i] === 0 && ci[i] === 0) continue;
    for (let which = -1; which < 4; which++) {
      let [r, m] = [cr[i], ci[i]];
      if (which >= 0) {
        if (!e[which]) continue;
        r *= e[which];
        m *= e[which];
      }
      for (let a = 0; a < 4; a++) {
        const k = e[a] - +(a === which);
        if (!k) continue;
        const u = pr[4 * a + k];
        const v = pi[4 * a + k];
        const t = r * u - m * v;
        m = r * v + m * u;
        r = t;
      }
      out[2 * which + 2] += r;
      out[2 * which + 3] += m;
    }
  }
}

/** Newton's step for the line (a, b, c, d): points s·(a, c, 1, 0) + t·(b, d, 0, 1), turned. Returns the size of the step, or Infinity. */
function newton(turn: number[][], cr: Float64Array, ci: Float64Array, z: Float64Array, steps: number): { size: number; pivot: number } {
  const p = new Float64Array(8);
  const g = new Float64Array(10);
  let last = Infinity;
  let pivot = 0;
  for (let it = 0; it < steps; it++) {
    const A = Array.from({ length: 4 }, () => new Float64Array(10));
    for (let r = 0; r < 4; r++) {
      const [s, t] = NODES[r];
      const v = [s * z[0] + t * z[2], s * z[1] + t * z[3], s * z[4] + t * z[6], s * z[5] + t * z[7], s, 0, t, 0];
      for (let a = 0; a < 4; a++) {
        let [x, y] = [0, 0];
        for (let k = 0; k < 4; k++) {
          x += turn[k][a] * v[2 * k];
          y += turn[k][a] * v[2 * k + 1];
        }
        p[2 * a] = x;
        p[2 * a + 1] = y;
      }
      formAt(cr, ci, p, g);
      for (let k = 0; k < 2; k++) {
        let [x, y] = [0, 0];
        for (let a = 0; a < 4; a++) {
          x += turn[k][a] * g[2 * a + 2];
          y += turn[k][a] * g[2 * a + 3];
        }
        A[r][4 * k] = s * x;
        A[r][4 * k + 1] = s * y;
        A[r][4 * k + 2] = t * x;
        A[r][4 * k + 3] = t * y;
      }
      A[r][8] = -g[0];
      A[r][9] = -g[1];
    }
    pivot = Infinity;
    for (let c = 0; c < 4; c++) {
      let q = c;
      const size = (r: number) => Math.hypot(A[r][2 * c], A[r][2 * c + 1]);
      for (let r = c + 1; r < 4; r++) if (size(r) > size(q)) q = r;
      [A[c], A[q]] = [A[q], A[c]];
      const l = size(c);
      pivot = Math.min(pivot, l);
      if (!(l > 1e-13)) return { size: Infinity, pivot: 0 };
      const [x, y] = [A[c][2 * c] / (l * l), -A[c][2 * c + 1] / (l * l)];
      for (let r = 0; r < 4; r++) if (r !== c) {
        const [u, v] = [A[r][2 * c], A[r][2 * c + 1]];
        const [fr, fi] = [u * x - v * y, u * y + v * x];
        for (let j = c; j < 5; j++) {
          const [m, n] = [A[c][2 * j], A[c][2 * j + 1]];
          A[r][2 * j] -= fr * m - fi * n;
          A[r][2 * j + 1] -= fr * n + fi * m;
        }
      }
    }
    last = 0;
    for (let c = 0; c < 4; c++) {
      const l = A[c][2 * c] ** 2 + A[c][2 * c + 1] ** 2;
      const [u, v] = [A[c][8], A[c][9]];
      const dx = (u * A[c][2 * c] + v * A[c][2 * c + 1]) / l;
      const dy = (v * A[c][2 * c] - u * A[c][2 * c + 1]) / l;
      // unknown order: a, b, c, d as z[0..1], z[2..3], z[4..5], z[6..7]
      z[2 * c] += dx;
      z[2 * c + 1] += dy;
      last = Math.max(last, Math.hypot(dx, dy));
    }
    if (last < 1e-14) break;
  }
  return { size: last, pivot };
}

const toChart = (turn: number[][], l: Line4): Float64Array => {
  // coordinates in the turned frame, then solve for the points with last two entries (1, 0) and (0, 1)
  const t = l.map((p) => turn.map((r) => r.reduce((s, c, i) => add(s, scale(p[i], c)), cx(0))));
  const d = sub(mul(t[0][2], t[1][3]), mul(t[0][3], t[1][2]));
  const entry = (k: number, which: 0 | 1) => {
    const [s, u] = which === 0 ? [t[1][3], scale(t[0][3], -1)] : [scale(t[1][2], -1), t[0][2]];
    return div(add(mul(t[0][k], s), mul(t[1][k], u)), d);
  };
  return Float64Array.from([entry(0, 0), entry(0, 1), entry(1, 0), entry(1, 1)].flatMap((z) => [z.re, z.im]));
};
const fromChart = (turn: number[][], z: Float64Array): Line4 => {
  const back = (v: Complex[]): C4 => normal([0, 1, 2, 3].map((a) => turn.reduce((s, r, k) => add(s, scale(v[k], r[a])), cx(0))) as C4);
  return [back([cx(z[0], z[1]), cx(z[4], z[5]), cx(1), cx(0)]), back([cx(z[2], z[3]), cx(z[6], z[7]), cx(0), cx(1)])];
};

export interface LineHunt {
  lines: { line: Line4; real: boolean; copies: number }[];
  /** True when 27 different lines were found and each of them meets exactly ten others, as on every smooth cubic surface. */
  smooth: boolean;
  /** Lines that ran off or did not settle. */
  lost: number;
  /** False when some lines crept towards each other so slowly that how many there are is not known. */
  counted: boolean;
  /** Every line arrived, the single ones sharply and the multiple ones not, so another road would show nothing new. */
  clean: boolean;
}
let START: { c: number[]; lines: Line4[] } | null = null;

/** Follows the 27 known lines of one cubic surface to those of another. If a line is lost on the way, it tries other roads. */
export function huntLines(target: readonly number[]): LineHunt {
  let best: LineHunt | null = null;
  for (const [k, turn] of TURNS.entries()) {
    const h = follow(target, turn, 1.234 + 1.4 * k);
    if (h.smooth || h.clean) return h;
    if (!best || h.lost < best.lost || (h.lost === best.lost && h.lines.length > best.lines.length)) best = h;
  }
  return best!;
}
function follow(target: readonly number[], turn: number[][], angle: number): LineHunt {
  if (!START) {
    const s = surfaceFromPoints(withPairs([[0.13, 0.21], [1.9, 0.12], [0.41, 1.83], [-1.72, 0.94], [-1.2, -1.51], [1.07, -1.64]], 0));
    START = { c: s.coefficients, lines: LINE_IDS.map((id) => s.lines[id]) };
  }
  const size = (c: readonly number[]) => Math.hypot(...c);
  const [n0, n1] = [size(START.c), size(target) || 1];
  // a complex factor keeps the road clear of singular surfaces
  const twist = [Math.cos(angle), Math.sin(angle)];
  const [cr, ci] = [new Float64Array(20), new Float64Array(20)];
  const setT = (t: number) => {
    for (let i = 0; i < 20; i++) {
      const a = ((1 - t) * START!.c[i]) / n0;
      cr[i] = a * twist[0] + (t * target[i]) / n1;
      ci[i] = a * twist[1];
    }
  };
  const ends: { z: Float64Array; good: boolean }[] = [];
  let lost = 0;
  for (const start of START.lines) {
    let z = toChart(turn, start);
    let before: Float64Array | null = null;
    let [t, h, hBefore] = [0, 0.02, 0.02];
    let ok = true;
    for (let k = 0; t < 1; k++) {
      if (k > 1500 || h < 1e-9) {
        ok = false;
        break;
      }
      const next = Math.min(1, t + h);
      const step = next - t;
      const guess = Float64Array.from(z);
      if (before) for (let i = 0; i < 8; i++) guess[i] += ((z[i] - before[i]) * step) / hBefore;
      const g0 = Float64Array.from(guess);
      setT(next);
      const r = newton(turn, cr, ci, guess, 3);
      const moved = Math.hypot(...guess.map((v, i) => v - g0[i]));
      const scaleZ = 1 + Math.hypot(...z);
      if (r.size < 1e-7 * scaleZ && moved < 0.05 * scaleZ) {
        before = z;
        hBefore = step;
        z = guess;
        t = next;
        h = step * (moved < 0.01 * scaleZ ? 1.7 : 1);
      } else h = step / 2;
      if (scaleZ > 1e5) {
        ok = false;
        break;
      }
    }
    if (!ok && t < 1 - 1e-5) {
      lost++;
      continue;
    }
    setT(1);
    const f = Float64Array.from(z);
    const r = newton(turn, cr, ci, f, 12);
    const good = r.size < 1e-8 * (1 + Math.hypot(...f)) && Math.hypot(...f.map((v, i) => v - z[i])) < 0.05 * (1 + Math.hypot(...z));
    ends.push({ z: good ? f : z, good });
  }
  const lines: LineHunt['lines'] = [];
  const kept: Float64Array[] = [];
  const sharp: boolean[] = [];
  // sharp ones first; those that crept towards a multiple line are only known roughly
  ends.sort((a, b) => +b.good - +a.good);
  for (const { z, good } of ends) {
    const tol = good ? 1e-5 : 8e-2;
    const same = kept.findIndex((k) => Math.hypot(...k.map((v, i) => v - z[i])) < tol * (1 + Math.hypot(...z)));
    if (same >= 0) {
      lines[same].copies++;
      continue;
    }
    const im = Math.hypot(z[1], z[3], z[5], z[7]);
    const real = im < (good ? 1e-6 : 1e-2) * (1 + Math.hypot(...z));
    kept.push(z);
    sharp.push(good);
    lines.push({ line: real ? realise(fromChart(turn, Float64Array.from(z, (v, i) => (i % 2 ? 0 : v)))) : fromChart(turn, z), real, copies: 1 });
  }
  const L = lines.map((l) => l.line);
  const smooth = L.length === 27 && lost === 0 && L.every((a, i) => L.filter((b, j) => i !== j && skewness(a, b) < 1e-6).length === 10);
  // a line on its own would have settled sharply
  return { lines, smooth, lost, counted: sharp.every((s, i) => s || lines[i].copies > 1), clean: lost === 0 && sharp.every((s, i) => s === (lines[i].copies === 1)) };
}
