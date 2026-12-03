/** Small display helpers shared by the cubic-law demos. */

/** A number with a real minus sign: −1, 0, 2. */
export function formatSigned(v: number): string {
  return v < 0 ? `−${Math.abs(v)}` : String(v);
}

/** 1228 → "1,228". */
export function formatCount(v: number): string {
  return v.toLocaleString('en-US');
}
