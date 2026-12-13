/**
 * Reading a whole number typed by the reader, as a BigInt, with a clear message for anything else.
 * Spaces, commas and underscores between digits are ignored, so 1,000,000 and 1 000 000 both work.
 */

export type NaturalResult = { ok: true; value: bigint } | { ok: false; error: string };

export function parseNatural(text: string, { min = 0, maxDigits = 300 }: { min?: number; maxDigits?: number } = {}): NaturalResult {
  const cleaned = text.trim().replace(/[\s,_]/g, '');
  if (!cleaned) return { ok: false, error: 'type a whole number' };
  if (/^[-−]/.test(cleaned)) return { ok: false, error: `use a whole number of at least ${min}` };
  if (!/^\d+$/.test(cleaned)) return { ok: false, error: 'use digits only, with no decimal point, letters or symbols' };
  const digits = cleaned.replace(/^0+(?=\d)/, '');
  if (digits.length > maxDigits) return { ok: false, error: `numbers are limited to ${maxDigits} digits here` };
  const value = BigInt(digits);
  if (value < BigInt(min)) return { ok: false, error: `use a whole number of at least ${min}` };
  return { ok: true, value };
}
