/**
 * Shared bits for the Frey curve demos: the triples offered in the pickers, and parsing a typed number.
 */
import { RECORD_TRIPLES } from '@/lib/abc/records';

export interface TripleChoice {
  id: string;
  label: string;
  a: bigint;
  b: bigint;
}

const n = (x: number) => BigInt(x);

export const TRIPLE_CHOICES: readonly TripleChoice[] = [
  { id: '1+8', label: '1 + 8 = 9', a: n(1), b: n(8) },
  { id: '5+27', label: '5 + 27 = 32', a: n(5), b: n(27) },
  { id: '31+32', label: '31 + 32 = 63', a: n(31), b: n(32) },
  { id: '3+125', label: '3 + 125 = 128', a: n(3), b: n(125) },
  ...RECORD_TRIPLES.slice(0, 4).map((r) => ({
    id: `record-${r.rank}`,
    label: `record #${r.rank} (q ≈ ${r.publishedQuality.toFixed(4)})`,
    a: r.a,
    b: r.b,
  })),
];

/** Parse a positive whole number typed by the reader, up to `maxDigits` digits; null if invalid. */
export function parsePositive(text: string, maxDigits = 30): bigint | null {
  const t = text.replace(/[\s,_ ]/g, '');
  if (!/^\d+$/.test(t) || t.length > maxDigits) return null;
  const v = BigInt(t);
  return v > BigInt(0) ? v : null;
}
