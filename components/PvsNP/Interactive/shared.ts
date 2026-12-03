import type { GniPairKind } from '@/lib/pnp/protocols';

/** Side of the square each small graph is drawn in (SVG user units). */
export const GRAPH_SIZE = 200;

export type Point = [number, number];

export function ring(n: number, radius: number, cx = GRAPH_SIZE / 2, cy = GRAPH_SIZE / 2, turn = 0): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI / 2 + turn + (2 * Math.PI * i) / n;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)] as Point;
  });
}

/** The cube as two nested squares: the low two bits walk round a square, the high bit picks inner or outer. */
function cubeLayout(): Point[] {
  const corner = [0, 1, 3, 2];
  const outer = ring(4, 82, GRAPH_SIZE / 2, GRAPH_SIZE / 2, Math.PI / 4);
  const inner = ring(4, 36, GRAPH_SIZE / 2, GRAPH_SIZE / 2, Math.PI / 4);
  return Array.from({ length: 8 }, (_, v) => (v & 4 ? inner : outer)[corner.indexOf(v & 3)]);
}

/** Where the two graphs of each pair are drawn. */
export function gniLayouts(kind: GniPairKind): [Point[], Point[]] {
  if (kind === 'different') return [ring(8, 78), [...ring(7, 78), [GRAPH_SIZE / 2, GRAPH_SIZE / 2]]];
  return [cubeLayout(), ring(8, 78)];
}

/** A whole number with thousands separators. */
export function count(n: number): string {
  return n.toLocaleString('en-GB');
}

/** A proportion as a percentage with sensible precision. */
export function percent(x: number): string {
  if (x >= 0.9995 && x < 1) return `${(100 * x).toFixed(Math.min(6, Math.ceil(-Math.log10(1 - x))))}%`;
  if (x > 0 && x < 0.001) return `${(100 * x).toPrecision(2)}%`;
  return `${(100 * x).toFixed(1)}%`;
}
