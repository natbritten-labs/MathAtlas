/** A whole number with thin spaces between groups of three digits (commas would clash with base-60 digits). */
export function group(value: number): string {
  const digits = String(Math.round(Math.abs(value)));
  const grouped = digits.length > 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : digits;
  return (value < 0 ? '−' : '') + grouped;
}
