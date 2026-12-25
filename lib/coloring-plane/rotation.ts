/**
 * Points of a circle of circumference 1, where x may not match x + √2 (going round as often as needed). A small
 * cousin of the example of Shelah and Soifer (2003), in which the axioms decide the number of colors.
 */
export const TURN = Math.SQRT2 - 1;
const frac = (x: number): number => x - Math.floor(x);

/** Alternate two colors on `arcs` equal arcs (an even number). */
export const arcColor = (x: number, arcs: number): number => Math.floor(frac(x) * arcs) % 2;

/** The exact share of points whose color matches the color one turn further on. */
export function matchShare(arcs: number): number {
  // Shifting by d arcs-lengths, d = whole + part, a point meets color parity whole or whole + 1.
  const shift = TURN * arcs;
  const whole = Math.floor(shift);
  const part = shift - whole;
  return whole % 2 === 0 ? 1 - part : part;
}

/** The even number of arcs, up to `limit`, whose share of matches is smallest. */
export function bestArcs(limit: number): number {
  let best = 2;
  for (let n = 2; n <= limit; n += 2) if (matchShare(n) < matchShare(best)) best = n;
  return best;
}

/** The first `count` stops of the walk from `start`, colored alternately. */
export const orbit = (start: number, count: number): { at: number; color: number }[] => Array.from({ length: count }, (_, i) => ({ at: frac(start + i * TURN), color: i % 2 }));
