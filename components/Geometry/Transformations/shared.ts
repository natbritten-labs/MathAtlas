'use client';

import { type Affine, type Isometry, type Vec, apply, vec } from '@/lib/geometry/core';
import type { Board, View } from '../shared/board';
import { INK } from '../shared/canvas';

/** Small pieces shared by the three "Transformations and Symmetry" demos. */

/** A view shrunk by `fraction` of its size on each side: where handles may go. */
export function inset(view: View, fraction = 0.06): View {
  const dx = (view.xMax - view.xMin) * fraction;
  const dy = (view.yMax - view.yMin) * fraction;
  return { xMin: view.xMin + dx, xMax: view.xMax - dx, yMin: view.yMin + dy, yMax: view.yMax - dy };
}

/** A point clamped into a rectangle. */
export function clampTo(p: Vec, r: View): Vec {
  return { x: Math.max(r.xMin, Math.min(r.xMax, p.x)), y: Math.max(r.yMin, Math.min(r.yMax, p.y)) };
}

/** A number to `digits` decimal places with a typographic minus, or "—" if it is not finite. */
export function fmt(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−');
}

/** An angle in radians as degrees in [0, 360), so that a turn that rounds to 360° shows as 0°. */
export function fmtTurn(radians: number, digits = 2): string {
  if (!Number.isFinite(radians)) return '—';
  let d = ((radians * 180) / Math.PI) % 360;
  if (d < 0) d += 360;
  const s = d.toFixed(digits);
  return `${Number(s) >= 360 ? (0).toFixed(digits) : s}°`;
}

/**
 * The letter F as a polygon, 1.4 wide and 2.1 tall, foot at the origin: it has
 * no symmetry at all, so every turn and flip of it shows.
 */
const LETTER_F: Vec[] = [
  vec(0, 0),
  vec(0.5, 0),
  vec(0.5, 0.8),
  vec(1.1, 0.8),
  vec(1.1, 1.3),
  vec(0.5, 1.3),
  vec(0.5, 1.6),
  vec(1.4, 1.6),
  vec(1.4, 2.1),
  vec(0, 2.1),
];

/** The F moved so that its foot is at `at`. */
export const placeF = (at: Vec): Vec[] => LETTER_F.map((p) => vec(p.x + at.x, p.y + at.y));

/** The corner of the F used to show where points go: the top of its upright, and the end of its top arm. */
export const F_MARK = 9;
export const F_SIDE: [number, number] = [8, 9];

/** Draw an F (or its image) with its marked corner as a dot, so a flip and a turn can be told apart. */
export function drawF(b: Board, pts: readonly Vec[], options: { colour: string; fill: string; width?: number; dash?: number[]; mark?: boolean }) {
  b.polygon(pts, { colour: options.colour, fill: options.fill, width: options.width ?? 2, dash: options.dash });
  if (options.mark !== false) b.point(pts[F_MARK], INK.sine, 4);
}

export const mapAll = (m: Affine, pts: readonly Vec[]): Vec[] => pts.map((p) => apply(m, p));

/** The everyday name of an isometry. */
export function kindName(iso: Isometry | null): string {
  if (!iso) return '—';
  switch (iso.kind) {
    case 'identity':
      return 'no motion';
    case 'translation':
      return 'translation';
    case 'rotation':
      return 'rotation';
    case 'reflection':
      return 'reflection';
    case 'glide':
      return 'glide reflection';
  }
}

/** Which points stay put. */
export function fixedPoints(iso: Isometry | null): string {
  if (!iso) return '—';
  switch (iso.kind) {
    case 'identity':
      return 'every point';
    case 'translation':
    case 'glide':
      return 'none';
    case 'rotation':
      return 'one: the centre';
    case 'reflection':
      return 'a line: the mirror';
  }
}

/** True for the motions that keep clockwise clockwise. */
export const keepsOrientation = (iso: Isometry | null): boolean | null =>
  iso ? iso.kind === 'identity' || iso.kind === 'translation' || iso.kind === 'rotation' : null;

/** Rgba of the image colour at a given opacity, for fading chains of images. */
export const otherAt = (alpha: number) => `rgba(163, 230, 53, ${alpha})`;
