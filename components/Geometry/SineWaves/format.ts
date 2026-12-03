import { fixed } from '@/components/QFT/Vacuum/plot';
import { toDegrees } from '@/lib/geometry/core';
import { formatPiMultiple } from '@/lib/geometry/trig';

/** Small formatting helpers shared by the sine-wave demos. */

/** "x − 0.79", "x + 1.20" or "x", with a typographic minus. */
export function shiftText(variable: string, c: number, decimals: number): string {
  const text = fixed(Math.abs(c), decimals);
  if (Number(text) === 0) return variable;
  return `${variable} ${c > 0 ? '−' : '+'} ${text}`;
}

/** " + 1.0", " − 0.5" or "" for a constant added at the end. */
export function plusText(d: number, decimals: number): string {
  const text = fixed(Math.abs(d), decimals);
  if (Number(text) === 0) return '';
  return ` ${d > 0 ? '+' : '−'} ${text}`;
}

/** An angle in radians as "π/2" when it is a nice multiple of π, otherwise to two decimals. */
export function radiansText(radians: number): string {
  return formatPiMultiple(radians) ?? fixed(radians, 2);
}

/** An x value in the chosen unit: radians ("1.57" or "π/2") or degrees ("90.0°"). */
export function xText(radians: number, unit: 'rad' | 'deg'): string {
  return unit === 'rad' ? radiansText(radians) : `${fixed(toDegrees(radians), 1)}°`;
}
