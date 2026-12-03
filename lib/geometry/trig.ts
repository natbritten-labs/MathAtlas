/**
 * Trigonometry on the unit circle: angles in degrees and radians, quadrants
 * and reference angles, the exact values at the special angles, the tangent
 * line, arcs and sectors, and the small-angle approximation.
 *
 * Conventions:
 *  - Functions named `…Deg` take degrees; everything else takes radians
 *    (as `lib/geometry/core.ts` does). Convert with `toRadians` / `toDegrees`
 *    from core.
 *  - Angles are measured anticlockwise from the positive x-axis, and may be
 *    negative or more than a full turn: 400° is one full turn and 40° more.
 *  - "Exactly a multiple of 90°" means within 1e-9 of a degree, so that an
 *    angle built up by adding steps still lands on the axis.
 *  - Where a value does not exist (the tangent at 90°), functions return null
 *    rather than a huge number or NaN.
 *  - Display strings use typographic characters: − for minus, √ for square
 *    roots, ⁄ (fraction slash) for fractions, ½ for a half.
 */
import { type Vec, DEG, dist, polar, polygonArea } from './core';

/** How close (in degrees) an angle must be to a special angle to count as it. */
const DEGREE_TOLERANCE = 1e-9;

/** True when `degrees` is a whole multiple of `step` degrees (to within 1e-9°). */
function isMultipleOf(degrees: number, step: number): boolean {
  const k = degrees / step;
  return Math.abs(k - Math.round(k)) * step < DEGREE_TOLERANCE;
}

/* ------------------------------------------------------------------ */
/* Angles: reducing, quadrants, reference angles, winding             */
/* ------------------------------------------------------------------ */

/** The same direction as `degrees`, reduced to [0, 360). Angles within 1e-9° of a multiple of 360° give 0. */
export function reduceDegrees(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  if (isMultipleOf(degrees, 360)) return 0;
  const r = ((degrees % 360) + 360) % 360;
  return r >= 360 ? 0 : r;
}

/**
 * The quadrant the angle's direction lies in: 1 (x > 0, y > 0), 2 (x < 0, y > 0),
 * 3 (both negative) or 4 (x > 0, y < 0); null when it lies along an axis (or is not finite).
 */
export function quadrant(degrees: number): 1 | 2 | 3 | 4 | null {
  if (!Number.isFinite(degrees) || isMultipleOf(degrees, 90)) return null;
  const r = reduceDegrees(degrees);
  return r < 90 ? 1 : r < 180 ? 2 : r < 270 ? 3 : 4;
}

/**
 * The reference angle: the acute angle (in [0°, 90°]) between the angle's
 * direction and the x-axis. Sine and cosine of any angle are ± those of its
 * reference angle.
 */
export function referenceAngle(degrees: number): number {
  const r = reduceDegrees(degrees);
  if (r <= 90) return r;
  if (r <= 180) return 180 - r;
  if (r <= 270) return r - 180;
  return 360 - r;
}

/**
 * Whole turns contained in the angle, counted towards zero: 400° → 1,
 * 720° → 2, −30° → 0, −400° → −1. Angles within 1e-9° of a whole turn count it.
 */
export function fullTurns(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  const k = degrees / 360;
  const nearest = Math.round(k);
  // `+ 0` turns −0 into 0.
  if (Math.abs(k - nearest) * 360 < DEGREE_TOLERANCE) return nearest + 0;
  return Math.trunc(k) + 0;
}

/**
 * Follow an angle continuously as a point goes round: given the previous
 * angle (any number of turns, radians) and the point's new direction
 * (for example from `heading`, in (−π, π]), return the angle nearest the
 * previous one that points that way. Dragging clockwise past 0 gives
 * negative angles; going round twice gives more than 2π.
 */
export function unwrapAngle(previous: number, heading: number): number {
  const turn = 2 * Math.PI;
  let d = (heading - previous) % turn;
  if (d <= -Math.PI) d += turn;
  if (d > Math.PI) d -= turn;
  return previous + d;
}

/* ------------------------------------------------------------------ */
/* Exact values at the special angles                                 */
/* ------------------------------------------------------------------ */

/** A value written exactly (for display) together with its numeric value. */
interface Exact {
  /** For display, for example "√3⁄2", "−½", "1⁄√3". */
  text: string;
  value: number;
}

/** The exact sine, cosine and tangent of an angle; `tan` is null where it is undefined (90°, 270°). */
export interface ExactTrig {
  sin: Exact;
  cos: Exact;
  tan: Exact | null;
}

const ROOT2 = Math.SQRT2;
const ROOT3 = Math.sqrt(3);

/**
 * The first-quadrant values, read off the two special triangles: half a square
 * (sides 1, 1, √2) and half an equilateral triangle (sides 1, √3, 2).
 */
const FIRST_QUADRANT: Record<number, ExactTrig> = {
  0: { sin: { text: '0', value: 0 }, cos: { text: '1', value: 1 }, tan: { text: '0', value: 0 } },
  30: { sin: { text: '½', value: 0.5 }, cos: { text: '√3⁄2', value: ROOT3 / 2 }, tan: { text: '1⁄√3', value: 1 / ROOT3 } },
  45: { sin: { text: '√2⁄2', value: ROOT2 / 2 }, cos: { text: '√2⁄2', value: ROOT2 / 2 }, tan: { text: '1', value: 1 } },
  60: { sin: { text: '√3⁄2', value: ROOT3 / 2 }, cos: { text: '½', value: 0.5 }, tan: { text: '√3', value: ROOT3 } },
  90: { sin: { text: '1', value: 1 }, cos: { text: '0', value: 0 }, tan: null },
};

function withSign(x: Exact, sign: number): Exact {
  if (sign > 0 || x.value === 0) return x;
  return { text: `−${x.text}`, value: -x.value };
}

/** The sixteen special angles of the unit circle, in degrees: the multiples of 30° and of 45° in [0°, 360°). */
export const SPECIAL_ANGLES: readonly number[] = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];

/**
 * Exact sine, cosine and tangent of a multiple of 30° or 45° (any number of
 * turns, positive or negative), or null for any other angle. The values are
 * built the way the circle shows them: take the first-quadrant value at the
 * reference angle, then give it the sign of the quadrant (cosine is negative
 * on the left half, sine on the bottom half).
 */
export function exactTrig(degrees: number): ExactTrig | null {
  if (!Number.isFinite(degrees) || !(isMultipleOf(degrees, 30) || isMultipleOf(degrees, 45))) return null;
  const r = Math.round(reduceDegrees(degrees));
  const ref = Math.round(referenceAngle(r));
  const base = FIRST_QUADRANT[ref];
  if (!base) return null;
  const cosSign = r > 90 && r < 270 ? -1 : 1;
  const sinSign = r > 180 ? -1 : 1;
  return {
    sin: withSign(base.sin, sinSign),
    cos: withSign(base.cos, cosSign),
    tan: base.tan ? withSign(base.tan, sinSign * cosSign) : null,
  };
}

/** Sine of an angle in degrees: exact at the special angles (sin 30° is exactly 0.5, sin 180° exactly 0). */
export function sinDeg(degrees: number): number {
  const exact = exactTrig(degrees);
  return exact ? exact.sin.value : Math.sin(reduceDegrees(degrees) * DEG);
}

/** Cosine of an angle in degrees: exact at the special angles (cos 90° is exactly 0). */
export function cosDeg(degrees: number): number {
  const exact = exactTrig(degrees);
  return exact ? exact.cos.value : Math.cos(reduceDegrees(degrees) * DEG);
}

/**
 * Tangent of an angle in degrees, sin ÷ cos, or null where it is undefined:
 * exactly at the odd multiples of 90°, where the cosine is zero.
 */
export function tanDeg(degrees: number): number | null {
  if (!Number.isFinite(degrees)) return null;
  if (isMultipleOf(degrees, 90) && !isMultipleOf(degrees, 180)) return null;
  const exact = exactTrig(degrees);
  if (exact) return exact.tan ? exact.tan.value : null;
  return sinDeg(degrees) / cosDeg(degrees);
}

/**
 * Where the line from the centre O through the point at this angle meets the
 * tangent line x = 1 (the line touching the unit circle at (1, 0)): the point
 * (1, tan θ). Null at 90° and 270°, where that line is parallel to the tangent.
 */
export function tangentLinePoint(degrees: number): Vec | null {
  const t = tanDeg(degrees);
  return t === null ? null : { x: 1, y: t };
}

/* ------------------------------------------------------------------ */
/* Radians: arcs, sectors and the wrapped radius                      */
/* ------------------------------------------------------------------ */

/** Arc length s = rθ on a circle of radius r for an angle θ in radians. */
export function arcLength(radius: number, radians: number): number {
  return radius * radians;
}

/** Sector area ½r²θ for an angle θ in radians. */
export function sectorArea(radius: number, radians: number): number {
  return 0.5 * radius * radius * radians;
}

/** The points of an arc of a circle centred at the origin, from angle 0 to `radians`, `perTurn` chords to a full turn. */
function arcPoints(radius: number, radians: number, perTurn: number): Vec[] {
  const n = Math.max(1, Math.ceil((perTurn * Math.abs(radians)) / (2 * Math.PI)));
  return Array.from({ length: n + 1 }, (_, k) => polar(radius, (radians * k) / n));
}

/**
 * The length of an arc measured the way a drawing can be: as the total
 * length of many short chords along it (`perTurn` of them to a full turn).
 * It approaches rθ from below as the chords shrink. Zero for a radius of zero
 * or less.
 */
export function measuredArcLength(radius: number, radians: number, perTurn = 4096): number {
  if (!(radius > 0) || !Number.isFinite(radians)) return 0;
  const pts = arcPoints(radius, radians, perTurn);
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
  return total;
}

/**
 * The area of a sector measured as the polygon O, then many points along the
 * arc (shoelace formula). Use for angles from 0 to 2π. Zero for a radius of
 * zero or less.
 */
export function measuredSectorArea(radius: number, radians: number, perTurn = 4096): number {
  if (!(radius > 0) || !Number.isFinite(radians)) return 0;
  return Math.abs(polygonArea([{ x: 0, y: 0 }, ...arcPoints(radius, radians, perTurn)]));
}

/**
 * Wrap the radius round the circle six times: how much of the circumference
 * is left uncovered, as a length (measured along the circle). It is
 * (2π − 6)r ≈ 0.283r whatever the radius, because a full turn is 2π radii.
 */
export function leftoverAfterSixRadii(radius: number): number {
  if (!(radius > 0)) return 0;
  return measuredArcLength(radius, 2 * Math.PI) - 6 * radius;
}

/* ------------------------------------------------------------------ */
/* The small-angle approximation                                      */
/* ------------------------------------------------------------------ */

/** One row of the small-angle comparison: how well sin θ ≈ θ works, in radians and (wrongly) in degrees. */
export interface SmallAngleRow {
  /** The angle in radians. */
  radians: number;
  sine: number;
  /** (θ − sin θ) ÷ sin θ × 100, with θ in radians: how far the approximation is off, in per cent. */
  percentError: number;
  /** The angle's number of degrees divided by its sine: how many times too big "sin θ ≈ θ" is if θ is in degrees. */
  degreesRatio: number;
}

/**
 * Compare sin θ with θ for an angle given in degrees (0° to 180°). At 0° the
 * limits are returned: no error in radians, and a ratio of 180/π ≈ 57.3 in degrees.
 */
export function smallAngleRow(degrees: number): SmallAngleRow {
  const radians = degrees * DEG;
  const sine = sinDeg(degrees);
  if (!(Math.abs(degrees) > 1e-12) || Math.abs(sine) < 1e-300) {
    return { radians, sine, percentError: 0, degreesRatio: 180 / Math.PI };
  }
  return { radians, sine, percentError: ((radians - sine) / sine) * 100, degreesRatio: degrees / sine };
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

function signedFixed(value: number, decimals: number): string {
  if (!Number.isFinite(value)) return '—';
  const text = Math.abs(value).toFixed(decimals);
  return (value < 0 && Number(text) !== 0 ? '−' : '') + text;
}

/** An angle in degrees for display, with a typographic minus: "−45.0°". "—" if not finite. */
export function formatDegrees(degrees: number, decimals = 1): string {
  const text = signedFixed(degrees, decimals);
  return text === '—' ? text : `${text}°`;
}

/**
 * An angle in radians as a multiple of π when it is a nice one, with a
 * denominator of 1, 2, 3, 4, 6 or 12 (to within 1e-9): "π/6", "3π/4",
 * "−π/2", "2π", "0". Null for any other angle.
 */
export function formatPiMultiple(radians: number): string | null {
  if (!Number.isFinite(radians)) return null;
  const k = radians / Math.PI;
  for (const den of [1, 2, 3, 4, 6, 12]) {
    const num = Math.round(k * den);
    if (Math.abs(k * den - num) > 1e-9 * den) continue;
    if (num === 0) return '0';
    const sign = num < 0 ? '−' : '';
    const n = Math.abs(num);
    const head = `${sign}${n === 1 ? '' : n}π`;
    return den === 1 ? head : `${head}/${den}`;
  }
  return null;
}
