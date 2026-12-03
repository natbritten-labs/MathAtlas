/**
 * Pythagoras' theorem as things that move: the pieces of five proofs as
 * functions of the legs a, b and an animation parameter t in [0, 1], the
 * shapes the theorem works for, whole-number right triangles, and two
 * Old Babylonian tablets.
 *
 * Conventions:
 *  - Every proof figure is built from the legs a (drawn horizontally where
 *    the figure allows) and b, with the hypotenuse c = √(a² + b²).
 *  - Pieces only ever move by rigid motions (translations and rotations) or,
 *    in Euclid's proof, by shears; so every piece keeps its area at every t.
 *  - A triangle piece lists its vertices as [right angle, end of side a,
 *    end of side b], and `sides` names each edge (points[i] → points[i + 1]).
 */
import {
  type Affine,
  type Vec,
  EPS,
  IDENTITY,
  add,
  apply,
  compose,
  dist,
  lerp,
  polygonArea,
  polygonCentroid,
  rotation,
  scale,
  sub,
  vec,
} from './core';

/* ------------------------------------------------------------------ */
/* Proofs                                                              */
/* ------------------------------------------------------------------ */

export type ProofKind = 'rearrangement' | 'behold' | 'windmill' | 'garfield' | 'similar';

type SideName = 'a' | 'b' | 'c';

export interface Piece {
  id: string;
  /** What the piece is: a copy of the triangle, the square on a or b, or the small central square. */
  role: 'triangle' | 'a' | 'b' | 'core';
  points: Vec[];
  /** For each edge points[i] → points[i + 1], which side of the triangle it is (null for none). */
  sides?: (SideName | null)[];
}

export interface Region {
  /** Text for the region, in the a^2 notation the canvas labels render. */
  label: string;
  role: 'a' | 'b' | 'c' | 'core' | 'rect' | 'iso';
  points: Vec[];
}

export interface ProofFigure {
  pieces: Piece[];
  /** Fixed outlines the proof works inside (the big square, the square on c, the trapezoid). */
  frames: Vec[][];
  /** Construction lines, such as an altitude. */
  lines: [Vec, Vec][];
  /** Regions the proof is about at the start (t = 0) and at the end (t = 1). */
  start: Region[];
  end: Region[];
  /** The right triangle itself in this figure: [right angle, end of a, end of b]. */
  triangle: [Vec, Vec, Vec];
}

const TRIANGLE_SIDES: SideName[] = ['a', 'c', 'b'];

/** Eased progress of stage `i` of `n` equal stages at time t. */
function stage(t: number, i: number, n: number): number {
  const p = Math.min(1, Math.max(0, t * n - i));
  return p * p * (3 - 2 * p);
}

const mapAll = (m: Affine, points: readonly Vec[]): Vec[] => points.map((p) => apply(m, p));

/**
 * The shear that slides every point parallel to the unit vector u, by k times
 * its signed distance from the line through `through` in direction u. Points
 * on that line stay put, and areas are kept (the determinant is 1).
 */
function shearAlong(u: Vec, through: Vec, k: number): Affine {
  const n = { x: -u.y, y: u.x };
  const offset = n.x * through.x + n.y * through.y;
  return {
    a: 1 + k * u.x * n.x,
    b: k * u.y * n.x,
    c: k * u.x * n.y,
    d: 1 + k * u.y * n.y,
    e: -k * offset * u.x,
    f: -k * offset * u.y,
  };
}

/** Move a polygon rigidly: turn it by `angle` about its centroid while the centroid slides to `to`. */
function rigidStep(points: readonly Vec[], angle: number, to: Vec, p: number): Vec[] {
  const from = polygonCentroid(points);
  const centre = lerp(from, to, p);
  const shift = sub(centre, from);
  return mapAll(compose(rotation(angle * p, centre), { ...IDENTITY, e: shift.x, f: shift.y }), points);
}

const square = (x0: number, y0: number, w: number, h: number): Vec[] => [vec(x0, y0), vec(x0 + w, y0), vec(x0 + w, y0 + h), vec(x0, y0 + h)];

/**
 * The square of side a + b holding four copies of the triangle round a tilted
 * square on c. One by one the triangles slide (translations only) into two
 * a × b rectangles, leaving the squares on a and b uncovered.
 */
function rearrangement(a: number, b: number, t: number): ProofFigure {
  const s = a + b;
  const p1 = stage(t, 0, 3);
  const p2 = stage(t, 1, 3);
  const p3 = stage(t, 2, 3);
  const shift = (points: Vec[], d: Vec) => points.map((p) => add(p, d));
  const pieces: Piece[] = [
    { id: 'T1', role: 'triangle', sides: TRIANGLE_SIDES, points: [vec(0, 0), vec(a, 0), vec(0, b)] },
    // T3 slides diagonally between T2 and T4, its corners running along their hypotenuses.
    { id: 'T3', role: 'triangle', sides: TRIANGLE_SIDES, points: shift([vec(s, s), vec(b, s), vec(s, a)], vec(-b * p1, -a * p1)) },
    { id: 'T2', role: 'triangle', sides: TRIANGLE_SIDES, points: shift([vec(s, 0), vec(s, a), vec(a, 0)], vec(0, b * p2)) },
    { id: 'T4', role: 'triangle', sides: TRIANGLE_SIDES, points: shift([vec(0, s), vec(0, b), vec(b, s)], vec(a * p3, 0)) },
  ];
  return {
    pieces,
    frames: [square(0, 0, s, s)],
    lines: [],
    start: [{ label: 'c^2', role: 'c', points: [vec(a, 0), vec(s, a), vec(b, s), vec(0, b)] }],
    end: [
      { label: 'a^2', role: 'a', points: square(0, b, a, a) },
      { label: 'b^2', role: 'b', points: square(a, 0, b, b) },
    ],
    triangle: [vec(0, 0), vec(a, 0), vec(0, b)],
  };
}

/**
 * Bhāskara's "Behold!": the square on c holds four triangles and a small
 * square of side |b − a|. Two triangles swing out, each turning three
 * quarters of a turn about a corner of the big square (the way round that
 * passes outside it), and the five pieces become two a × b rectangles beside
 * the small square.
 */
function behold(a: number, b: number, t: number): ProofFigure {
  const s = a + b;
  const p1 = stage(t, 0, 2);
  const p2 = stage(t, 1, 2);
  const pivot2 = vec(s, a);
  const pivot3 = vec(0, b);
  const pieces: Piece[] = [
    { id: 'I1', role: 'triangle', sides: TRIANGLE_SIDES, points: [vec(a, a), vec(a, 0), vec(s, a)] },
    { id: 'I4', role: 'triangle', sides: TRIANGLE_SIDES, points: [vec(a, b), vec(0, b), vec(a, 0)] },
    {
      id: 'I2',
      role: 'triangle',
      sides: TRIANGLE_SIDES,
      points: mapAll(rotation(-1.5 * Math.PI * p1, pivot2), [vec(b, a), vec(s, a), vec(b, s)]),
    },
    {
      id: 'I3',
      role: 'triangle',
      sides: TRIANGLE_SIDES,
      points: mapAll(rotation(1.5 * Math.PI * p2, pivot3), [vec(b, b), vec(b, s), vec(0, b)]),
    },
  ];
  const core = a < b ? [vec(a, a), vec(b, a), vec(b, b), vec(a, b)] : [vec(b, b), vec(a, b), vec(a, a), vec(b, a)];
  const coreLabel = a < b ? '(b − a)^2' : '(a − b)^2';
  if (Math.abs(b - a) > EPS) pieces.push({ id: 'core', role: 'core', points: core });
  const end: Region[] = [
    { label: 'ab', role: 'rect', points: square(0, 0, a, b) },
    { label: 'ab', role: 'rect', points: square(a, 0, b, a) },
  ];
  if (Math.abs(b - a) > EPS) end.push({ label: coreLabel, role: 'core', points: core });
  return {
    pieces,
    frames: [[vec(a, 0), vec(s, a), vec(b, s), vec(0, b)]],
    lines: [],
    start: [{ label: 'c^2', role: 'c', points: [vec(a, 0), vec(s, a), vec(b, s), vec(0, b)] }],
    end,
    triangle: [vec(a, b), vec(0, b), vec(a, 0)],
  };
}

/** The foot of the altitude from the right angle C = (0, 0) onto AB, for A = (0, b), B = (a, 0). */
function windmillPoints(a: number, b: number) {
  const c2 = a * a + b * b;
  const c = Math.sqrt(c2);
  const C = vec(0, 0);
  const B = vec(a, 0);
  const A = vec(0, b);
  const H = vec((a * b * b) / c2, (a * a * b) / c2);
  const out = vec(b, a); // the outward side of the square on c, length c
  const u = scale(out, 1 / c);
  return { C, B, A, H, out, u };
}

/**
 * Euclid's windmill (Elements I.47). The square on a is sheared into a
 * parallelogram, turned a quarter turn about B, and sheared again into the
 * rectangle that the altitude cuts off the square on c; then the same for the
 * square on b about A. Shears and rotations keep area, so the two rectangles
 * have areas a² and b².
 */
function windmill(a: number, b: number, t: number): ProofFigure {
  const { C, B, A, H, out, u } = windmillPoints(a, b);
  const ta = Math.min(1, Math.max(0, 2 * t));
  const tb = Math.min(1, Math.max(0, 2 * t - 1));
  const moveA = compose(
    shearAlong(u, B, (stage(ta, 2, 3) * b) / a),
    compose(rotation((-Math.PI / 2) * stage(ta, 1, 3), B), shearAlong(vec(0, 1), B, (stage(ta, 0, 3) * b) / a)),
  );
  const moveB = compose(
    shearAlong(u, A, (-stage(tb, 2, 3) * a) / b),
    compose(rotation((Math.PI / 2) * stage(tb, 1, 3), A), shearAlong(vec(1, 0), A, (-stage(tb, 0, 3) * a) / b)),
  );
  const squareA = [C, vec(0, -a), vec(a, -a), B];
  const squareB = [C, A, vec(-b, b), vec(-b, 0)];
  const H2 = add(H, out);
  return {
    pieces: [
      { id: 'squareA', role: 'a', points: mapAll(moveA, squareA) },
      { id: 'squareB', role: 'b', points: mapAll(moveB, squareB) },
    ],
    frames: [[C, B, A], [B, add(B, out), add(A, out), A]],
    lines: [[C, H2]],
    start: [
      { label: 'a^2', role: 'a', points: squareA },
      { label: 'b^2', role: 'b', points: squareB },
    ],
    end: [
      { label: 'a^2', role: 'a', points: [B, add(B, out), H2, H] },
      { label: 'b^2', role: 'b', points: [H, H2, add(A, out), A] },
    ],
    triangle: [C, B, A],
  };
}

/**
 * Garfield's trapezoid: a copy of the triangle lifts off and turns a quarter
 * turn about the point ((a + b)/2, (a + b)/2), landing so that the two copies
 * and the right isosceles triangle between them make a trapezoid.
 */
function garfield(a: number, b: number, t: number): ProofFigure {
  const h = (a + b) / 2;
  const T1 = [vec(0, 0), vec(a, 0), vec(0, b)];
  const p = stage(t, 0, 1);
  return {
    pieces: [
      { id: 'T1', role: 'triangle', sides: TRIANGLE_SIDES, points: T1 },
      { id: 'T2', role: 'triangle', sides: TRIANGLE_SIDES, points: mapAll(rotation((Math.PI / 2) * p, vec(h, h)), T1) },
    ],
    frames: [[vec(0, 0), vec(a + b, 0), vec(a + b, a), vec(0, b)]],
    lines: [],
    start: [],
    end: [{ label: '½c^2', role: 'iso', points: [vec(a, 0), vec(a + b, a), vec(0, b)] }],
    triangle: [vec(0, 0), vec(a, 0), vec(0, b)],
  };
}

/** Where the similar-triangles proof puts things, for the legs a and b. */
function similarPoints(a: number, b: number) {
  const c = Math.hypot(a, b);
  const q = (b * b) / c;
  const p = (a * a) / c;
  const h = (a * b) / c;
  return { c, p, q, h, A: vec(0, 0), B: vec(c, 0), C: vec(q, h), H: vec(q, 0) };
}

/**
 * Similar triangles: the altitude from the right angle cuts the triangle
 * into two smaller copies of itself. Each copy tumbles (rigidly) to lie on
 * its hypotenuse below, where its shape is plainly the big one's, mirrored.
 */
function similar(a: number, b: number, t: number): ProofFigure {
  const { c, p, q, h, A, B, C, H } = similarPoints(a, b);
  const gap = 0.12 * c;
  const drop = 0.18 * c + Math.max((q * h) / b, (p * h) / a);
  const x0 = c / 2 - (a + b + gap) / 2;
  const angleA = Math.atan2(h, q);
  const angleB = Math.atan2(h, p);
  // Targets: the small triangle on b lies with C on the left and A on the right; the one on a with B left, C right.
  const ach = [A, H, C];
  const cbh = [H, B, C];
  const achTarget = polygonCentroid([vec(x0 + b, -drop), add(vec(x0 + b, -drop), rotateVec(sub(H, A), Math.PI - angleA)), vec(x0, -drop)]);
  const x1 = x0 + b + gap;
  const cbhTarget = polygonCentroid([add(vec(x1, -drop), rotateVec(sub(H, B), angleB - Math.PI)), vec(x1, -drop), vec(x1 + a, -drop)]);
  return {
    pieces: [
      { id: 'ACH', role: 'triangle', sides: [null, null, 'b'], points: rigidStep(ach, Math.PI - angleA, achTarget, stage(t, 0, 2)) },
      { id: 'CBH', role: 'triangle', sides: [null, 'a', null], points: rigidStep(cbh, angleB - Math.PI, cbhTarget, stage(t, 1, 2)) },
    ],
    frames: [[A, B, C]],
    lines: [[C, H]],
    start: [],
    end: [],
    triangle: [C, B, A],
  };
}

function rotateVec(v: Vec, angle: number): Vec {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec(cos * v.x - sin * v.y, sin * v.x + cos * v.y);
}

/** The figure of a proof for legs a, b at time t ∈ [0, 1]; null unless both legs are positive and finite. */
export function proofFigure(kind: ProofKind, a: number, b: number, t: number): ProofFigure | null {
  if (!(a > EPS && b > EPS) || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  const time = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
  switch (kind) {
    case 'rearrangement':
      return rearrangement(a, b, time);
    case 'behold':
      return behold(a, b, time);
    case 'windmill':
      return windmill(a, b, time);
    case 'garfield':
      return garfield(a, b, time);
    case 'similar':
      return similar(a, b, time);
  }
}

/** The pieces of the similar-triangles proof measured: the altitude's foot cuts c into p (beside B) and q (beside A). */
export function altitudeSplit(a: number, b: number): { c: number; p: number; q: number; h: number } | null {
  if (!(a > EPS && b > EPS) || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  const { A, B, C, H } = similarPoints(a, b);
  return { c: dist(A, B), p: dist(H, B), q: dist(A, H), h: dist(C, H) };
}

/** The rectangle a figure occupies at any moment of its animation (sampled finely). */
export function proofBounds(kind: ProofKind, a: number, b: number): { xMin: number; xMax: number; yMin: number; yMax: number } | null {
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  const take = (p: Vec) => {
    xMin = Math.min(xMin, p.x);
    xMax = Math.max(xMax, p.x);
    yMin = Math.min(yMin, p.y);
    yMax = Math.max(yMax, p.y);
  };
  for (let i = 0; i <= 120; i++) {
    const figure = proofFigure(kind, a, b, i / 120);
    if (!figure) return null;
    figure.pieces.forEach((piece) => piece.points.forEach(take));
    if (i === 0) {
      figure.frames.forEach((frame) => frame.forEach(take));
      figure.lines.forEach(([p, q]) => [p, q].forEach(take));
      figure.end.forEach((r) => r.points.forEach(take));
    }
  }
  return Number.isFinite(xMin) ? { xMin, xMax, yMin, yMax } : null;
}

/** Total area of a list of pieces (each counted positive). */
export function piecesArea(pieces: readonly Piece[]): number {
  return pieces.reduce((sum, piece) => sum + Math.abs(polygonArea(piece.points)), 0);
}

/* ------------------------------------------------------------------ */
/* Shapes on the sides                                                 */
/* ------------------------------------------------------------------ */

export type SideShape = 'square' | 'semicircle' | 'equilateral' | 'irregular';

/** An irregular shape on the base from (0, 0) to (1, 0), above it. */
const IRREGULAR: Vec[] = [
  vec(0, 0),
  vec(1, 0),
  vec(0.94, 0.32),
  vec(0.7, 0.24),
  vec(0.62, 0.58),
  vec(0.38, 0.4),
  vec(0.2, 0.66),
  vec(0.1, 0.26),
];

const SEMICIRCLE_STEPS = 72;

function unitShape(shape: SideShape): Vec[] {
  switch (shape) {
    case 'square':
      return [vec(0, 0), vec(1, 0), vec(1, 1), vec(0, 1)];
    case 'equilateral':
      return [vec(0, 0), vec(1, 0), vec(0.5, Math.sqrt(3) / 2)];
    case 'semicircle':
      return Array.from({ length: SEMICIRCLE_STEPS + 1 }, (_, i) => {
        const phi = (Math.PI * i) / SEMICIRCLE_STEPS;
        return vec(0.5 + 0.5 * Math.cos(phi), 0.5 * Math.sin(phi));
      });
    case 'irregular':
      return IRREGULAR;
  }
}

/** Area of the shape built on a side of length 1: every copy on a side s has area factor × s². */
export const SHAPE_AREA_FACTOR: Record<SideShape, number> = {
  square: 1,
  semicircle: Math.PI / 8,
  equilateral: Math.sqrt(3) / 4,
  irregular: Math.abs(polygonArea(IRREGULAR)),
};

export const shapeArea = (shape: SideShape, side: number): number => SHAPE_AREA_FACTOR[shape] * side * side;

/**
 * The shape built on the segment pq, on the side away from `awayFrom` (a
 * scaled, turned copy of the unit shape). Empty if p and q coincide.
 */
export function shapeOnSide(shape: SideShape, p: Vec, q: Vec, awayFrom: Vec): Vec[] {
  const along = sub(q, p);
  const len = Math.hypot(along.x, along.y);
  if (!(len > EPS)) return [];
  let normal = vec(-along.y, along.x);
  const toThird = sub(awayFrom, p);
  if (normal.x * toThird.x + normal.y * toThird.y > 0) normal = scale(normal, -1);
  return unitShape(shape).map((u) => add(p, add(scale(along, u.x), scale(normal, u.y))));
}

/** The law of cosines' correction: c² − (a² + b²) = −2ab cos C. */
export const cosineGap = (a: number, b: number, angleC: number): number => -2 * a * b * Math.cos(angleC);

/* ------------------------------------------------------------------ */
/* Whole numbers                                                       */
/* ------------------------------------------------------------------ */

export function gcd(x: number, y: number): number {
  let p = Math.abs(Math.round(x));
  let q = Math.abs(Math.round(y));
  while (q) [p, q] = [q, p % q];
  return p;
}

export interface Triple {
  a: number;
  b: number;
  c: number;
}

/**
 * Euclid's formula: a = m² − n², b = 2mn, c = m² + n², for whole m > n ≥ 1
 * (null otherwise). The triple is primitive exactly when m and n have no
 * common factor and are not both odd; `factor` is the common factor of a, b, c.
 */
export function euclidTriple(
  m: number,
  n: number,
): (Triple & { primitive: boolean; reason: 'primitive' | 'both odd' | 'common factor'; factor: number }) | null {
  if (!Number.isInteger(m) || !Number.isInteger(n) || n < 1 || m <= n) return null;
  const a = m * m - n * n;
  const b = 2 * m * n;
  const c = m * m + n * n;
  const factor = gcd(gcd(a, b), c);
  const reason = gcd(m, n) > 1 ? 'common factor' : m % 2 === 1 && n % 2 === 1 ? 'both odd' : 'primitive';
  return { a, b, c, primitive: factor === 1, reason, factor };
}

/** Every primitive triple with hypotenuse at most maxC, from Euclid's formula, sorted by c then a. */
export function primitiveTriples(maxC: number): (Triple & { m: number; n: number })[] {
  const out: (Triple & { m: number; n: number })[] = [];
  for (let m = 2; m * m + 1 <= maxC; m++) {
    for (let n = 1; n < m; n++) {
      if (m * m + n * n > maxC) break;
      if ((m - n) % 2 === 0 || gcd(m, n) !== 1) continue;
      out.push({ a: m * m - n * n, b: 2 * m * n, c: m * m + n * n, m, n });
    }
  }
  return out.sort((x, y) => x.c - y.c || x.a - y.a);
}

/**
 * Plimpton 322 (Old Babylonian, about 1800 BCE): the two surviving columns,
 * the short side and the diagonal of each row, as usually reconstructed
 * (with the scribe's few copying errors corrected), in decimal.
 */
export const PLIMPTON_322: readonly { row: number; short: number; diagonal: number }[] = [
  [119, 169],
  [3367, 4825],
  [4601, 6649],
  [12709, 18541],
  [65, 97],
  [319, 481],
  [2291, 3541],
  [799, 1249],
  [481, 769],
  [4961, 8161],
  [45, 75],
  [1679, 2929],
  [161, 289],
  [1771, 3229],
  [56, 106],
].map(([short, diagonal], i) => ({ row: i + 1, short, diagonal }));

/** The whole-number long side l with short² + l² = diagonal², or null if there is none. */
export function wholeThirdSide(short: number, diagonal: number): number | null {
  if (!Number.isInteger(short) || !Number.isInteger(diagonal) || short <= 0 || diagonal <= short) return null;
  const square = diagonal * diagonal - short * short;
  const root = Math.round(Math.sqrt(square));
  return root * root === square ? root : null;
}

/** The base-60 digits of a whole number, most significant first. */
export function toSexagesimal(value: number): number[] {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return [0];
  const digits: number[] = [];
  while (n > 0) {
    digits.unshift(n % 60);
    n = Math.floor(n / 60);
  }
  return digits;
}

/** The value of base-60 digits, the first `whole` of them before the point. */
export function fromSexagesimal(digits: readonly number[], whole = 1): number {
  return digits.reduce((sum, d, i) => sum + d * 60 ** (whole - 1 - i), 0);
}

/** YBC 7289: the diagonal of a unit square, written 1;24,51,10. */
export const YBC_7289 = [1, 24, 51, 10] as const;

/** The long diagonal of a box with sides a, b, c: Pythagoras twice. */
export const boxDiagonal = (a: number, b: number, c: number): number => Math.sqrt(a * a + b * b + c * c);
