/** Reading numbers that people type: digits, spaces, commas, a leading minus of either kind, and 2^10. */
export type Parsed = { ok: true; value: bigint } | { ok: false; error: string };

export function parseWhole(text: string, { min, max }: { min: number | bigint; max: number | bigint }): Parsed {
  const s = text.replace(/[\s,_]/g, '').replace(/−/g, '-');
  if (s === '') return { ok: false, error: 'type a whole number' };
  const m = /^(-?\d{1,60})(?:\^(\d{1,3}))?$/.exec(s);
  if (!m) return { ok: false, error: 'use a whole number, such as 12 or 3^5' };
  const digits = m[1].replace('-', '').length * (m[2] ? Number(m[2]) : 1);
  if (digits > 400) return { ok: false, error: 'that number is too long' };
  const value = BigInt(m[1]) ** BigInt(m[2] ?? 1);
  if (value < BigInt(min)) return { ok: false, error: `use ${BigInt(min).toString().replace('-', '−')} or more` };
  if (value > BigInt(max)) return { ok: false, error: `use ${BigInt(max).toLocaleString('en-US')} or less` };
  return { ok: true, value };
}
