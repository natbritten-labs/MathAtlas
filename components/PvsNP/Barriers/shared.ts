/** Helpers shared by the Barriers demos. */

/** The number `index` as a binary string of the given length, most significant bit first. */
export function bits(index: number, length: number): string {
  return index.toString(2).padStart(length, '0');
}

/** A whole number with thousands separators. */
export function count(value: number): string {
  return value.toLocaleString('en-GB');
}
