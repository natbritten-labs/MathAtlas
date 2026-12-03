'use client';

import type { Kind } from '@/lib/thermo/quantum-gases';
import { sig } from '@/components/QFT/Vacuum/plot';
import { INK, label } from '../shared/canvas';
import { SMALL } from '../SecondLaw/shared';

/** Small pieces shared by the three "Quantum Gases" demos. */

/** What counts as one state; the colours say only which is which. */
export const KIND_INK: Record<Kind, string> = { labelled: INK.other, bosons: INK.work, fermions: INK.cold };
export const KIND_NAME: Record<Kind, string> = { labelled: 'Labelled', bosons: 'Bosons', fermions: 'Fermions' };
export const KINDS: readonly Kind[] = ['labelled', 'bosons', 'fermions'];

const SCALES: [number, string][] = [
  [1e9, 'G'],
  [1e6, 'M'],
  [1e3, 'k'],
  [1, ''],
  [1e-3, 'm'],
  [1e-6, 'µ'],
  [1e-9, 'n'],
  [1e-12, 'p'],
];

/** A quantity with the metric prefix that suits its size. */
export function metric(value: number, unit: string, digits = 3): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return `0 ${unit}`;
  const size = Math.abs(value);
  const [scale, prefix] = SCALES.find(([s]) => size >= s * 0.9995) ?? SCALES[SCALES.length - 1];
  return `${sig(value / scale, digits)} ${prefix}${unit}`;
}

/** Kelvin, without prefixes above one kelvin. */
export const kelvin = (T: number, digits = 3): string => (T >= 1 ? `${sig(T, digits)} K` : metric(T, 'K', digits));

/** Colour strings with an opacity. */
export const rgba = ([r, g, b]: readonly number[], a = 1): string => `rgba(${r}, ${g}, ${b}, ${a})`;

/** A short heading along the top of a picture. */
export function heading(ctx: CanvasRenderingContext2D, text: string, x: number, colour: string = INK.dim): void {
  label(ctx, text, x, 12, colour, 'center', SMALL);
}
