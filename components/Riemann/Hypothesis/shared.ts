/** A tick label for a logarithmic axis: the power of ten with exponent v, written for `label` and `drawAxes`. */
export function powerOfTen(v: number): string {
  if (v === 0) return '1';
  if (v === 1) return '10';
  return `10^${v < 0 ? '−' : ''}${Math.abs(v)}`;
}
