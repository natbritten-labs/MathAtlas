/** Colorings that almost work: a different forbidden distance for one color, most of the plane, and odd distances. */
import { inTortoise } from './density';

/**
 * Six colors, the first five avoiding distance 1 and the sixth avoiding 1/√5 (Soifer, 1991). The plane is tiled by
 * octagons and small squares; the squares take the sixth color and the octagons repeat every five.
 */
export const SOIFER = { spacing: 2 / Math.sqrt(5), square: 1 / Math.sqrt(5) };
/** Corners of an octagon about the origin: a square cell with its corners cut off. */
export function octagon(spacing = SOIFER.spacing, square = SOIFER.square): [number, number][] {
  const a = spacing / 2;
  const b = a - square / 2;
  return [[a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a]];
}
/** Corners of a small square, a diamond at the corner of four cells. */
export const diamond = (square = SOIFER.square): [number, number][] => {
  const h = square / 2;
  return [[h, 0], [0, h], [-h, 0], [0, -h]];
};
export const octagonColor = (i: number, j: number): number => (((i + 2 * j) % 5) + 5) % 5;
export function soiferColor(x: number, y: number): number {
  const s = SOIFER.spacing;
  const cx = (Math.floor(x / s) + 0.5) * s;
  const cy = (Math.floor(y / s) + 0.5) * s;
  if (Math.abs(x - cx) + Math.abs(y - cy) < SOIFER.square / 2) return 5;
  return octagonColor(Math.round(x / s), Math.round(y / s));
}

/** Four shifted copies of Croft's pattern, one for each color. Returns −1 for the points left over. */
export function fourTortoises(px: number, py: number, x: number): number {
  const s = (1 + x) / 2;
  const j0 = Math.round(py / ((Math.sqrt(3) / 2) * s));
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const i = Math.round(px / s - j / 2);
    if (inTortoise(px - (i + j / 2) * s, py - (j * Math.sqrt(3) * s) / 2, x)) return (((i % 2) + 2) % 2) + 2 * (((j % 2) + 2) % 2);
  }
  return -1;
}

/** A seeded generator, so that a run can be repeated. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Coloring = (x: number, y: number) => number;
/** Look for two points of one color exactly `distance` apart, by random throws. Null means none was seen, not that there is none. */
export function findPair(color: Coloring, distance: number, throws: number, random: () => number, span = 12): { a: [number, number]; b: [number, number]; tries: number } | null {
  for (let t = 1; t <= throws; t++) {
    const x = (random() - 0.5) * span;
    const y = (random() - 0.5) * span;
    const angle = random() * 2 * Math.PI;
    const b: [number, number] = [x + distance * Math.cos(angle), y + distance * Math.sin(angle)];
    const c = color(x, y);
    if (c >= 0 && c === color(...b)) return { a: [x, y], b, tries: t };
  }
  return null;
}
