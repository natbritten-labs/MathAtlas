/** Small formatting helpers shared by the Sha demos. */

/** A whole number with thin-space thousands groups and a real minus sign. */
export function fmtInt(n: number | bigint): string {
  const s = (typeof n === 'bigint' ? (n < BigInt(0) ? -n : n) : Math.abs(n)).toString();
  const neg = typeof n === 'bigint' ? n < BigInt(0) : n < 0;
  const grouped = s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s;
  return (neg ? '−' : '') + grouped;
}

/** ℝ for the real place, the prime otherwise. */
export function PLACE_LABEL(place: 'R' | number): string {
  return place === 'R' ? 'ℝ' : String(place);
}

const SUPERSCRIPT: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** "1.2 × 10⁻³" for a positive number; "—" if it is not finite. */
export function sci(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const [mant, exp] = x.toExponential(digits).split('e');
  const e = String(Number(exp))
    .split('')
    .map((c) => SUPERSCRIPT[c] ?? c)
    .join('');
  return `${mant.replace('-', '−')} × 10${e}`;
}
