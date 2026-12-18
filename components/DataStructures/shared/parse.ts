/** Parse a whole number from a text field, within limits; null if it is not one. */
export function parseWhole(text: string, lo: number, hi: number): number | null {
  if (!/^\s*-?\d{1,9}\s*$/.test(text)) return null;
  const v = Number(text);
  return v >= lo && v <= hi ? v : null;
}
