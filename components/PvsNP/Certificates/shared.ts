import type { GraphInstance } from '@/lib/pnp/certificates';

/** A whole number with thousands separators. */
export function count(n: number): string {
  return n.toLocaleString('en-GB');
}

/**
 * A big integer for a readout: digits with separators while they fit, and
 * "1.52 × 10^9" (which the demo components typeset) beyond that.
 */
export function formatBig(x: bigint, maxDigits = 13): string {
  const s = x.toString();
  if (s.length <= maxDigits) return s.replace(/\B(?=(\d{3})+$)/g, ',');
  return `${s[0]}.${s.slice(1, 3)} × 10^${s.length - 1}`;
}

/** Digits in groups of three, for showing a long number in full. */
export function grouped(x: bigint): string {
  return x.toString().replace(/\B(?=(\d{3})+$)/g, ',');
}

/** Size of the square the graphs are drawn in (SVG user units). */
export const GRAPH_BOX = { width: 360, height: 300 };

function ring(n: number, radius: number, offset = 0): Array<[number, number]> {
  const cx = GRAPH_BOX.width / 2;
  const cy = GRAPH_BOX.height / 2;
  return Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * (i + offset)) / n;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)] as [number, number];
  });
}

/** Where to draw each vertex. */
export function graphLayout(layout: GraphInstance['layout'], n: number): Array<[number, number]> {
  if (layout === 'petersen') return [...ring(5, 124), ...ring(5, 58)];
  if (layout === 'grotzsch') return [...ring(5, 126), ...ring(5, 62), [GRAPH_BOX.width / 2, GRAPH_BOX.height / 2]];
  return ring(n, 122);
}
