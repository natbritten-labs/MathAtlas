/**
 * Geometry as algebra: lines as equations, intersections by solving, the
 * coordinate proofs of the "Proof by Calculation" demo, and vectors with
 * the dot product and the signed area.
 *
 * A line is held in general form a·x + b·y = c. When it comes from points
 * with whole-number coordinates its coefficients are whole numbers with no
 * common factor; otherwise the leading coefficient is scaled to 1. Either
 * way a > 0, or a = 0 and b > 0, so the same line always prints the same.
 * Functions that can fail (two equal points, parallel lines, a flat
 * triangle) return null or say so, never NaN.
 */
import {
  type Vec,
  EPS,
  add,
  centroid,
  cross,
  dist,
  dot,
  intersectLines,
  isConvex,
  isSimplePolygon,
  length,
  midpoint,
  normalizeAngle,
  polygonArea,
  signedArea2,
  scale,
  sub,
  vec,
} from './core';

/** The line a·x + b·y = c. */
export interface LineEq {
  a: number;
  b: number;
  c: number;
}

/* ------------------------------------------------------------------ */
/* Numbers                                                             */
/* ------------------------------------------------------------------ */

const isWhole = (x: number) => Number.isFinite(x) && Math.abs(x - Math.round(x)) < 1e-9;
const allWhole = (...points: Vec[]) => points.every((p) => isWhole(p.x) && isWhole(p.y));

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return x;
}

/** A number rounded to `decimals` places with trailing zeros dropped, and a real minus sign. */
export function formatNumber(x: number, decimals = 2): string {
  if (!Number.isFinite(x)) return '—';
  const text = String(Number(Math.abs(x).toFixed(decimals)));
  return text === '0' ? '0' : (x < 0 ? '−' : '') + text;
}

/** num/den in lowest terms with the sign in front, or a whole number when den divides num. */
export function formatFraction(num: number, den: number): string {
  if (!isWhole(num) || !isWhole(den) || Math.round(den) === 0) return '—';
  const g = gcd(num, den) || 1;
  let n = Math.round(num) / g;
  let d = Math.round(den) / g;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (n === 0) return '0';
  const sign = n < 0 ? '−' : '';
  return d === 1 ? `${sign}${Math.abs(n)}` : `${sign}${Math.abs(n)}/${d}`;
}

/* ------------------------------------------------------------------ */
/* Lines as equations                                                  */
/* ------------------------------------------------------------------ */

/** Reduce whole coefficients by their common factor (or scale the leading one to 1) and fix the sign. */
function tidy(line: LineEq, whole: boolean): LineEq {
  let { a, b, c } = line;
  if (whole && isWhole(a) && isWhole(b) && isWhole(c)) {
    const g = gcd(gcd(a, b), c) || 1;
    a = Math.round(a) / g;
    b = Math.round(b) / g;
    c = Math.round(c) / g;
  } else {
    const lead = Math.abs(a) > EPS ? a : b;
    a /= lead;
    b /= lead;
    c /= lead;
  }
  if (a < 0 || (a === 0 && b < 0)) {
    a = -a;
    b = -b;
    c = -c;
  }
  // No negative zeros.
  return { a: a + 0, b: b + 0, c: c + 0 };
}

/** The line through p and q, or null if they are the same point. */
export function lineThrough(p: Vec, q: Vec): LineEq | null {
  if (dist(p, q) < EPS) return null;
  const a = q.y - p.y;
  const b = p.x - q.x;
  return tidy({ a, b, c: a * p.x + b * p.y }, allWhole(p, q));
}

/** Slope −a/b, or null for a vertical line. */
export function slopeOf(line: LineEq): number | null {
  return Math.abs(line.b) < EPS ? null : -line.a / line.b + 0;
}

/** Rise and run from p to q as a reduced fraction "rise/run", for whole-number points; null if vertical or not whole. */
export function slopeFraction(p: Vec, q: Vec): string | null {
  const run = q.x - p.x;
  if (Math.abs(run) < EPS || !allWhole(p, q)) return null;
  return formatFraction(q.y - p.y, run);
}

/** a·x + b·y − c: zero exactly on the line, and its sign tells the side. */
export const residual = (line: LineEq, p: Vec): number => line.a * p.x + line.b * p.y - line.c;

/** Distance from p to the line by the formula |a·x + b·y − c| / √(a² + b²). */
export function distanceToLineEq(p: Vec, line: LineEq): number {
  return Math.abs(residual(line, p)) / Math.hypot(line.a, line.b);
}

/** Foot of the perpendicular from p: step back along the normal (a, b). */
export function footOnLine(p: Vec, line: LineEq): Vec {
  const k = residual(line, p) / (line.a * line.a + line.b * line.b);
  return vec(p.x - k * line.a, p.y - k * line.b);
}

/** The line through p at right angles to `line`: its normal is the old line's direction (b, −a). */
export function perpendicularThrough(p: Vec, line: LineEq): LineEq {
  const whole = isWhole(line.a) && isWhole(line.b) && allWhole(p);
  return tidy({ a: line.b, b: -line.a, c: line.b * p.x - line.a * p.y }, whole);
}

/** The perpendicular bisector of AB: the points equally far from A and B, (B − A)·X = (|B|² − |A|²)/2. */
export function perpendicularBisector(A: Vec, B: Vec): LineEq | null {
  if (dist(A, B) < EPS) return null;
  // Doubled, so that whole-number points give whole-number coefficients.
  return tidy({ a: 2 * (B.x - A.x), b: 2 * (B.y - A.y), c: dot(B, B) - dot(A, A) }, allWhole(A, B));
}

/** One term of an equation: coefficient and variable, with the sign written separately unless first. */
function term(coef: number, variable: string, first: boolean, decimals: number, fraction?: string): string {
  const text = fraction ?? formatNumber(Math.abs(coef), decimals);
  const magnitude = fraction ? fraction.replace('−', '') : text;
  const body = variable ? (magnitude === '1' ? variable : magnitude.includes('/') ? `(${magnitude})${variable}` : `${magnitude}${variable}`) : magnitude;
  const negative = coef < 0;
  if (first) return negative ? `−${body}` : body;
  return negative ? ` − ${body}` : ` + ${body}`;
}

/** The general form, e.g. "2x − 3y = 5", "x = 4", "y = −1". */
export function formatGeneral(line: LineEq, decimals = 2): string {
  const parts: string[] = [];
  const zero = (v: number) => formatNumber(v, decimals) === '0';
  if (!zero(line.a)) parts.push(term(line.a, 'x', true, decimals));
  if (!zero(line.b)) parts.push(term(line.b, 'y', parts.length === 0, decimals));
  return `${parts.join('')} = ${formatNumber(line.c, decimals)}`;
}

/**
 * The slope–intercept form y = mx + c, or x = k for a vertical line. With
 * whole coefficients the slope and intercept are written as fractions.
 */
export function formatSlopeIntercept(line: LineEq, decimals = 2): string {
  const whole = isWhole(line.a) && isWhole(line.b) && isWhole(line.c);
  if (Math.abs(line.b) < EPS) {
    return `x = ${whole ? formatFraction(line.c, line.a) : formatNumber(line.c / line.a, decimals)}`;
  }
  const m = -line.a / line.b;
  const k = line.c / line.b;
  const mText = whole ? formatFraction(-line.a, line.b) : formatNumber(m, decimals);
  const kText = whole ? formatFraction(line.c, line.b) : formatNumber(k, decimals);
  const parts: string[] = [];
  if (mText !== '0') parts.push(term(m, 'x', true, decimals, whole ? mText : undefined));
  if (kText !== '0' || parts.length === 0) parts.push(term(k, '', parts.length === 0, decimals, whole ? kText : undefined));
  return `y = ${parts.join('')}`;
}

/* ------------------------------------------------------------------ */
/* Two equations                                                       */
/* ------------------------------------------------------------------ */

export type Solution =
  | {
      kind: 'point';
      point: Vec;
      /** a₁b₂ − a₂b₁: what x and y are multiplied by after eliminating the other. */
      det: number;
      /** c₁b₂ − c₂b₁, so that x = nx / det. */
      nx: number;
      /** a₁c₂ − a₂c₁, so that y = ny / det. */
      ny: number;
    }
  | { kind: 'parallel' }
  | { kind: 'same' };

/** Solve a₁x + b₁y = c₁, a₂x + b₂y = c₂ by elimination. */
export function solveLines(l1: LineEq, l2: LineEq): Solution {
  const det = l1.a * l2.b - l2.a * l1.b;
  const n1 = Math.hypot(l1.a, l1.b);
  const n2 = Math.hypot(l2.a, l2.b);
  if (Math.abs(det) <= 1e-9 * n1 * n2) {
    // Parallel: the same line if a point of the first lies on the second.
    const onFirst = footOnLine(vec(0, 0), l1);
    const scaleOf = Math.max(1, length(onFirst));
    return distanceToLineEq(onFirst, l2) <= 1e-9 * scaleOf ? { kind: 'same' } : { kind: 'parallel' };
  }
  const nx = l1.c * l2.b - l2.c * l1.b;
  const ny = l1.a * l2.c - l2.a * l1.c;
  return { kind: 'point', point: vec(nx / det, ny / det), det, nx, ny };
}

/* ------------------------------------------------------------------ */
/* Theorems proved by calculation                                      */
/* ------------------------------------------------------------------ */

/**
 * The medians: the average of the vertices, where two medians actually
 * cross (found by intersecting them), how far the third misses it, and
 * the fraction of the way along each median that the crossing lies.
 */
export function medianFacts(A: Vec, B: Vec, C: Vec) {
  const average = centroid(A, B, C);
  const mids = [midpoint(B, C), midpoint(C, A), midpoint(A, B)] as const;
  const vertices = [A, B, C] as const;
  const crossing = intersectLines(A, mids[0], B, mids[1]);
  const ratios = crossing
    ? vertices.map((V, i) => {
        const whole = dist(V, mids[i]);
        return whole > EPS ? dist(V, crossing) / whole : null;
      })
    : null;
  const ok = ratios?.every((r): r is number => r !== null) ? (ratios as number[]) : null;
  return { average, mids, crossing, ratios: ok };
}

/** A parallelogram from A, B and D (C = B + D − A), with the midpoints of both diagonals and where they cross. */
export function parallelogramFacts(A: Vec, B: Vec, D: Vec) {
  const C = sub(add(B, D), A);
  const crossing = intersectLines(A, C, B, D);
  return {
    C,
    midAC: midpoint(A, C),
    midBD: midpoint(B, D),
    crossing,
    /** How far along AC the crossing lies (½ if the diagonals bisect each other). */
    alongAC: crossing && dist(A, C) > EPS ? dist(A, crossing) / dist(A, C) : null,
  };
}

export type QuadKind = 'convex' | 'non-convex' | 'crossed' | 'flat';

/**
 * Varignon: the midpoints P, Q, R, S of AB, BC, CD, DA. PQ and SR are both
 * (C − A)/2, QR and PS both (D − B)/2. Areas are shoelace areas, signed
 * (positive anticlockwise); for a crossed quadrilateral the shoelace area
 * is the difference of its two loops.
 */
export function varignon(A: Vec, B: Vec, C: Vec, D: Vec) {
  const P = midpoint(A, B);
  const Q = midpoint(B, C);
  const R = midpoint(C, D);
  const S = midpoint(D, A);
  const quad = [A, B, C, D];
  const quadArea = polygonArea(quad);
  const innerArea = polygonArea([P, Q, R, S]);
  const span = Math.max(dist(A, C), dist(B, D), EPS);
  const tiny = 1e-9 * span * span;
  const flat = [signedArea2(A, B, C), signedArea2(A, B, D), signedArea2(A, C, D), signedArea2(B, C, D)].every((x) => Math.abs(x) < tiny);
  let kind: QuadKind;
  if (flat) kind = 'flat';
  else if (!isSimplePolygon(quad)) kind = 'crossed';
  else kind = isConvex(quad) ? 'convex' : 'non-convex';
  return {
    midpoints: [P, Q, R, S] as const,
    PQ: sub(Q, P),
    SR: sub(R, S),
    QR: sub(R, Q),
    PS: sub(S, P),
    quadArea,
    innerArea,
    /** Varignon area over quadrilateral area (signed), or null when the shoelace area is zero, as for a symmetric bow tie. */
    ratio: Math.abs(quadArea) < tiny ? null : innerArea / quadArea,
    kind,
  };
}

/**
 * The angle in a semicircle. The circle has centre O and passes through B;
 * A is the opposite end of the diameter. P is put on the circle in its own
 * direction from O. The dot product (P − A)·(P − B) is zero.
 */
export function semicircleFacts(O: Vec, B: Vec, P: Vec) {
  const r = dist(O, B);
  const A = sub(scale(O, 2), B);
  const dir = sub(P, O);
  const d = length(dir);
  const onCircle = d > EPS ? add(O, scale(dir, r / d)) : add(O, vec(0, r));
  const PA = sub(A, onCircle);
  const PB = sub(B, onCircle);
  const degenerate = r < EPS || length(PA) < 1e-6 * r || length(PB) < 1e-6 * r;
  return {
    A,
    P: onCircle,
    r,
    dot: dot(sub(onCircle, A), sub(onCircle, B)),
    /** The angle APB in radians, measured from the directions of PA and PB; null when P is at an end of the diameter. */
    angle: degenerate ? null : Math.abs(Math.atan2(cross(PA, PB), dot(PA, PB))),
  };
}

/**
 * The circumcentre found by solving the equations of two perpendicular
 * bisectors, with its distances to the vertices and how far it is from
 * satisfying the third bisector's equation. Null centre when the
 * vertices are in a line (the bisectors are parallel).
 */
export function circumcentreBySolving(A: Vec, B: Vec, C: Vec) {
  const ab = perpendicularBisector(A, B);
  const bc = perpendicularBisector(B, C);
  const ca = perpendicularBisector(C, A);
  if (!ab || !bc || !ca) return { ab, bc, ca, solution: null, centre: null, distances: null, thirdResidual: null };
  const solution = solveLines(ab, bc);
  if (solution.kind !== 'point') return { ab, bc, ca, solution, centre: null, distances: null, thirdResidual: null };
  const O = solution.point;
  return {
    ab,
    bc,
    ca,
    solution,
    centre: O,
    distances: [dist(O, A), dist(O, B), dist(O, C)] as const,
    thirdResidual: residual(ca, O) / Math.hypot(ca.a, ca.b),
  };
}

/* ------------------------------------------------------------------ */
/* Vectors                                                             */
/* ------------------------------------------------------------------ */

export type DotSign = 'acute' | 'right' | 'obtuse';

/**
 * Everything the Arrows demo reads off two vectors. The angle θ from a to b
 * is taken from their directions (atan2 of each), not from the dot
 * product, so that a·b = |a||b| cos θ is a real check. Null where a vector
 * has no length and so no direction.
 */
export function vectorFacts(a: Vec, b: Vec) {
  const la = length(a);
  const lb = length(b);
  const dotValue = dot(a, b);
  const area = cross(a, b);
  if (la < EPS || lb < EPS) {
    return { la, lb, dot: dotValue, area, signed: null, theta: null, cosineForm: null, sineForm: null, fromDot: null, projection: null, shadow: null, sign: null };
  }
  let signed = normalizeAngle(Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x));
  if (signed > Math.PI) signed -= 2 * Math.PI;
  const theta = Math.abs(signed);
  const cosine = dotValue / (la * lb);
  const sign: DotSign = Math.abs(dotValue) <= 1e-9 * la * lb ? 'right' : dotValue > 0 ? 'acute' : 'obtuse';
  return {
    la,
    lb,
    dot: dotValue,
    area,
    /** Angle from a to b, (−π, π], positive anticlockwise. */
    signed,
    /** The unsigned angle between them, [0, π]. */
    theta,
    cosineForm: la * lb * Math.cos(theta),
    sineForm: la * lb * Math.sin(signed),
    /** θ recovered from the dot product: arccos(a·b / (|a||b|)). */
    fromDot: Math.acos(Math.max(-1, Math.min(1, cosine))),
    /** The signed length of b's shadow on a, |b| cos θ = a·b / |a|. */
    projection: dotValue / la,
    /** The foot of the shadow: (a·b / |a|²) a. */
    shadow: scale(a, dotValue / (la * la)),
    sign,
  };
}

/** The shoelace area of the parallelogram O, a, a + b, b: the signed area by a different route. */
export const parallelogramArea = (a: Vec, b: Vec): number => polygonArea([vec(0, 0), a, add(a, b), b]);
