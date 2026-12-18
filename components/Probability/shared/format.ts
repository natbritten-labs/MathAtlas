/** Number formatting shared by the Probability demos. */

/** A share as a percentage with `digits` decimals. */
export function pct(x: number, digits = 1): string {
  return Number.isFinite(x) ? `${(100 * x).toFixed(digits)}%` : '—';
}

/** A number with fixed decimals, or a dash when it is not finite. */
export function fix(x: number, digits = 3): string {
  return Number.isFinite(x) ? x.toFixed(digits) : '—';
}

/** An integer with thousands separators. */
export function int(x: number): string {
  return Number.isFinite(x) ? Math.round(x).toLocaleString('en-US') : '—';
}

/** "1 in N" for a small probability. */
export function oneIn(p: number): string {
  if (!(p > 0)) return 'never';
  const n = 1 / p;
  if (n < 10) return `1 in ${n.toFixed(1)}`;
  if (n < 1e6) return `1 in ${int(n)}`;
  if (n < 1e9) return `1 in ${+(n / 1e6).toFixed(1)} million`;
  if (n < 1e12) return `1 in ${+(n / 1e9).toFixed(1)} billion`;
  return `1 in ${n.toExponential(1)}`;
}

/** Plural helper: "1 flip", "2 flips". */
export function count(n: number, word: string, plural = `${word}s`): string {
  return `${int(n)} ${n === 1 ? word : plural}`;
}
