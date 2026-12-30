import { describe, expect, it } from 'vitest';
import {
  CLUSTER_HATS, KITE_CENTRES, LEVELS, RIM, RIM_LENGTH, hexCentre, kindOf, kiteAt, meeting, onFloor, openFloor, outlineOf, placedOutline,
  type FloorHat,
} from '@/lib/aperiodic/floor';
import { area, containsPoint, hatArea } from '@/lib/aperiodic/hat';
import { METATILES, toCartesian, type VPoint } from '@/lib/aperiodic/metatiles';
import { HATS_DRAWN_PER_METATILE, reflectedHatRatio } from '@/lib/aperiodic/substitution';

const floor = openFloor();
const { x, y } = floor.middle;
const box = (r: number) => ({ minX: x - r, maxX: x + r, minY: y - r, maxY: y + r });
const polygon = (points: VPoint[]) => points.map(([a, b]) => toCartesian([a / 2, b / 2]));

describe('hats in the metatiles', () => {
  it('has as many hats as the paper draws in each', () => {
    for (const type of METATILES) expect(CLUSTER_HATS[type]).toHaveLength(HATS_DRAWN_PER_METATILE[type]);
  });

  it('keeps the size of the hat, at half scale', () => {
    for (const hat of CLUSTER_HATS.H) expect(area(polygon(placedOutline(hat)))).toBeCloseTo(hatArea() / 4, 9);
  });
});

describe('the floor', () => {
  const hats = floor.hatsIn(box(24));

  it('covers every point once, with no gap and no overlap', () => {
    const shapes = hats.map((hat) => outlineOf(hat));
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 3000; i++) {
      const p = { x: x + 40 * (random() - 0.5), y: y + 40 * (random() - 0.5) };
      expect(shapes.filter((s) => containsPoint(s, p))).toHaveLength(1);
    }
  });

  it('has the known share of hats turned over', () => {
    const many = floor.hatsIn(box(160));
    const over = many.filter((h) => h.pose >= 6).length;
    expect(many.length).toBeGreaterThan(20000);
    expect((many.length - over) / over).toBeCloseTo(reflectedHatRatio(), 1);
  });

  it('comes out the same whichever piece is asked for', () => {
    const key = (h: FloorHat) => `${h.a},${h.b},${h.pose},${h.chain}`;
    const all = new Set(hats.map(key));
    const small = floor.hatsIn({ minX: x - 9, maxX: x + 4, minY: y - 2, maxY: y + 8 });
    expect(small.length).toBeGreaterThan(20);
    for (const hat of small) expect(all.has(key(hat))).toBe(true);
  });

  it('finds whole, exact repeats of a cluster, and no regular step between them', () => {
    const level = 1;
    const hat = hats.find((h) => h.pose >= 6 && kindOf(h.chain[level]) < 6)!;
    const own = floor.cluster(hat, level);
    const all = floor.hatsIn(box(90), floor.group(hat, level));
    const lit = new Set(all.filter((h) => h.repeat).map((h) => `${h.a},${h.b},${h.pose}`));
    // Slide the group so that the chosen hat lands on each lit hat of its pose: the ones where all fit are the repeats
    const steps = all.filter((h) => h.pose === hat.pose && Math.hypot(outlineOf(h)[0].x - x, outlineOf(h)[0].y - y) < 60)
      .map((h) => [h.a - hat.a, h.b - hat.b])
      .filter(([a, b]) => own.every((h) => lit.has(`${h.a + a},${h.b + b},${h.pose}`)));
    expect(steps.length).toBeGreaterThan(5);
    const every = new Set(all.map((h) => `${h.a},${h.b},${h.pose}`));
    for (const [a, b] of steps) {
      if (a || b) expect(hats.every((h) => every.has(`${h.a + a},${h.b + b},${h.pose}`))).toBe(false);
    }
  });

  it('puts each hat in nested clusters', () => {
    const hat = hats[0];
    expect(floor.cluster(hat, 0)).toHaveLength(HATS_DRAWN_PER_METATILE[METATILES[Math.floor(kindOf(hat.chain[0]) / 6)]]);
    expect(floor.cluster(hat, 2).length).toBeGreaterThan(floor.cluster(hat, 1).length);
    for (const other of hats.slice(0, 200)) {
      for (let k = meeting(hat, other); k < LEVELS; k++) expect(other.chain[k]).toBe(hat.chain[k]);
    }
  });
});

describe('what the graphics card reads', () => {
  const size = 16;
  const start = kiteAt(floor.middle);
  const texels = new Uint32Array(size * size * 6 * 4);
  floor.lay(start.col, start.row, size, texels);
  const hats = floor.hatsIn(box(60));
  const shapes = hats.map((h) => outlineOf(h));

  it('names the hat over every kite, and where in that hat the kite is', () => {
    expect(RIM_LENGTH).toBe(14);
    expect(RIM.reduce((sum, e) => sum + Math.hypot(e.to.x - e.from.x, e.to.y - e.from.y), 0)).toBeCloseTo(4 + 3 * Math.sqrt(3), 9);
    for (let i = 0; i < 400; i++) {
      const c = hexCentre(start.col + (i % size), start.row + ((i * 7) % size));
      const p = { x: c.x + 0.8 * Math.sin(i * 1.7), y: c.y + 0.8 * Math.cos(i * 2.9) };
      const at = kiteAt(p);
      if (at.col < start.col || at.row < start.row || at.col >= start.col + size || at.row >= start.row + size) continue;
      const texel = texels.subarray((((at.row - start.row) * size + at.col - start.col) * 6 + at.kite) * 4);
      const hat = hats[shapes.findIndex((s) => containsPoint(s, p))];
      expect(texel[0] & 15).toBe(hat.pose);
      // Back from the kite to the corner of the hat, the way the shader does it
      const hex = hexCentre(at.col, at.row);
      const centre = onFloor(hat, KITE_CENTRES[(texel[0] >> 4) & 7]);
      expect(centre.x).toBeCloseTo(hex.x, 5);
      expect(centre.y).toBeCloseTo(hex.y, 5);
    }
  });
});
