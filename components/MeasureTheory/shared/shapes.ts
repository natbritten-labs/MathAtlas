import { fatPieces } from '@/lib/measure-theory/cantor';
import { discRegion, dustRegion, fatDustRegion, kochRegion, kochStep, polygonRegion, rationalRegion, shoelace, type Point, type Region } from '@/lib/measure-theory/regions';
import { listFractions } from '@/lib/measure-theory/lines';
import type { Pen } from './Board';
import { INK } from './kit';

export type ShapeId = 'disc' | 'snowflake' | 'leaf' | 'dust' | 'fat' | 'fractions';
export const FAT = 0.8;

/** The outline of a region, for filling: exact for the disc and polygons, five rounds of the snowflake. */
const circle: Point[] = Array.from({ length: 180 }, (_, i) => [0.5 + 0.42 * Math.cos((i * Math.PI) / 90), 0.5 + 0.42 * Math.sin((i * Math.PI) / 90)]);
const leaf: Point[] = [[0.12, 0.1], [0.42, 0.16], [0.72, 0.08], [0.66, 0.34], [0.94, 0.52], [0.66, 0.62], [0.72, 0.92], [0.46, 0.74], [0.18, 0.9], [0.3, 0.56], [0.06, 0.42], [0.3, 0.34]];
const flake: Point[] = (() => {
  let p: Point[] = [0, 1, 2, 3].map((k) => [0.5 + 0.46 * Math.cos(Math.PI / 2 + (k * 2 * Math.PI) / 3), 0.5 + 0.46 * Math.sin(Math.PI / 2 + (k * 2 * Math.PI) / 3)]);
  for (let r = 0; r < 5; r++) p = p.slice(1).reduce<Point[]>((out, q, i) => [...out, ...kochStep(p[i], q).slice(1)], [p[0]]);
  return p;
})();

export const REGIONS: Record<ShapeId, { name: string; region: Region; outline?: Point[] }> = {
  snowflake: { name: 'Koch snowflake', region: kochRegion(), outline: flake },
  disc: { name: 'Disc', region: discRegion(0.5, 0.5, 0.42), outline: circle },
  leaf: { name: 'Leaf', region: polygonRegion(leaf, Math.abs(shoelace(leaf))), outline: leaf },
  dust: { name: 'Cantor dust', region: dustRegion },
  fat: { name: 'Fat dust', region: fatDustRegion(FAT) },
  fractions: { name: 'Fractions', region: rationalRegion },
};

const FRACTIONS = listFractions(48);

/** Fill the set itself, as well as a finite picture can. */
export function paintSet({ ctx, x, y }: Pen, id: ShapeId | 'drawn', outline: readonly Point[] | undefined, colour: string = INK.setSoft) {
  ctx.fillStyle = colour;
  if (outline) {
    ctx.beginPath();
    outline.forEach(([a, b], i) => (i ? ctx.lineTo(x(a), y(b)) : ctx.moveTo(x(a), y(b))));
    ctx.closePath();
    ctx.fill('evenodd');
    return;
  }
  if (id === 'fractions') {
    for (const [p, q] of FRACTIONS) for (const [r, s] of FRACTIONS) {
      const w = Math.max(0.8, 5 / Math.max(q, s));
      ctx.fillRect(x(p / q) - w / 2, y(r / s) - w / 2, w, w);
    }
    return;
  }
  const pieces = id === 'dust' ? cantorPieces(4) : fatPieces(FAT, 5);
  for (const [a, b] of pieces) for (const [c, d] of pieces) ctx.fillRect(x(a), y(d), Math.max(0.7, x(b) - x(a)), Math.max(0.7, y(c) - y(d)));
}

/** The pieces of the middle-thirds set after some rounds. */
export function cantorPieces(rounds: number): [number, number][] {
  let out: [number, number][] = [[0, 1]];
  for (let k = 0; k < rounds; k++) out = out.flatMap(([a, b]) => [[a, a + (b - a) / 3], [b - (b - a) / 3, b]] as [number, number][]);
  return out;
}
