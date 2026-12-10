import { type Laurent, format } from '@/lib/knots/poly';

/** V(t) written out, e.g. "−t⁴ + t³ + t". */
export const formatJones = (p: Laurent) => format(p, 't');

/** A two-component link's Jones polynomial in t^½, written with √t. */
export const formatJonesHalf = (p: Laurent) => format(p, 't', { half: true });

/** "+1" / "−1" style signed integers with a real minus sign. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** A number with a real minus sign. */
export const minus = (n: number | string) => String(n).replace(/^-/, '−');

/** Unknotting number or four-genus from the table: a value, or a range "[a, b]". */
export const rangeText = (v: number | [number, number]) => (Array.isArray(v) ? `${v[0]}–${v[1]}` : String(v));
