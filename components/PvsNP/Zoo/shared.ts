import type { PairLayout } from '@/lib/pnp/zoo';

/** Colours for the classes of a colour refinement: slate for "all alike", then a dozen that stay apart on a dark ground. */
export const CLASS_COLOURS = [
  '#94a3b8', '#60a5fa', '#f87171', '#4ade80', '#facc15', '#c084fc', '#fb923c',
  '#2dd4bf', '#f472b6', '#a3e635', '#e2e8f0', '#818cf8', '#fda4af',
];

/** Side of the square each graph is drawn in (SVG user units). */
export const GRAPH_SIZE = 220;

function ring(n: number, radius: number, cx = GRAPH_SIZE / 2, cy = GRAPH_SIZE / 2, turn = 0): Array<[number, number]> {
  return Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI / 2 + turn + (2 * Math.PI * i) / n;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)] as [number, number];
  });
}

/** Where to draw each vertex to begin with; the reader can drag them anywhere. */
export function pairLayout(layout: PairLayout, n: number): Array<[number, number]> {
  if (layout === 'petersen' || layout === 'prism') return [...ring(5, 88), ...ring(5, 42)];
  if (layout === 'triangles') return [...ring(3, 42, 62, 114), ...ring(3, 42, 158, 106, Math.PI)];
  if (layout === 'cube') {
    // Vertices are 3-bit numbers: the low two bits walk round a square, the high bit picks the inner or outer one.
    const corner = [0, 1, 3, 2];
    const outer = ring(4, 90, GRAPH_SIZE / 2, GRAPH_SIZE / 2, Math.PI / 4);
    const inner = ring(4, 40, GRAPH_SIZE / 2, GRAPH_SIZE / 2, Math.PI / 4);
    return Array.from({ length: 8 }, (_, v) => (v & 4 ? inner : outer)[corner.indexOf(v & 3)]);
  }
  return ring(n, 86);
}

/** A whole number with thousands separators. */
export function count(n: number): string {
  return n.toLocaleString('en-GB');
}
