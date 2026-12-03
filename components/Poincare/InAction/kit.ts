/**
 * Shared colours and number formatting for the Geometrisation in Action demos.
 *
 * The two ideal tetrahedra keep one colour each throughout: the first (shape z) sky, the second (shape
 * w) fuchsia. The four face pairings are GLUE[0–3] (letters A–D), and the two edges of the glued
 * complex are teal (edge 1) and orange (edge 2).
 */
import type { Complex } from '@/lib/poincare/ideal';

export const TET_COLOURS = ['#38bdf8', '#e879f9'] as const;
export const EDGE_CLASS_COLOURS = ['#2dd4bf', '#fb923c'] as const;
export const PAIR_LETTERS = ['A', 'B', 'C', 'D'] as const;

const MINUS = '−';

/** A real number with a typographic minus, or "—" if it is not finite. */
export function fmt(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return s.startsWith('-') ? (Number(s) === 0 ? s.slice(1) : MINUS + s.slice(1)) : s;
}

/** a + bi with typographic minus signs, or "—". */
export function fmtComplex(z: Complex, digits = 4): string {
  if (!Number.isFinite(z[0]) || !Number.isFinite(z[1])) return '—';
  const im = Math.abs(z[1]).toFixed(digits);
  const sign = z[1] < 0 && Number(im) !== 0 ? ` ${MINUS} ` : ' + ';
  return `${fmt(z[0], digits)}${sign}${im}i`;
}

/** Degrees from radians, with a typographic minus. */
export function fmtDeg(rad: number, digits = 1): string {
  return Number.isFinite(rad) ? `${fmt((rad * 180) / Math.PI, digits)}°` : '—';
}

/** A residual in scientific form, e.g. 3.1 × 10⁻⁸. */
export function fmtSci(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(x));
  if (e >= -2 && e <= 2) return x.toFixed(Math.max(0, 3 - e));
  const m = x / 10 ** e;
  const sup: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return `${m.toFixed(1)} × 10${String(e).split('').map((c) => sup[c]).join('')}`;
}
