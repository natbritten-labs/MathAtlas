/** Number formatting for the "Measuring the World" demos. */

/** A number to `digits` decimal places with a typographic minus and no "−0", or "—" if it is not finite. */
export function fmt(x: number | null | undefined, digits = 2): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−');
}

/** A number with commas between groups of three digits, to `digits` decimal places. */
export function group(x: number | null | undefined, digits = 0): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = fmt(Math.abs(x), digits);
  const [whole, frac] = s.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const neg = x < 0 && s !== fmt(0, digits);
  return (neg ? '−' : '') + grouped + (frac ? `.${frac}` : '');
}

/** An angle in radians as degrees to `digits` places, with the degree sign. */
export function degrees(radians: number | null | undefined, digits = 2): string {
  if (radians === null || radians === undefined || !Number.isFinite(radians)) return '—';
  return `${fmt((radians * 180) / Math.PI, digits)}°`;
}
