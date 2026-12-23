/** Number formatting for the page: a true minus sign, thousands separators, and long numbers shortened in the middle. */
export function num(v: number | bigint): string {
  return v.toLocaleString('en-US').replace('-', '−');
}

/** Whole numbers with more than `keep` digits become “1234567…7654321 (120 digits)”. */
export function shortBig(v: bigint, keep = 24): string {
  const s = (v < BigInt(0) ? -v : v).toString();
  const sign = v < BigInt(0) ? '−' : '';
  if (s.length <= keep) return sign + BigInt(s).toLocaleString('en-US');
  const k = Math.floor(keep / 2) - 1;
  return `${sign}${s.slice(0, k)}…${s.slice(-k)} (${s.length} digits)`;
}

export function percent(v: number, places = 1): string {
  return `${(100 * v).toFixed(places)}%`;
}

/** “1st”, “22nd”, “13th”. */
export function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${num(n)}${suffix}`;
}

/** “square”, “cube”, “23rd power”. */
export function powerName(n: number): string {
  return n === 2 ? 'square' : n === 3 ? 'cube' : `${ordinal(n)} power`;
}
