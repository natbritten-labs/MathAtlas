/**
 * Formatting for numbers that cannot be represented.
 *
 * 4^1000 is about 10^602, which overflows a double the moment you try to write
 * it down. Every bound on this page is therefore carried as a base-10 logarithm
 * from the start, and only turned into text at the last moment.
 */

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Unicode superscript for an integer, for use inside SVG text. */
export function superscript(value: number): string {
  const sign = value < 0 ? '⁻' : '';
  return (
    sign +
    String(Math.abs(Math.round(value)))
      .split('')
      .map((c) => SUPERSCRIPTS[Number(c)])
      .join('')
  );
}

/**
 * Render a quantity given by its base-10 logarithm. Small values come out as
 * ordinary numbers; large ones as a mantissa times a power of ten.
 */
export function fromLog10(log10Value: number, digits = 2): string {
  if (!Number.isFinite(log10Value)) return '—';
  if (log10Value < 6) {
    const value = 10 ** log10Value;
    return value < 1000
      ? value.toFixed(value < 10 ? 1 : 0)
      : Math.round(value).toLocaleString();
  }
  const exponent = Math.floor(log10Value);
  const mantissa = 10 ** (log10Value - exponent);
  return `${mantissa.toFixed(digits)} × 10${superscript(exponent)}`;
}
