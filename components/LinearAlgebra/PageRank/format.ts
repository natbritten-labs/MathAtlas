import { fmt } from '@/lib/linear-algebra/dense';

const SUPER: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** A small positive number for display: 0.0123 as written, 3.2e-11 as "3.2 × 10⁻¹¹". */
export function small(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  if (Math.abs(x) >= 10 ** -digits) return fmt(x, digits);
  const [mantissa, exponent] = x.toExponential(1).split('e');
  const power = String(Number(exponent))
    .split('')
    .map((c) => SUPER[c] ?? c)
    .join('');
  return `${mantissa.replace('-', '−')} × 10${power}`;
}
