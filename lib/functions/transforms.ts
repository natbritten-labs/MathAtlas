import type { Fn, Point } from './formula';
import { plus, show } from './format';

/**
 * Moving graphs around. Every combination of shifts, stretches and flips along the axes turns
 * y = f(x) into y = a·f(b(x − h)) + k, with a and b not zero, so a transformation is those four
 * numbers: each step, composition and inverse works on them exactly.
 */
export interface Transform {
  a: number;
  b: number;
  h: number;
  k: number;
}

export const IDENTITY: Transform = { a: 1, b: 1, h: 0, k: 0 };

/** The transformed function. */
export const transformed = (f: Fn, t: Transform): Fn => (x) => t.a * f(t.b * (x - t.h)) + t.k;

/** Where a point (u, f(u)) of the original graph lands. */
export const movePoint = ([u, v]: Point, t: Transform): Point => [u / t.b + t.h, t.a * v + t.k];

/** One transformation after another: first `s`, then `t`. */
export const andThen = (s: Transform, t: Transform): Transform => ({
  a: s.a * t.a,
  b: s.b * t.b,
  h: s.h / t.b + t.h,
  k: t.a * s.k + t.k,
});

/** The transformation that undoes `t`. */
export const undo = (t: Transform): Transform => ({ a: 1 / t.a, b: 1 / t.b, h: -t.b * t.h, k: -t.k / t.a });

export type StepKind = 'right' | 'up' | 'wide' | 'tall' | 'flipX' | 'flipY';

export interface Step {
  kind: StepKind;
  /** The distance or stretch factor; unused for flips. */
  by: number;
}

/** A single step as a transformation. "wide 2" doubles widths, which puts ½ inside the brackets. */
export function stepTransform({ kind, by }: Step): Transform {
  switch (kind) {
    case 'right':
      return { ...IDENTITY, h: by };
    case 'up':
      return { ...IDENTITY, k: by };
    case 'wide':
      return { ...IDENTITY, b: 1 / by };
    case 'tall':
      return { ...IDENTITY, a: by };
    case 'flipX':
      return { ...IDENTITY, b: -1 };
    case 'flipY':
      return { ...IDENTITY, a: -1 };
  }
}

/** Carry out steps in order. */
export const applySteps = (steps: readonly Step[]): Transform => steps.reduce((t, s) => andThen(t, stepTransform(s)), IDENTITY);

/** "y = 2f(x − 3) + 1" for a transformation. */
export function transformText({ a, b, h, k }: Transform, name = 'f'): string {
  const inner = `x${plus(-h, 3)}`;
  const inside = b === 1 ? inner : h === 0 ? `${b === -1 ? '−' : show(b, 3)}x` : `${b === -1 ? '−' : show(b, 3)}(${inner})`;
  const head = a === 1 ? '' : a === -1 ? '−' : show(a, 3);
  return `${head}${name}(${inside})${plus(k, 3)}`;
}

/** What the transformation does, in words, in an order that gives the right answer. */
export function describeTransform({ a, b, h, k }: Transform): string[] {
  const out: string[] = [];
  const times3 = (v: number) => show(v, 3);
  if (b < 0) out.push('flip left to right');
  if (Math.abs(b) > 1) out.push(`squash to ${times3(1 / Math.abs(b))} of the width`);
  if (Math.abs(b) < 1) out.push(`stretch to ${times3(1 / Math.abs(b))} times the width`);
  if (a < 0) out.push('flip upside down');
  if (Math.abs(a) > 1) out.push(`stretch to ${times3(Math.abs(a))} times the height`);
  if (Math.abs(a) < 1) out.push(`squash to ${times3(Math.abs(a))} of the height`);
  if (h !== 0) out.push(`move ${times3(Math.abs(h))} ${h > 0 ? 'right' : 'left'}`);
  if (k !== 0) out.push(`move ${times3(Math.abs(k))} ${k > 0 ? 'up' : 'down'}`);
  return out;
}
