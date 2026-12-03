'use client';

/**
 * Pieces shared by the three "Chords and Tangents" demos: the curves they offer, text for exact
 * points, lines and cubics, and drawing helpers for points that may lie off the picture.
 */
import type React from 'react';
import type { Board, View } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';
import { getEntry } from '@/lib/bsd/catalogue';
import { realLocus, toFloat, yValues, type Curve, type FPoint, type RPoint } from '@/lib/bsd/curve';
import { chordThird, type ChordStep } from '@/lib/bsd/group-law';
import { formatQ, sign, toNumber, type Q } from '@/lib/bsd/rational';
import { INK } from '../shared/canvas';

export interface GroupLawCurve {
  id: string;
  /** Short name for the chooser. */
  name: string;
  E: Curve;
  /** Displayed equation. */
  equation: string;
  view: View;
  /** Generators of the free part (empty for the singular example). */
  generators: RPoint[];
  /** Two points that make a good first picture. */
  start: [RPoint, RPoint];
  singular?: { node: Vec; text: string };
}

function fromCatalogue(label: string, view: View, start: [RPoint, RPoint]): GroupLawCurve {
  const e = getEntry(label);
  return { id: label, name: label, E: e.curve, equation: e.equation, view, generators: e.generators, start };
}

const pt = (x: number | [number, number], y: number | [number, number]): RPoint => {
  const f = (v: number | [number, number]) => (typeof v === 'number' ? { num: BigInt(v), den: BigInt(1) } : { num: BigInt(v[0]), den: BigInt(v[1]) });
  return { x: f(x), y: f(y) };
};

export const CURVE_37A = fromCatalogue('37a1', { xMin: -1.9, xMax: 2.9, yMin: -3.6, yMax: 3.0 }, [pt(-1, 0), pt(0, -1)]);
export const CURVE_389A = fromCatalogue('389a1', { xMin: -2.6, xMax: 3.4, yMin: -6.6, yMax: 5.6 }, [pt(-1, 1), pt(0, 0)]);
export const CURVE_65A = fromCatalogue('65a1', { xMin: -1.6, xMax: 2.4, yMin: -2.6, yMax: 2.6 }, [pt(1, 0), pt(-1, 1)]);

/** y² = x³ − 3x + 2 = (x − 1)²(x + 2): a node at (1, 0), so Δ = 0 and the construction breaks there. */
export const CURVE_NODE: GroupLawCurve = {
  id: 'node',
  name: 'singular',
  E: { a1: 0, a2: 0, a3: 0, a4: -3, a6: 2 },
  equation: 'y² = x³ − 3x + 2',
  view: { xMin: -2.5, xMax: 2.5, yMin: -3, yMax: 3 },
  generators: [],
  start: [null, null],
  singular: {
    node: { x: 1, y: 0 },
    text: 'Δ = 0: this cubic crosses itself at (1, 0), where it has no single tangent. A line through that node meets the curve only once more, so the rule has no third point to give there. The group law needs a smooth curve; choose another.',
  },
};

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

/** Exact point as text: "(1/4, −5/8)", or "O". Long numbers are shortened by formatQ. */
export function pointText(P: RPoint, maxDigits = 24): string {
  return P === null ? 'O' : `(${formatQ(P.x, maxDigits)}, ${formatQ(P.y, maxDigits)})`;
}

/** A float with a real minus sign, to `digits` decimals ("—" if not finite). */
export function dec(v: number, digits = 4): string {
  if (!Number.isFinite(v)) return '—';
  const s = v.toFixed(digits);
  return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

export function floatPointText(P: FPoint): string {
  return P === null ? 'O' : `(${dec(P.x, 3)}, ${dec(P.y, 3)})`;
}

/** "c·var" terms of a polynomial with exact coefficients: skips zeros, writes signs as + and −. */
function terms(parts: [Q, string][]): string {
  let out = '';
  for (const [c, v] of parts) {
    const s = sign(c);
    if (s === 0) continue;
    const absText = formatQ(s < 0 ? { num: -c.num, den: c.den } : c);
    const coefficient = v !== '' && absText === '1' ? '' : absText;
    const body = coefficient + v;
    out += out === '' ? (s < 0 ? `−${body}` : body) : s < 0 ? ` − ${body}` : ` + ${body}`;
  }
  return out === '' ? '0' : out;
}

/** The line of a step: "y = −x + 1/2", "x = 1/4", or for a line through O and O, "the line at infinity". */
export function lineText(step: Pick<ChordStep, 'slope' | 'intercept' | 'verticalX'>): string {
  if (step.slope !== null && step.intercept !== null) return `y = ${terms([[step.slope, 'x'], [step.intercept, '']])}`;
  if (step.verticalX !== null) return `x = ${formatQ(step.verticalX)}`;
  return 'the line at infinity';
}

/** The monic cubic x³ + c₂x² + c₁x + c₀. */
export function cubicText(c: readonly [Q, Q, Q]): string {
  return terms([[{ num: BigInt(1), den: BigInt(1) }, 'x³'], [c[0], 'x²'], [c[1], 'x'], [c[2], '']]);
}

/** A combination of two named points as text: "2P − Q", "−P", "O". */
export function comboName(a: number, b: number, names: [string, string] = ['P', 'Q']): string {
  let out = '';
  for (const [k, name] of [[a, names[0]], [b, names[1]]] as const) {
    if (k === 0) continue;
    const body = (Math.abs(k) === 1 ? '' : String(Math.abs(k))) + name;
    out += out === '' ? (k < 0 ? `−${body}` : body) : k < 0 ? ` − ${body}` : ` + ${body}`;
  }
  return out === '' ? 'O' : out;
}

/** Every digit of a fraction, for a scrolling cell. */
export function fullQ(a: Q): string {
  return formatQ(a, 1_000_000);
}

/** A labelled line of a readout, with a long value allowed to break anywhere. */
export function Row({ name, children, colour }: { name: React.ReactNode; children: React.ReactNode; colour?: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className="w-28 shrink-0 text-xs text-muted-foreground" style={colour ? { color: colour } : undefined}>
        {name}
      </span>
      <span className="min-w-0 break-all font-mono text-sm">{children}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

/** Whether a world point is inside the visible area (with a small inset). */
function inside(b: Board, p: Vec, insetPx = 6): boolean {
  const m = insetPx / b.scale;
  const v = b.visible;
  return p.x >= v.xMin + m && p.x <= v.xMax - m && p.y >= v.yMin + m && p.y <= v.yMax - m;
}

/**
 * A point on the picture, or, if it lies outside, an arrow at the edge pointing towards it with its name.
 * `hollow` draws a ring (the third point before reflection). Points at infinity are not drawn here.
 */
export function drawMarker(
  b: Board,
  p: Vec,
  options: { colour: string; name?: string; hollow?: boolean; radius?: number; dx?: number; dy?: number } ,
): void {
  const { colour, name, hollow = false, radius = 5.5 } = options;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
  const ctx = b.ctx;
  if (inside(b, p)) {
    const [sx, sy] = b.toScreen(p);
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, 2 * Math.PI);
    if (hollow) {
      ctx.fillStyle = INK.background;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = colour;
      ctx.stroke();
    } else {
      ctx.fillStyle = colour;
      ctx.fill();
    }
    ctx.restore();
    if (name) b.text(p, name, { colour, dx: options.dx ?? 9, dy: options.dy ?? -10 });
    return;
  }
  // Clamp to the edge, along the ray from the centre of the picture.
  const v = b.visible;
  const c = { x: (v.xMin + v.xMax) / 2, y: (v.yMin + v.yMax) / 2 };
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const m = 18 / b.scale;
  const tx = dx === 0 ? Infinity : (dx > 0 ? v.xMax - m - c.x : v.xMin + m - c.x) / dx;
  const ty = dy === 0 ? Infinity : (dy > 0 ? v.yMax - m - c.y : v.yMin + m - c.y) / dy;
  const t = Math.min(tx, ty);
  const edge = { x: c.x + dx * t, y: c.y + dy * t };
  const len = Math.hypot(dx, dy);
  const tip = { x: edge.x + (dx / len) * (14 / b.scale), y: edge.y + (dy / len) * (14 / b.scale) };
  b.arrow(edge, tip, colour, 2);
  if (name) {
    const [sx] = b.toScreen(edge);
    const align: CanvasTextAlign = sx > b.width * 0.66 ? 'right' : sx < b.width * 0.33 ? 'left' : 'center';
    b.text(edge, `${name} (off the picture)`, { colour, align, dx: align === 'right' ? -6 : align === 'left' ? 6 : 0, dy: dy > 0 ? 14 : -14 });
  }
}

/** An arrow up the vertical line x = c at the top edge, labelled as the point at infinity. */
export function drawInfinity(b: Board, x: number, colour: string, text = 'O, at infinity'): void {
  const v = b.visible;
  const xc = Math.min(Math.max(x, v.xMin + 20 / b.scale), v.xMax - 20 / b.scale);
  const base = { x: xc, y: v.yMax - 34 / b.scale };
  const tip = { x: xc, y: v.yMax - 6 / b.scale };
  b.arrow(base, tip, colour, 2);
  const [sx] = b.toScreen(base);
  const align: CanvasTextAlign = sx > b.width * 0.6 ? 'right' : 'left';
  b.text(base, text, { colour, align, dx: align === 'right' ? -8 : 8, dy: 4 });
}

/**
 * Draw one chord-and-tangent step for exact points A and B: the line, the third point (hollow), the
 * dashed reflection and the sum. Returns the step. Names are optional labels for the third point and sum.
 */
export function drawStep(
  b: Board,
  E: Curve,
  A: RPoint,
  B: RPoint,
  options: { colour: string; sumColour?: string; thirdName?: string; sumName?: string; width?: number; dash?: number[] },
): ChordStep {
  const step = chordThird(E, A, B);
  const { colour, width = 1.6, dash } = options;
  if (step.slope !== null && step.intercept !== null) {
    const l = toNumber(step.slope);
    const n = toNumber(step.intercept);
    if (Number.isFinite(l) && Number.isFinite(n)) b.line({ x: 0, y: n }, { x: 1, y: l + n }, { colour, width, dash });
  } else if (step.verticalX !== null) {
    const x = toNumber(step.verticalX);
    b.line({ x, y: 0 }, { x, y: 1 }, { colour, width, dash });
  }
  const third = toFloat(step.third);
  const sum = toFloat(step.sum);
  if (third && sum) {
    if (inside(b, third) || inside(b, sum)) b.segment(third, sum, { colour, width: 1.2, dash: [4, 4] });
    drawMarker(b, third, { colour, hollow: true, name: options.thirdName });
  }
  if (sum) drawMarker(b, sum, { colour: options.sumColour ?? INK.sum, name: options.sumName });
  else if (step.verticalX !== null) {
    const x = toNumber(step.verticalX);
    drawInfinity(b, x, options.sumColour ?? INK.sum, options.sumName ? `${options.sumName} = O, at infinity` : 'O, at infinity');
  }
  return step;
}

// ---------------------------------------------------------------------------
// Snapping a dragged point onto the real curve
// ---------------------------------------------------------------------------

const locusCache = new Map<string, Vec[]>();

function denseLocus(E: Curve, xMax: number): Vec[] {
  const key = `${E.a1},${E.a2},${E.a3},${E.a4},${E.a6},${xMax}`;
  let pts = locusCache.get(key);
  if (!pts) {
    pts = realLocus(E, xMax, 900).flat();
    locusCache.set(key, pts);
  }
  return pts;
}

/**
 * The point of the real curve nearest to p (within the window up to xMax): the nearest of a dense
 * sample, then moved to the exact curve above that x. A pure function of its arguments.
 */
export function snapToCurve(E: Curve, p: Vec, xMax: number): Vec {
  const pts = denseLocus(E, xMax);
  let best = pts[0];
  let bestD = Infinity;
  for (const s of pts) {
    const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  // Prefer the exact curve point above the pointer's x when it is close; otherwise above the sample's x.
  for (const x of [p.x, best.x]) {
    const ys = yValues(E, x);
    if (ys.length === 0) continue;
    const y = ys.reduce((u, v) => (Math.abs(v - p.y) < Math.abs(u - p.y) ? v : u));
    if ((x - p.x) ** 2 + (y - p.y) ** 2 <= bestD * 1.0001 + 1e-12) return { x, y };
  }
  return best;
}
