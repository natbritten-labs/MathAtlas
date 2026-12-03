'use client';

import { type Vec, add, length, midpoint, perp, scale, unit, vec } from '@/lib/geometry/core';
import type { Board } from '../shared/board';
import { INK } from '../shared/canvas';
import { num } from './shared';

/** Colours and drawing for the Arrows demo: a in indigo, b in fuchsia, results in their own colours. */

export const VA = '#818cf8';
export const VB = '#e879f9';
export const VSUM = INK.result;
export const VDIFF = '#fb923c';

export const ORIGIN = vec(0, 0);
export const vecText = (v: Vec) => `(${num(v.x)}, ${num(v.y)})`;

/** An arrow from `from` along v, named beside its middle on the side away from `away` (or to its left). */
export function drawVector(b: Board, from: Vec, v: Vec, colour: string, name?: string, options: { width?: number; dash?: boolean; side?: 1 | -1 } = {}) {
  const to = add(from, v);
  if (length(v) < 1e-9) {
    b.point(from, colour, 4);
    return;
  }
  if (options.dash) {
    b.segment(from, to, { colour, width: options.width ?? 1.5, dash: [6, 5] });
    // A small head so the direction still reads.
    const u = unit(v)!;
    const back = Math.min(0.35, length(v) / 3);
    b.arrow(add(to, scale(u, -back)), to, colour, options.width ?? 1.5);
  } else {
    b.arrow(from, to, colour, options.width ?? 2.5);
  }
  if (name) {
    const n = unit(perp(v))!;
    const at = add(midpoint(from, to), scale(n, (options.side ?? 1) * (14 / b.scale)));
    b.text(at, name, { colour, align: 'center', dy: 4, font: 'italic bold 14px ui-sans-serif, system-ui, sans-serif' });
  }
}
