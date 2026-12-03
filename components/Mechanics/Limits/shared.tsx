'use client';

import React from 'react';
import { OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { LIGHT, YEAR, betaFromMomentum, shortOfLight } from '@/lib/mechanics/limits';
import { INK, type makePlot } from '../shared/canvas';
import { line } from '../Action/shared';

/**
 * Small pieces shared by the three "Where Classical Mechanics Ends" demos.
 * Throughout the lesson Newton's answer is lime and dashed, and what the newer
 * theory says (and experiment finds) is solid.
 */

type Plot = ReturnType<typeof makePlot>;

export const NEWTON = INK.other;
export const LINK = 'text-primary underline underline-offset-2';

/** The panel switch at the top of a demo. */
export function PanelTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="border-b p-4">
      <OptionGroup options={options} value={value} onValueChange={onChange} aria-label="Panel" />
    </div>
  );
}

/** A power of ten as a canvas or MathText label. */
export const power = (exponent: number) => `10^{${exponent < 0 ? '−' : ''}${Math.abs(Math.round(exponent))}}`;

/** A fractional error in words a reader can compare: a percentage while that is readable. */
export function errorText(fraction: number): string {
  if (fraction >= 0.9995) return `${fixed(fraction * 100, 3)}%`;
  if (fraction >= 0.0005) return `${sig(fraction * 100, 3)}%`;
  return sig(fraction, 2);
}

/** A speed given by x = γv/c: metres a second while slow, a fraction of c while fast. */
export function speedText(x: number): string {
  const beta = betaFromMomentum(x);
  const v = beta * LIGHT;
  if (v < 1000) return `${sig(v, 3)} m/s`;
  if (beta < 0.01) return `${sig(v / 1000, 3)} km/s`;
  const short = shortOfLight(x);
  if (short > 1e-3) return `${fixed(beta, 4)} c`;
  const digits = Math.min(14, Math.ceil(-Math.log10(short)) + 2);
  return `${beta.toFixed(digits)} c`;
}

/** A length of time, from far below a second to far beyond the age of the universe. */
export function timeText(seconds: number): string {
  if (!Number.isFinite(seconds)) return 'never';
  if (seconds < 0.01) return `${sig(seconds, 2)} s`;
  if (seconds < 120) return `${sig(seconds, 3)} s`;
  if (seconds < 7200) return `${sig(seconds / 60, 2)} minutes`;
  if (seconds < 2 * 86_400) return `${sig(seconds / 3600, 2)} hours`;
  if (seconds < YEAR) return `${sig(seconds / 86_400, 2)} days`;
  return `${sig(seconds / YEAR, 2)} years`;
}

/** A length with the unit that suits it. */
export function lengthText(metres: number): string {
  const units: [number, string][] = [
    [1e3, 'km'],
    [1, 'm'],
    [1e-2, 'cm'],
    [1e-3, 'mm'],
    [1e-6, 'µm'],
    [1e-9, 'nm'],
    [1e-12, 'pm'],
    [1e-15, 'fm'],
  ];
  for (const [size, unit] of units) {
    if (metres >= size && metres < 1e7) return `${sig(metres / size, 3)} ${unit}`;
  }
  return `${sig(metres, 3)} m`;
}

/** A vertical line across a plot at x. */
export function verticalAt(ctx: CanvasRenderingContext2D, plot: Plot, x: number, colour: string, dash: number[] = [4, 4], width = 1.25): void {
  const px = plot.x(x);
  if (px < plot.left - 0.5 || px > plot.left + plot.width + 0.5) return;
  line(ctx, px, plot.top, px, plot.top + plot.height, colour, width, dash);
}

/** A horizontal line across a plot at y. */
export function horizontalAt(ctx: CanvasRenderingContext2D, plot: Plot, y: number, colour: string, dash: number[] = [4, 4], width = 1.25): void {
  const py = plot.y(y);
  if (py < plot.top - 0.5 || py > plot.top + plot.height + 0.5) return;
  line(ctx, plot.left, py, plot.left + plot.width, py, colour, width, dash);
}
