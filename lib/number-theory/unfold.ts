/** Reading a number typed as text and unfolding it into a continued fraction, exactly. */
import { cfOfInterval, cfOfRational } from '@/lib/diophantine/cf';
import { NUMBERS, numberValue, type NumberId } from '@/lib/diophantine/numbers';
import { decimalString, pow10, type Interval } from '@/lib/diophantine/real';
import { isqrtB } from './big';

const ONE = BigInt(1);
/** Decimals worked to for numbers that never end. */
export const DIGITS = 200;

export interface Unfolded {
  /** Partial quotients; all are certain. */
  terms: bigint[];
  /** The whole expansion, because the number is a fraction. */
  ends: boolean;
  value: Interval;
  /** The number to some twenty decimals. */
  text: string;
}

const NAMED: Record<string, NumberId> = { pi: 'pi', 'π': 'pi', e: 'e', phi: 'phi', 'φ': 'phi', golden: 'phi' };

/** Accepts pi, e, phi, sqrt(7) or √7, a fraction such as 415/93, and decimals. */
export function unfold(typed: string): Unfolded | { error: string } {
  const s = typed.trim().toLowerCase().replace(/\s+/g, '').replace(/−/g, '-');
  const scale = pow10(DIGITS);
  if (NAMED[s]) {
    const value = numberValue(NUMBERS[NAMED[s]].id, DIGITS);
    return { terms: cfOfInterval(value, 60), ends: false, value, text: decimalString(value, 20) };
  }
  const root = s.match(/^(?:√|sqrt)\(?(\d{1,18})\)?$/);
  if (root) {
    const n = BigInt(root[1]);
    const whole = isqrtB(n);
    if (whole * whole === n) return rational(whole, ONE);
    const lo = isqrtB(n * scale * scale);
    const value = { lo, hi: lo + ONE, scale };
    return { terms: cfOfInterval(value, 60), ends: false, value, text: decimalString(value, 20) };
  }
  const ratio = s.match(/^(\d{1,18})(?:\/(\d{1,18}))?$/);
  if (ratio) {
    const q = BigInt(ratio[2] ?? 1);
    return q ? rational(BigInt(ratio[1]), q) : { error: 'nothing can be divided by 0' };
  }
  const decimal = s.match(/^(\d{0,12})\.(\d{1,18})$/);
  if (decimal) return rational(BigInt(decimal[1] + decimal[2]), pow10(decimal[2].length));
  return { error: 'try pi, e, phi, sqrt(7), 415/93 or 3.14159' };
}

function rational(p: bigint, q: bigint): Unfolded {
  const scale = pow10(DIGITS);
  const lo = (p * scale) / q;
  const exact = lo * q === p * scale;
  const value = { lo, hi: exact ? lo : lo + ONE, scale };
  return { terms: cfOfRational(p, q), ends: true, value, text: decimalString(value, 20).replace(/\.?0+$/, '') };
}


/** For each cycle length c, the best whole number of extra counts and how far out it is after one cycle. */
export function misses(rate: number, most: number): { c: number; l: number; miss: number; record: boolean }[] {
  let best = Infinity;
  return Array.from({ length: most }, (_, i) => {
    const c = i + 1;
    const l = Math.round(rate * c);
    const miss = l - rate * c;
    const record = Math.abs(miss) < best;
    if (record) best = Math.abs(miss);
    return { c, l, miss, record };
  });
}
