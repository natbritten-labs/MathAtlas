/**
 * Map colours and small drawing helpers for the Economic Geography demos.
 * Economic quantities keep the shared ECON palette; places get their own
 * colours here, the same in every lesson: land uses from lush to dry,
 * two regions in teal and pink, vendors and towns in distinct bright hues.
 */

export const SMALL_FONT = '11px ui-sans-serif, system-ui, sans-serif';
export const TINY_FONT = '10px ui-sans-serif, system-ui, sans-serif';

/** Von Thünen land uses, in ring order, and the wilderness beyond. */
export const LAND = ['#a3e635', '#16a34a', '#facc15', '#d6a26b'] as const;
export const WILD = '#141428';
export const RIVER = '#38bdf8';
export const TOWN = '#f8fafc';

/** The two regions of the core–periphery model. */
export const REGION = ['#2dd4bf', '#f472b6'] as const;
export const FARMER = 'rgba(163, 230, 53, 0.75)';

/** Vendors on Hotelling's beach and towns on a map. */
export const VENDOR = ['#38bdf8', '#fb7185', '#a3e635', '#fbbf24', '#c084fc', '#fb923c'] as const;

/** A hex colour (#rrggbb) at the given opacity. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Linear interpolation between two hex colours, as rgb(). */
export function mix(a: string, b: string, t: number): string {
  const p = parseInt(a.slice(1), 16);
  const q = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((p >> s) & 255) + (((q >> s) & 255) - ((p >> s) & 255)) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

/** A distinct hue for the i-th of many towns (golden-angle spacing). */
export function townHue(i: number, lightness = 60, alpha = 1): string {
  return `hsla(${(i * 137.508) % 360}, 70%, ${lightness}%, ${alpha})`;
}

/** A number to a fixed number of decimals, dropping trailing zeros, with a true minus sign. */
export function num(v: number, digits = 1): string {
  const s = v.toFixed(digits);
  return (s.includes('.') ? s.replace(/\.?0+$/, '') : s).replace('-', '−');
}

/** Whole dollars with thousands separators. */
export function dollars(v: number): string {
  return `${v < -0.5 ? '−' : ''}$${Math.round(Math.abs(v)).toLocaleString('en-US')}`;
}

/** Move `current` toward `target` by an exponential ease with time constant `tau` seconds. */
export function ease(current: number, target: number, dt: number, tau = 0.18): number {
  const next = current + (target - current) * (1 - Math.exp(-dt / tau));
  return Math.abs(next - target) < 1e-4 ? target : next;
}
