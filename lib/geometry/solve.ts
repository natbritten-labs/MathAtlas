/**
 * Solving triangles: from three facts to the other three, by the law of sines
 * and the law of cosines.
 *
 * `congruence.ts` finds the same triangles geometrically, by intersecting
 * circles and rays; here they are found by trigonometry, with every step
 * written out in words and numbers. The tests check that the two agree.
 *
 * Conventions (the same as `congruence.ts`): side a = |BC| is opposite A,
 * b = |CA|, c = |AB|; angles are in radians. Facts use the same shapes as
 * `congruence.ts`'s `Facts`, so one object can be handed to both solvers.
 *
 * Numerical care: an angle is never found from arccos of a number near ±1,
 * which loses half the digits for a thin triangle. Sides from SAS use
 * a² = (b − c)² + 4bc sin²(A/2), equal to the law of cosines but without the
 * cancellation; angles from three sides use atan2 of the area and the law of
 * cosines' numerator; and areas use the stable form of Heron's formula from
 * `core.ts`.
 */
import { type Vec, angleAt, angles, circumcentre, dist, dot, heron, projectOntoLine, scale, sides, sub, add, unit, perp, side } from './core';
import type { Facts, Measures } from './congruence';

/** The five kinds of three facts that can be solved for lengths. */
export type Given = Extract<Facts, { kind: 'SSS' | 'SAS' | 'ASA' | 'AAS' | 'SSA' }>;
export type GivenKind = Given['kind'];

type Rule = 'given' | 'angle-sum' | 'sines' | 'cosines';

interface Step {
  /** Which law the step uses. */
  rule: Rule;
  /** What it finds. */
  finds: keyof Measures;
  value: number;
  /** The step in words, with the numbers put in. */
  text: string;
}

interface Solved {
  m: Measures;
  steps: Step[];
  /** Area by Heron's formula, from the three sides. */
  heron: number;
  /** Area as ½ab sin C. */
  halfAbSinC: number;
  /** The height of C above the line AB: b sin A. */
  height: number;
}

type NoSolution =
  /** A length or angle is zero, negative or not a number. */
  | 'not-positive'
  /** The given angles reach 180°. */
  | 'angle-sum'
  /** One side is at least as long as the other two together. */
  | 'side-too-long'
  /** SSA: the side opposite the angle cannot reach the other arm. */
  | 'too-short';

export type Outcome = { kind: 'none'; reason: NoSolution; message: string } | { kind: 'solved'; solutions: Solved[] };

export interface FormatOptions {
  /** The unit of length, for the steps in words. */
  unit?: string;
  /** Decimal places for lengths in the steps. */
  sideDigits?: number;
}

const DEG = Math.PI / 180;

/** A number to `digits` places, with a typographic minus and no "−0". */
export function num(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−');
}

/** An angle in degrees to one decimal place, or as a whole number when it is one (a given angle from a slider). */
export function deg(radians: number): string {
  const d = radians / DEG;
  if (!Number.isFinite(d)) return '—';
  return Math.abs(d - Math.round(d)) < 1e-9 ? `${Math.round(d)}°` : `${num(d, 1)}°`;
}

const positive = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
/** Angles are compared to this tolerance (radians), the same as `congruence.ts`. */
const ANGLE_TOL = 1e-9;

/** The angle opposite side z in a triangle with sides x, y, z: atan2(4 × area, x² + y² − z²). */
function angleOpposite(x: number, y: number, z: number): number {
  return Math.atan2(4 * heron(x, y, z), x * x + y * y - z * z);
}

function finish(m: Measures, steps: Step[]): Solved {
  return {
    m,
    steps,
    heron: heron(m.a, m.b, m.c),
    halfAbSinC: 0.5 * m.a * m.b * Math.sin(m.C),
    height: m.b * Math.sin(m.A),
  };
}

/** True when the six numbers describe a real triangle (finite, positive, angles summing to 180°). */
function proper(m: Measures): boolean {
  const ok = [m.a, m.b, m.c, m.A, m.B, m.C].every((x) => Number.isFinite(x) && x > 0);
  return ok && Math.abs(m.A + m.B + m.C - Math.PI) < 1e-9 && Math.max(m.A, m.B, m.C) < Math.PI - ANGLE_TOL;
}

/**
 * Every triangle with the given facts, each with the steps that find it.
 * SSA can give two (the one with B acute first); every other kind gives one
 * or none. Invalid facts give `none` with a reason, never NaN.
 */
export function solveTriangle(g: Given, opts: FormatOptions = {}): Outcome {
  const u = opts.unit ?? 'units';
  const L = (x: number) => `${num(x, opts.sideDigits ?? 2)} ${u}`;
  const none = (reason: NoSolution, message: string): Outcome => ({ kind: 'none', reason, message });
  const notPositive = () => none('not-positive', 'Every side and angle must be bigger than zero.');
  const out = (list: { m: Measures; steps: Step[] }[]): Outcome => {
    const good = list.filter((s) => proper(s.m));
    return good.length
      ? { kind: 'solved', solutions: good.map((s) => finish(s.m, s.steps)) }
      : none('angle-sum', 'The angles leave nothing for the third angle.');
  };

  switch (g.kind) {
    case 'SSS': {
      const { a, b, c } = g;
      if (!positive(a, b, c)) return notPositive();
      const longest = Math.max(a, b, c);
      if (longest >= a + b + c - longest) {
        const name = longest === a ? 'a' : longest === b ? 'b' : 'c';
        return none('side-too-long', `Side ${name} is at least as long as the other two together, so the sides cannot meet.`);
      }
      const C = angleOpposite(a, b, c);
      const A = angleOpposite(b, c, a);
      const B = angleOpposite(c, a, b);
      const cosC = (a * a + b * b - c * c) / (2 * a * b);
      const cosA = (b * b + c * c - a * a) / (2 * b * c);
      return out([
        {
          m: { a, b, c, A, B, C },
          steps: [
            { rule: 'cosines', finds: 'C', value: C, text: `The law of cosines, turned round, gives cos C = (a² + b² − c²) ÷ 2ab = ${num(cosC, 4)}, so C = ${deg(C)}.` },
            { rule: 'cosines', finds: 'A', value: A, text: `In the same way cos A = (b² + c² − a²) ÷ 2bc = ${num(cosA, 4)}, so A = ${deg(A)}.` },
            { rule: 'angle-sum', finds: 'B', value: B, text: `The angles add to 180°, so B = 180° − ${deg(C)} − ${deg(A)} = ${deg(B)}.` },
          ],
        },
      ]);
    }
    case 'SAS': {
      const { b, A, c } = g;
      if (!positive(b, A, c)) return notPositive();
      if (A >= Math.PI - ANGLE_TOL) return none('angle-sum', 'The angle between the sides must be less than 180°.');
      const s = Math.sin(A / 2);
      const a = Math.sqrt((b - c) * (b - c) + 4 * b * c * s * s);
      const B = Math.atan2(b * Math.sin(A), c - b * Math.cos(A));
      const C = Math.PI - A - B;
      return out([
        {
          m: { a, b, c, A, B, C },
          steps: [
            { rule: 'cosines', finds: 'a', value: a, text: `The law of cosines gives a² = b² + c² − 2bc cos A = ${num(a * a, 2)}, so a = ${L(a)}.` },
            { rule: 'cosines', finds: 'B', value: B, text: `Turned round, it gives cos B = (a² + c² − b²) ÷ 2ac = ${num(Math.cos(B), 4)}, so B = ${deg(B)}.` },
            { rule: 'angle-sum', finds: 'C', value: C, text: `The angles add to 180°, so C = 180° − ${deg(A)} − ${deg(B)} = ${deg(C)}.` },
          ],
        },
      ]);
    }
    case 'ASA':
    case 'AAS': {
      const { A, B } = g;
      const known = g.kind === 'ASA' ? g.c : g.a;
      if (!positive(A, B, known)) return notPositive();
      if (A + B >= Math.PI - ANGLE_TOL) return none('angle-sum', `A and B already add up to ${deg(A + B)}, which leaves nothing for C.`);
      const C = Math.PI - A - B;
      const sum: Step = { rule: 'angle-sum', finds: 'C', value: C, text: `The angles add to 180°, so C = 180° − ${deg(A)} − ${deg(B)} = ${deg(C)}.` };
      if (g.kind === 'ASA') {
        const k = g.c / Math.sin(C);
        const a = k * Math.sin(A);
        const b = k * Math.sin(B);
        return out([
          {
            m: { a, b, c: g.c, A, B, C },
            steps: [
              sum,
              { rule: 'sines', finds: 'a', value: a, text: `The law of sines: a ÷ sin A = c ÷ sin C = ${num(k, 2)}, so a = ${num(k, 2)} × sin ${deg(A)} = ${L(a)}.` },
              { rule: 'sines', finds: 'b', value: b, text: `In the same way b = ${num(k, 2)} × sin ${deg(B)} = ${L(b)}.` },
            ],
          },
        ]);
      }
      const k = g.a / Math.sin(A);
      const b = k * Math.sin(B);
      const c = k * Math.sin(C);
      return out([
        {
          m: { a: g.a, b, c, A, B, C },
          steps: [
            sum,
            { rule: 'sines', finds: 'b', value: b, text: `The law of sines: b ÷ sin B = a ÷ sin A = ${num(k, 2)}, so b = ${num(k, 2)} × sin ${deg(B)} = ${L(b)}.` },
            { rule: 'sines', finds: 'c', value: c, text: `In the same way c = ${num(k, 2)} × sin ${deg(C)} = ${L(c)}.` },
          ],
        },
      ]);
    }
    case 'SSA': {
      const { A, b, a } = g;
      if (!positive(A, b, a)) return notPositive();
      if (A >= Math.PI - ANGLE_TOL) return none('angle-sum', 'The angle must be less than 180°.');
      const { height: h } = ssaCases(A, b);
      const sinB = (b * Math.sin(A)) / a;
      const tol = 1e-12 * Math.max(a, b);
      if (a < h - tol)
        return none('too-short', `The law of sines would need sin B = b sin A ÷ a = ${num(sinB, 4)}, more than 1: side a is shorter than the height b sin A = ${L(h)}, so it cannot reach the other arm.`);
      // B lies on the arm from A, at distance b cos A ± d from A, where d = √(a² − h²).
      const d = a - h <= tol ? 0 : Math.sqrt((a - h) * (a + h));
      const along = b * Math.cos(A);
      const roots = d === 0 ? [along] : [along + d, along - d];
      const first: Step = {
        rule: 'sines',
        finds: 'B',
        value: NaN,
        text:
          d === 0
            ? `The law of sines gives sin B = b sin A ÷ a = 1, so B = 90°: side a just reaches the other arm.`
            : `The law of sines gives sin B = b sin A ÷ a = ${num(sinB, 4)}. Two angles have that sine, ${deg(Math.asin(Math.min(1, sinB)))} and ${deg(Math.PI - Math.asin(Math.min(1, sinB)))}.`,
      };
      const list = roots
        .filter((c) => c > tol)
        .map((c) => {
          const B = d === 0 ? Math.PI / 2 : Math.atan2(h, c - along);
          const C = Math.PI - A - B;
          const m: Measures = { a, b, c, A, B, C };
          const steps: Step[] = [
            { ...first, value: B },
            {
              rule: 'angle-sum',
              finds: 'C',
              value: C,
              text:
                roots.length === 2
                  ? `Taking B = ${deg(B)}, the angles add to 180°, so C = 180° − ${deg(A)} − ${deg(B)} = ${deg(C)}.`
                  : `The angles add to 180°, so C = 180° − ${deg(A)} − ${deg(B)} = ${deg(C)}.`,
            },
            { rule: 'sines', finds: 'c', value: c, text: `The law of sines again: c = a × sin C ÷ sin A = ${L(c)}.` },
          ];
          return { m, steps };
        });
      const good = list.filter((s) => proper(s.m));
      if (!good.length)
        return none(
          'too-short',
          A >= Math.PI / 2
            ? `With an angle of ${deg(A)} at A, the side opposite it must be the longest; a is not longer than b.`
            : `The law of sines gives sin B = ${num(sinB, 4)}, but both angles with that sine leave nothing for C.`,
        );
      // Remark on the count in the first step of each solution.
      if (good.length === 1 && roots.length === 2) {
        for (const s of good) s.steps[0] = { ...s.steps[0], text: `${s.steps[0].text} Only ${deg(s.m.B)} leaves room for C, because a is at least as long as b.` };
      }
      return { kind: 'solved', solutions: good.map((s) => finish(s.m, s.steps)) };
    }
  }
}

/**
 * The SSA boundaries for an angle A and the side b next to it: the side
 * opposite A must be at least the height b sin A to reach the other arm, and
 * gives two triangles between the height and b (only when A is acute).
 */
export function ssaCases(A: number, b: number): { height: number; upper: number; acute: boolean } {
  return { height: b * Math.sin(A), upper: b, acute: A < Math.PI / 2 };
}

/** How many triangles SSA allows: 0, 1 or 2. */
export function ssaCount(A: number, b: number, a: number): number {
  const s = solveTriangle({ kind: 'SSA', A, b, a });
  return s.kind === 'solved' ? s.solutions.length : 0;
}

/** A solved triangle drawn in standard position: A at the origin, B on the positive x-axis, C above. */
export function place(m: Measures): { A: Vec; B: Vec; C: Vec } {
  return { A: { x: 0, y: 0 }, B: { x: m.c, y: 0 }, C: { x: m.b * Math.cos(m.A), y: m.b * Math.sin(m.A) } };
}

/* ------------------------------------------------------------------ */
/* The law of sines, read off a figure                                 */
/* ------------------------------------------------------------------ */

/**
 * The three ratios side ÷ sine of the opposite angle, each from a measured
 * side and a measured angle, and the circumcircle's diameter measured
 * separately. The witness is the proof: B′ is opposite B on the circle, the
 * angle BCB′ is a right angle (angle in a semicircle) and the angle at B′
 * equals A, or 180° − A when B′ and A are on opposite sides of BC, so
 * a = BB′ sin(angle at B′) = 2R sin A. Null for points in a line.
 */
export function sineLaw(A: Vec, B: Vec, C: Vec) {
  const O = circumcentre(A, B, C);
  if (!O) return null;
  const s = sides(A, B, C);
  const t = angles(A, B, C);
  const longest = Math.max(s.a, s.b, s.c);
  if (!(longest > 1e-9) || Math.min(t.A, t.B, t.C) < 1e-9) return null;
  const Bp = sub(scale(O, 2), B);
  const R = dist(O, A);
  // B′ on C: BC is a diameter, A is a right angle, and the triangle BCB′ shrinks to a segment.
  const onC = dist(Bp, C) < 1e-9 * longest;
  return {
    ratios: { a: s.a / Math.sin(t.A), b: s.b / Math.sin(t.B), c: s.c / Math.sin(t.C) },
    diameter: 2 * R,
    centre: O,
    radius: R,
    witness: {
      Bprime: Bp,
      /** The angle at B′ in triangle BCB′, or null when B′ is C. */
      angleAtBprime: onC ? null : angleAt(B, Bp, C),
      /** The angle BCB′ (90°), or null when B′ is C. */
      angleAtC: onC ? null : angleAt(B, C, Bp),
      /** B′ is on the same side of BC as A, so its angle equals A (otherwise 180° − A). */
      sameSide: !onC && side(Bp, B, C) === side(A, B, C),
    },
  };
}

/* ------------------------------------------------------------------ */
/* The law of cosines, and Euclid's rectangles                         */
/* ------------------------------------------------------------------ */

/** c² from a, b and the angle C between them, with the pieces of the law of cosines. */
export function cosineLaw(a: number, b: number, C: number) {
  const correction = 2 * a * b * Math.cos(C);
  const s = Math.sin(C / 2);
  // The same number as a² + b² − 2ab cos C, written without cancellation.
  const c2 = (a - b) * (a - b) + 4 * a * b * s * s;
  return { c2, c: Math.sqrt(c2), sumOfSquares: a * a + b * b, correction };
}

/** The angle C from three sides by the law of cosines, or null if they cannot make a triangle. */
export function angleFromSides(a: number, b: number, c: number): { cosC: number; C: number } | null {
  const s = solveTriangle({ kind: 'SSS', a, b, c });
  if (s.kind !== 'solved') return null;
  return { cosC: (a * a + b * b - c * c) / (2 * a * b), C: s.solutions[0].m.C };
}

interface Piece {
  /** The vertex of the triangle the piece is next to. */
  near: 'A' | 'B' | 'C';
  /** Signed area: negative when the altitude's foot falls outside the side, and the piece lies beyond the square. */
  area: number;
  corners: Vec[];
}

interface SquareOnSide {
  /** The square's corners: the side's two ends, then the two outer corners. */
  corners: Vec[];
  /** Where the altitude from the opposite vertex meets the side's line, and the same point carried across the square. */
  foot: Vec;
  footOuter: Vec;
  pieces: [Piece, Piece];
}

/**
 * The squares on the three sides, drawn outwards, each cut in two by the
 * altitude from the opposite vertex (Euclid, Elements II.12–13). The pieces
 * match in pairs: the two next to C both have area ab cos C, those next to B
 * ac cos B, those next to A bc cos A. So c² = a² + b² − 2ab cos C. Pieces have
 * signed area; one is negative when the foot falls beyond the side. Null for
 * points in a line.
 */
export function euclidSquares(A: Vec, B: Vec, C: Vec): { a: SquareOnSide; b: SquareOnSide; c: SquareOnSide } | null {
  if (!circumcentre(A, B, C)) return null;
  const square = (P: Vec, Q: Vec, opposite: Vec, nearP: Piece['near'], nearQ: Piece['near']): SquareOnSide | null => {
    const len = dist(P, Q);
    const along = unit(sub(Q, P));
    if (!along) return null;
    let n = perp(along);
    if (dot(n, sub(opposite, P)) > 0) n = scale(n, -1);
    const out = scale(n, len);
    const F = projectOntoLine(opposite, P, Q);
    const piece = (X: Vec, near: Piece['near']): Piece => ({
      near,
      area: len * dot(sub(F, X), X === P ? along : scale(along, -1)),
      corners: [X, F, add(F, out), add(X, out)],
    });
    return { corners: [P, Q, add(Q, out), add(P, out)], foot: F, footOuter: add(F, out), pieces: [piece(P, nearP), piece(Q, nearQ)] };
  };
  const a = square(B, C, A, 'B', 'C');
  const b = square(C, A, B, 'C', 'A');
  const c = square(A, B, C, 'A', 'B');
  return a && b && c ? { a, b, c } : null;
}
