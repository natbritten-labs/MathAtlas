/**
 * Trigonometric identities as pictures: the squares on the unit-circle
 * triangle, every trigonometric function as a segment, the rectangle proof of
 * the addition formulas, rotations composing, the isosceles triangle behind
 * the double-angle formulas, product-to-sum, beats, and multiplying with a
 * cosine table (prosthaphaeresis).
 *
 * Conventions (as in `trig.ts`):
 *  - Functions named `…Deg`, and arguments named `…Deg`, take degrees.
 *    Everything else takes radians.
 *  - The figures are built from points, and the "measured" numbers are
 *    distances and areas taken off those points (with `dist` and
 *    `polygonArea`), never copied from the formula they are compared with.
 *  - Where a value does not exist (tan 90°, a figure that cannot be drawn),
 *    functions return null rather than a huge number or NaN.
 */
import {
  type Affine,
  type Vec,
  DEG,
  add,
  angleAt,
  apply,
  compose,
  dist,
  intersectLines,
  midpoint,
  perp,
  polygonArea,
  projectOntoLine,
  scale,
  sub,
  vec,
} from './core';
import { cosDeg, exactTrig, sinDeg, tanDeg } from './trig';

const O: Vec = { x: 0, y: 0 };

/* ------------------------------------------------------------------ */
/* Squares on segments                                                 */
/* ------------------------------------------------------------------ */

/**
 * The square standing on segment ab, on the side away from the point `away`
 * (or on the left of a→b if `away` is on the line). Vertices in order a, b, b', a'.
 */
export function squareOn(a: Vec, b: Vec, away?: Vec): Vec[] {
  const n = perp(sub(b, a));
  let sign = 1;
  if (away) {
    const s = (away.x - a.x) * n.x + (away.y - a.y) * n.y;
    if (s > 1e-12) sign = -1;
  }
  const off = scale(n, sign);
  return [a, b, add(b, off), add(a, off)];
}

const area = (pts: readonly Vec[]) => Math.abs(polygonArea(pts));

/* ------------------------------------------------------------------ */
/* Demo 1: sin² + cos² = 1, 1 + tan² = sec², and the six segments      */
/* ------------------------------------------------------------------ */

/** The unit-circle triangle O, Q = (cos θ, 0), P = (cos θ, sin θ), with a square on each side. */
export interface PythagoreanSquares {
  P: Vec;
  Q: Vec;
  /** Square on OQ (side |cos θ|), on QP (side |sin θ|) and on the radius OP (side 1). */
  cosSquare: Vec[];
  sinSquare: Vec[];
  radiusSquare: Vec[];
  /** Areas measured from the drawn squares. */
  cosArea: number;
  sinArea: number;
  radiusArea: number;
}

export function pythagoreanSquares(degrees: number): PythagoreanSquares {
  const P = vec(cosDeg(degrees), sinDeg(degrees));
  const Q = vec(P.x, 0);
  // The leg squares go outside the triangle; when the triangle is flat they still have the right size.
  const cosSquare = squareOn(O, Q, P.y !== 0 ? P : vec(P.x, 1));
  const sinSquare = squareOn(Q, P, P.x !== 0 ? O : vec(-1, P.y));
  const radiusSquare = squareOn(O, P, Q.x !== 0 && P.y !== 0 ? Q : undefined);
  return {
    P,
    Q,
    cosSquare,
    sinSquare,
    radiusSquare,
    cosArea: area(cosSquare),
    sinArea: area(sinSquare),
    radiusArea: area(radiusSquare),
  };
}

/** The tangent triangle O, A = (1, 0), T = (1, tan θ): legs 1 and |tan θ|, hypotenuse |sec θ|. */
export interface TangentSquares {
  A: Vec;
  T: Vec;
  oneSquare: Vec[];
  tanSquare: Vec[];
  secSquare: Vec[];
  /** Measured from the drawn squares. */
  oneArea: number;
  tanArea: number;
  secArea: number;
  /** tan θ and sec θ = 1 ÷ cos θ, with their signs. */
  tan: number;
  sec: number;
}

/**
 * The tangent version of Pythagoras, from dividing sin²θ + cos²θ = 1 by cos²θ.
 * The line OP meets the tangent line x = 1 at T. Null exactly at the odd
 * multiples of 90°, where OP is parallel to that line and tan θ, sec θ do not exist.
 */
export function tangentSquares(degrees: number): TangentSquares | null {
  const tan = tanDeg(degrees);
  if (tan === null) return null;
  const P = vec(cosDeg(degrees), sinDeg(degrees));
  const A = vec(1, 0);
  const T = intersectLines(O, P, A, vec(1, 1));
  if (!T) return null;
  const oneSquare = squareOn(O, A, T.y !== 0 ? T : vec(1, 1));
  const tanSquare = squareOn(A, T, O);
  const secSquare = squareOn(O, T, T.y !== 0 ? A : undefined);
  return {
    A,
    T,
    oneSquare,
    tanSquare,
    secSquare,
    oneArea: area(oneSquare),
    tanArea: area(tanSquare),
    secArea: area(secSquare),
    tan,
    sec: 1 / P.x,
  };
}

/**
 * "Every trigonometric function as a segment": the tangent to the unit circle
 * at P meets the x-axis at E and the y-axis at F. Then, as lengths,
 * |PE| = |tan θ|, |PF| = |cot θ|, |OE| = |sec θ|, |OF| = |csc θ|, and the foot
 * Q = (cos θ, 0) gives |OQ| = |cos θ|, |QP| = |sin θ|. E is null where the
 * tangent at P is parallel to the x-axis (θ an odd multiple of 90°), F where it
 * is parallel to the y-axis (θ a multiple of 180°).
 */
export interface SixSegments {
  P: Vec;
  Q: Vec;
  E: Vec | null;
  F: Vec | null;
  /** Lengths measured from the figure; null where the point does not exist. */
  sin: number;
  cos: number;
  tan: number | null;
  cot: number | null;
  sec: number | null;
  csc: number | null;
}

export function sixSegments(degrees: number): SixSegments {
  const P = vec(cosDeg(degrees), sinDeg(degrees));
  const Q = vec(P.x, 0);
  const along = add(P, perp(P));
  // Exactly on an axis, the tangent at P is parallel to the other axis; say so rather than intersect.
  const E = P.x === 0 ? null : intersectLines(P, along, O, vec(1, 0));
  const F = P.y === 0 ? null : intersectLines(P, along, O, vec(0, 1));
  return {
    P,
    Q,
    E,
    F,
    sin: dist(Q, P),
    cos: dist(O, Q),
    tan: E ? dist(P, E) : null,
    cot: F ? dist(P, F) : null,
    sec: E ? dist(O, E) : null,
    csc: F ? dist(O, F) : null,
  };
}

/* ------------------------------------------------------------------ */
/* Demo 2: the rectangle proof, rotations, double and half angles      */
/* ------------------------------------------------------------------ */

/**
 * The rectangle proof of the addition formulas, for α, β ≥ 0 with α + β ≤ 90°.
 *
 * O is the bottom-left corner. OQ has length cos β at angle α; R is the foot
 * of Q on the bottom edge; P = Q + sin β in the direction at right angles to
 * OQ, so OP = 1 at angle α + β. The rectangle is O, R, T, U with P on the top
 * edge UT and Q on the right edge RT. Reading its sides:
 *   left  OU = sin(α + β)          right  RQ + QT = sin α cos β + cos α sin β
 *   bottom OR = cos α cos β         top    UP + PT = cos(α + β) + sin α sin β
 * The points are built only from sin and cos of α and of β separately.
 */
export interface RectangleProof {
  O: Vec;
  R: Vec;
  Q: Vec;
  P: Vec;
  T: Vec;
  U: Vec;
  /** Side lengths measured from the points. */
  left: number;
  rightLower: number;
  rightUpper: number;
  bottom: number;
  topLeft: number;
  topRight: number;
  /** The hypotenuses: OP (should be 1), OQ = cos β, QP = sin β. */
  OP: number;
  OQ: number;
  QP: number;
  /** The angle TQP, in degrees: it equals α. */
  angleAtQ: number;
}

export function rectangleProof(alphaDeg: number, betaDeg: number): RectangleProof | null {
  if (!Number.isFinite(alphaDeg) || !Number.isFinite(betaDeg)) return null;
  if (alphaDeg < 0 || betaDeg < 0 || alphaDeg + betaDeg > 90 + 1e-9) return null;
  const ca = cosDeg(alphaDeg);
  const sa = sinDeg(alphaDeg);
  const cb = cosDeg(betaDeg);
  const sb = sinDeg(betaDeg);
  const dir = vec(ca, sa);
  const Q = scale(dir, cb);
  const R = projectOntoLine(Q, O, vec(1, 0));
  const P = add(Q, scale(perp(dir), sb));
  const T = vec(R.x, P.y);
  const U = vec(0, P.y);
  return {
    O,
    R,
    Q,
    P,
    T,
    U,
    left: dist(O, U),
    rightLower: dist(R, Q),
    rightUpper: dist(Q, T),
    bottom: dist(O, R),
    topLeft: dist(U, P),
    topRight: dist(P, T),
    OP: dist(O, P),
    OQ: dist(O, Q),
    QP: dist(Q, P),
    angleAtQ: dist(Q, T) < 1e-12 || dist(Q, P) < 1e-12 ? alphaDeg : angleAt(T, Q, P) / DEG,
  };
}

/** The rotation by an angle in degrees about O, exact at the special angles. */
export function rotationDeg(degrees: number): Affine {
  const c = cosDeg(degrees);
  const s = sinDeg(degrees);
  return { a: c, b: s, c: -s, d: c, e: 0, f: 0 };
}

/**
 * Rotate the point (1, 0) by α and then by β, as two matrix steps, and
 * compare with one rotation by α + β. `first` is (cos α, sin α); `second` is
 * the second matrix applied to it, whose coordinates are
 * (cos β cos α − sin β sin α, sin β cos α + cos β sin α); `direct` is (cos(α + β), sin(α + β)).
 */
export function twoRotations(alphaDeg: number, betaDeg: number): { first: Vec; second: Vec; direct: Vec; composed: Affine } {
  const A = vec(1, 0);
  const first = apply(rotationDeg(alphaDeg), A);
  const second = apply(rotationDeg(betaDeg), first);
  const direct = vec(cosDeg(alphaDeg + betaDeg), sinDeg(alphaDeg + betaDeg));
  return { first, second, direct, composed: compose(rotationDeg(betaDeg), rotationDeg(alphaDeg)) };
}

/**
 * The isosceles triangle behind the double-angle formulas: O at the centre,
 * A = (1, 0) and B on the unit circle at angle 2α, for 0 ≤ α ≤ 90°. M is the
 * midpoint of AB (the bisector of the angle at O meets AB there at right
 * angles), and F is the foot of B on the line OA.
 *   AM = MB = sin α, OM = cos α, BF = sin 2α, OF = cos 2α (signed), AB = 2 sin α.
 * Area: ½ · OA · BF = ½ sin 2α, and also two halves of ½ · AM · OM, so
 * sin 2α = 2 sin α cos α. And AB² = AF² + BF² = 2 − 2 cos 2α, so cos 2α = 1 − 2 sin²α.
 */
export interface DoubleAngleFigure {
  A: Vec;
  B: Vec;
  M: Vec;
  F: Vec;
  /** Measured from the figure. */
  AM: number;
  OM: number;
  BF: number;
  /** OF with a sign: negative when F is on the far side of O from A (2α > 90°). */
  OF: number;
  AB: number;
  /** Area of triangle OAB by the shoelace formula. */
  area: number;
}

export function doubleAngleFigure(alphaDeg: number): DoubleAngleFigure | null {
  if (!Number.isFinite(alphaDeg) || alphaDeg < 0 || alphaDeg > 90 + 1e-9) return null;
  const A = vec(1, 0);
  const B = vec(cosDeg(2 * alphaDeg), sinDeg(2 * alphaDeg));
  const M = midpoint(A, B);
  const F = projectOntoLine(B, O, A);
  return {
    A,
    B,
    M,
    F,
    AM: dist(A, M),
    OM: dist(O, M),
    BF: dist(B, F),
    OF: F.x >= 0 ? dist(O, F) : -dist(O, F),
    AB: dist(A, B),
    area: area([O, A, B]),
  };
}

/**
 * Half-angle formulas: sin(θ/2) = ±√((1 − cos θ)/2) and cos(θ/2) = ±√((1 + cos θ)/2),
 * with the signs of the quadrant θ/2 lies in.
 */
export function halfAngle(thetaDeg: number): { sin: number; cos: number } {
  const c = cosDeg(thetaDeg);
  const half = thetaDeg / 2;
  const sSign = sinDeg(half) < 0 ? -1 : 1;
  const cSign = cosDeg(half) < 0 ? -1 : 1;
  return {
    sin: sSign * Math.sqrt(Math.max(0, (1 - c) / 2)),
    cos: cSign * Math.sqrt(Math.max(0, (1 + c) / 2)),
  };
}

/** A worked exact value: the steps as display text, with the number each route gives. */
export interface WorkedExample {
  id: string;
  /** The angle whose sine is found, in degrees. */
  target: number;
  /** The lines of working, in typographic text. */
  steps: string[];
  /** The exact answer as text. */
  answer: string;
  /** The value the working computes (from the exact values of the pieces). */
  value: number;
}

const ex = (d: number) => {
  const e = exactTrig(d);
  if (!e) throw new Error(`no exact value at ${d}°`);
  return e;
};

/** sin 15° by subtraction, sin 15° by halving 30°, and sin 75° by addition. */
export function workedExamples(): WorkedExample[] {
  const s45 = ex(45).sin.value;
  const c45 = ex(45).cos.value;
  const s30 = ex(30).sin.value;
  const c30 = ex(30).cos.value;
  return [
    {
      id: 'sub',
      target: 15,
      steps: [
        'sin 15° = sin(45° − 30°) = sin 45° cos 30° − cos 45° sin 30°',
        '= (√2⁄2)(√3⁄2) − (√2⁄2)(½)',
        '= √6⁄4 − √2⁄4',
      ],
      answer: '(√6 − √2)⁄4',
      value: s45 * c30 - c45 * s30,
    },
    {
      id: 'half',
      target: 15,
      steps: ['sin 15° = sin(30°⁄2) = √((1 − cos 30°)⁄2)', '= √((1 − √3⁄2)⁄2)', '= √((2 − √3)⁄4)'],
      answer: '√(2 − √3)⁄2',
      value: Math.sqrt((1 - c30) / 2),
    },
    {
      id: 'add',
      target: 75,
      steps: [
        'sin 75° = sin(45° + 30°) = sin 45° cos 30° + cos 45° sin 30°',
        '= (√2⁄2)(√3⁄2) + (√2⁄2)(½)',
        '= √6⁄4 + √2⁄4',
      ],
      answer: '(√6 + √2)⁄4',
      value: s45 * c30 + c45 * s30,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Demo 3: product-to-sum, beats, prosthaphaeresis                     */
/* ------------------------------------------------------------------ */

/**
 * The product-to-sum formulas, each side computed separately (radians):
 *   cos a cos b = ½[cos(a − b) + cos(a + b)]
 *   sin a sin b = ½[cos(a − b) − cos(a + b)]
 *   sin a cos b = ½[sin(a + b) + sin(a − b)]
 * and the sum-to-product formula sin a + sin b = 2 sin((a + b)/2) cos((a − b)/2).
 */
export function productToSum(a: number, b: number) {
  return {
    cosCos: [Math.cos(a) * Math.cos(b), 0.5 * (Math.cos(a - b) + Math.cos(a + b))] as const,
    sinSin: [Math.sin(a) * Math.sin(b), 0.5 * (Math.cos(a - b) - Math.cos(a + b))] as const,
    sinCos: [Math.sin(a) * Math.cos(b), 0.5 * (Math.sin(a + b) + Math.sin(a - b))] as const,
    sinPlusSin: [Math.sin(a) + Math.sin(b), 2 * Math.sin((a + b) / 2) * Math.cos((a - b) / 2)] as const,
  };
}

/** The beat frequency of two tones: |f₁ − f₂| (Hz). */
export const beatFrequency = (f1: number, f2: number): number => Math.abs(f1 - f2);

/**
 * Two unit sine tones of frequencies f₁, f₂ (Hz) at time t (s), their sum, and
 * the envelope 2 cos(π(f₁ − f₂)t) of the sum, from
 * sin a + sin b = 2 sin((a + b)/2) cos((a − b)/2). The sum is the carrier
 * sin(π(f₁ + f₂)t) times the envelope, so |sum| ≤ |envelope|.
 */
export function beatSample(f1: number, f2: number, t: number): { wave1: number; wave2: number; sum: number; envelope: number } {
  const wave1 = Math.sin(2 * Math.PI * f1 * t);
  const wave2 = Math.sin(2 * Math.PI * f2 * t);
  return { wave1, wave2, sum: wave1 + wave2, envelope: 2 * Math.cos(Math.PI * (f1 - f2) * t) };
}

/** A stretch of sound: which frequencies play from `start` to `end` seconds. */
export interface ToneSegment {
  start: number;
  end: number;
  frequencies: number[];
}

/** Gain of each oscillator: low, so that two together stay quiet. */
export const TONE_GAIN = 0.06;

/**
 * What the "Listen" button plays, described without the Web Audio API: the
 * first tone alone, the second alone, then both together for two seconds,
 * when the beats can be heard. Each segment fades in and out over `fade` seconds.
 */
export function toneSchedule(f1: number, f2: number): { segments: ToneSegment[]; fade: number; total: number } {
  const segments: ToneSegment[] = [
    { start: 0, end: 1, frequencies: [f1] },
    { start: 1.2, end: 2.2, frequencies: [f2] },
    { start: 2.5, end: 4.5, frequencies: [f1, f2] },
  ];
  return { segments, fade: 0.03, total: 4.5 };
}

/** A number written as m × 10^e with m in (0.1, 1]. Null for zero, negatives or non-finite input. */
export function scaleToUnit(x: number): { mantissa: number; exponent: number } | null {
  if (!Number.isFinite(x) || !(x > 0)) return null;
  let exponent = Math.ceil(Math.log10(x));
  let mantissa = x / Math.pow(10, exponent);
  // Guard against log10 landing a hair off at exact powers of ten.
  if (mantissa > 1) {
    mantissa /= 10;
    exponent += 1;
  } else if (mantissa <= 0.1) {
    mantissa *= 10;
    exponent -= 1;
  }
  return { mantissa, exponent };
}

/** Round to k decimal places (or leave alone if k is null). */
function roundTo(x: number, k: number | null): number {
  if (k === null) return x;
  const f = Math.pow(10, k);
  return Math.round(x * f) / f;
}

/**
 * One multiplication by prosthaphaeresis, with a cosine table that gives
 * cosines to `decimals` places (null for an exact table). The table is read
 * both ways: to find the angle A whose cosine is a, the mantissa a is first
 * rounded to the table's places, and the two cosines looked up at the end are
 * rounded too. Then
 *   a · b = cos A cos B = ½[cos(A − B) + cos(A + B)].
 *
 * Error bound. Let u = ½ · 10^−k. The rounded mantissas ã, b̃ are within u of
 * a, b, and all four lie in [0.1, 1], so
 * |ã b̃ − a b| = |ã(b̃ − b) + b(ã − a)| ≤ u + u = 2u. The two final look-ups
 * each add at most u, and averaging them adds at most u. So the mantissa
 * product is off by at most 3u, and the product by at most 3u · 10^(p + q). (The angles themselves are kept exact: a table with
 * finer angle steps than its cosine places would add nothing more.)
 */
export interface Prosthaphaeresis {
  x: number;
  y: number;
  a: number;
  b: number;
  p: number;
  q: number;
  /** The mantissas as read from the table. */
  aTable: number;
  bTable: number;
  /** The angles whose cosines they are, in degrees. */
  A: number;
  B: number;
  /** cos(A − B) and cos(A + B), as looked up. */
  cosDiff: number;
  cosSum: number;
  /** ½[cos(A − B) + cos(A + B)]: the mantissa of the product. */
  mantissaProduct: number;
  product: number;
  trueProduct: number;
  error: number;
  /** The bound 3u · 10^(p + q), with u = ½ · 10^−k; 0 for an exact table. */
  bound: number;
}

export function prosthaphaeresis(x: number, y: number, decimals: number | null): Prosthaphaeresis | null {
  const sx = scaleToUnit(x);
  const sy = scaleToUnit(y);
  if (!sx || !sy) return null;
  const k = decimals === null ? null : Math.max(0, Math.min(12, Math.round(decimals)));
  const aTable = roundTo(sx.mantissa, k);
  const bTable = roundTo(sy.mantissa, k);
  const A = Math.acos(Math.min(1, aTable)) / DEG;
  const B = Math.acos(Math.min(1, bTable)) / DEG;
  const cosDiff = roundTo(Math.cos((A - B) * DEG), k);
  const cosSum = roundTo(Math.cos((A + B) * DEG), k);
  const mantissaProduct = (cosDiff + cosSum) / 2;
  const scaleBack = Math.pow(10, sx.exponent + sy.exponent);
  const product = mantissaProduct * scaleBack;
  const trueProduct = x * y;
  const u = k === null ? 0 : 0.5 * Math.pow(10, -k);
  return {
    x,
    y,
    a: sx.mantissa,
    b: sy.mantissa,
    p: sx.exponent,
    q: sy.exponent,
    aTable,
    bTable,
    A,
    B,
    cosDiff,
    cosSum,
    mantissaProduct,
    product,
    trueProduct,
    error: product - trueProduct,
    bound: 3 * u * scaleBack,
  };
}
