/** Formatting helpers shared by the Hardness of Approximation demos. */

export const grouped = (n: number): string => Math.round(n).toLocaleString('en-US');

/** A ratio such as 1.34 ×. */
export const times = (ratio: number): string => `${ratio.toFixed(ratio >= 10 ? 1 : 2)} ×`;

/** A fraction of a whole as a percentage with one decimal. */
export const percent = (fraction: number): string => `${(100 * fraction).toFixed(1)}%`;

/** The six bits of a cell index, most significant first. */
export const bitString = (x: number, n: number): string => x.toString(2).padStart(n, '0');

/** A subset of the input bits as the XOR it stands for: "x_1 ⊕ x_4", or "0" for the empty subset. */
export function xorLabel(subset: number, n: number): string {
  const terms: string[] = [];
  for (let i = 0; i < n; i++) if (subset & (1 << (n - 1 - i))) terms.push(`x_${i + 1}`);
  return terms.length ? terms.join(' ⊕ ') : '0';
}
