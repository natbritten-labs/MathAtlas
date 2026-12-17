/**
 * A number for display, with a true minus sign (U+2212) instead of a hyphen, as in the prose.
 * Assembly source keeps the hyphen, because that is what the assembler reads.
 */
export const num = (v: number | bigint): string => (v < 0 ? `−${(-v).toString()}` : v.toString());

/** The same with thousands separators: −25,536. */
export const grouped = (v: number): string => v.toLocaleString('en-US').replace('-', '−');
