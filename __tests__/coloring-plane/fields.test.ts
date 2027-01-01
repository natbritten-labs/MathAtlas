import { describe, expect, it } from 'vitest';
import { spindlePoints } from '@/lib/coloring-plane/constructions';
import { tryEverything } from '@/lib/coloring-plane/exhaustive';
import {
  clashOf, colorAt, faultsUnderHoop, faultyRods, fieldAt, fieldCenter, fieldColor, hexagons, RODS, SEVEN_SIZE, shareOfFaults, spindlePosts, underHoop, WORKING, type Planting,
} from '@/lib/coloring-plane/fields';
import { lengthSquared, subtract } from '@/lib/coloring-plane/points';
import { seeded } from '@/lib/coloring-plane/near';
import { STATUS } from '@/lib/coloring-plane/status';
import { bestRecipe, centerOf, findClashes, recipePatch, tileAt, tiling, workingSizes } from '@/lib/coloring-plane/tiles';
import { ABOUT_COUNT, OPENING } from '@/components/ColoringPlane/Room/words';

const TURN = 2 * Math.PI;
const DRIFTS: Planting = { kind: 'drifts', count: 3 };
/** Centers all over one field: inside it, on its edges, at its corners and just beside them */
function centers(size: number): [number, number][] {
  const { polygon } = tiling('hexagons', size);
  const out: [number, number][] = [[0, 0]];
  for (const f of [0.25, 0.5, 0.75, 0.97, 1 - 1e-9, 1, 1 + 1e-9]) {
    polygon.forEach(([ax, ay], i) => {
      const [bx, by] = polygon[(i + 1) % 6];
      for (let t = 0; t < 1; t += 0.125) out.push([f * (ax + t * (bx - ax)), f * (ay + t * (by - ay))]);
    });
  }
  return out;
}

describe('the hexagons of flowers', () => {
  it('are the tiles of the module’s own library, with its colors', () => {
    const random = seeded(4);
    for (const size of [0.57, SEVEN_SIZE, 1.13]) {
      const t = tiling('hexagons', size);
      for (let n = 0; n < 400; n++) {
        const [x, y] = [random() * 12 - 6, random() * 12 - 6];
        const field = fieldAt(size, x, y);
        expect(field).toEqual(tileAt(t, x, y));
        const [a, b] = [fieldCenter(size, ...field), centerOf(t, ...field)];
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(1e-12);
      }
    }
    const recipe = bestRecipe('hexagons', 7);
    for (let i = -9; i < 9; i++) for (let j = -9; j < 9; j++) expect(fieldColor(hexagons(7), i, j)).toBe(recipe.colorOf(i, j));
  });

  it('work in seven colors for widths from 2/√7 to 1, and for no others', () => {
    const [low, high] = workingSizes(bestRecipe('hexagons', 7))!;
    expect(WORKING[0]).toBeCloseTo(low, 12);
    expect(WORKING[1]).toBe(high);
    const patch = recipePatch(bestRecipe('hexagons', 7));
    const faulty = (size: number) => centers(size).some(([x, y]) => faultsUnderHoop(hexagons(7, size), x, y).length > 0);
    for (const size of [low + 1e-3, 0.8, SEVEN_SIZE, 0.95, high - 1e-3]) {
      expect(findClashes(tiling('hexagons', size), patch), `${size}`).toEqual([]);
      expect(faulty(size), `${size}`).toBe(false);
    }
    for (const size of [0.6, low - 1e-2, high + 1e-2, 1.15]) {
      expect(findClashes(tiling('hexagons', size), patch).some((c) => c.kind === 'inside'), `${size}`).toBe(true);
      expect(faulty(size), `${size}`).toBe(true);
    }
  });
});

describe('the hoop', () => {
  it('never meets the color of its center over seven colors, and meets from four to all six of the others', () => {
    const planting = hexagons(7);
    let most = 0;
    const fields = [[0, 0], [1, 0], [2, 3], [-4, 5]].map(([i, j]) => fieldCenter(SEVEN_SIZE, i, j));
    for (const [hx, hy] of fields) {
      for (const [x, y] of centers(SEVEN_SIZE)) {
        const around = underHoop(planting, hx + x, hy + y);
        const mine = colorAt(planting, hx + x, hy + y);
        const met = new Set(around.map((s) => s.color));
        expect(met.has(mine)).toBe(false);
        expect(met.size).toBeGreaterThanOrEqual(4);
        most = Math.max(most, met.size);
        expect(around.reduce((s, a) => s + a.to - a.from, 0)).toBeCloseTo(TURN, 9);
      }
    }
    expect(most).toBe(6);
  });

  it('finds the same colors as a walk round it in small steps', () => {
    const random = seeded(8);
    for (const planting of [hexagons(4), hexagons(5), hexagons(6), hexagons(7), DRIFTS]) {
      for (let n = 0; n < 12; n++) {
        const [x, y] = [random() * 8 - 4, random() * 8 - 4];
        const around = underHoop(planting, x, y);
        for (let k = 0; k < 500; k++) {
          const angle = random() * TURN;
          const on = around.find((s) => [angle, angle + TURN].some((a) => a >= s.from && a < s.to))!;
          if (Math.min(...[angle, angle + TURN, angle - TURN].flatMap((a) => [Math.abs(a - on.from), Math.abs(a - on.to)])) < 1e-4) continue;
          expect(on.color).toBe(colorAt(planting, x + Math.cos(angle), y + Math.sin(angle)));
        }
      }
    }
  });
});

describe('fewer colors', () => {
  it('leave as many faults as the words say, counted by chance as well', () => {
    for (const [count, oneIn] of [[4, 100], [5, 100], [6, 1000]]) {
      const planting = hexagons(count);
      expect(new Set(planting.table).size).toBe(count);
      const share = shareOfFaults(planting, 24);
      expect(Math.abs(share * oneIn - 1), `${count}: ${share}`).toBeLessThan(0.08);
      const random = seeded(count);
      let hits = 0;
      const tries = 400_000;
      for (let n = 0; n < tries; n++) {
        const [x, y] = fieldCenter(planting.size, random() * 4, random() * 4);
        const angle = random() * TURN;
        if (colorAt(planting, x, y) === colorAt(planting, x + Math.cos(angle), y + Math.sin(angle))) hits++;
      }
      expect(Math.abs(hits / tries - share)).toBeLessThan(5 * Math.sqrt(share / tries) + 0.05 * share);
      expect(ABOUT_COUNT[count]).toContain(`one step in ${oneIn.toLocaleString('en-US')} `);
    }
    expect(shareOfFaults(hexagons(7), 3)).toBe(0);
  });

  it('fail at every size that the slider offers', () => {
    for (const count of [4, 5, 6]) for (let size = 0.5; size < 1.205; size += 0.05) expect(shareOfFaults(hexagons(count, size), 3), `${count} at ${size}`).toBeGreaterThan(0);
  });

  it('a field planted again in seven colors always clashes, at a distance of exactly one', () => {
    for (let color = 0; color < 7; color++) {
      const planting = { ...hexagons(7), painted: new Map([['2,-1', color]]) };
      const clash = clashOf(planting, 2, -1);
      if (color === fieldColor(hexagons(7), 2, -1)) { expect(clash).toBeNull(); continue; }
      const [[ax, ay], [bx, by]] = clash!;
      expect(Math.hypot(ax - bx, ay - by)).toBeCloseTo(1, 9);
      expect(fieldAt(SEVEN_SIZE, ax, ay)).toEqual([2, -1]);
      expect(colorAt(planting, ax, ay)).toBe(color);
      expect(colorAt(planting, bx, by)).toBe(color);
    }
  });
});

describe('the spindle', () => {
  it('has eleven rods of length one, and cannot be colored with three colors', () => {
    const points = spindlePoints();
    expect(points).toHaveLength(7);
    expect(RODS).toHaveLength(11);
    for (const [a, b] of RODS) expect(lengthSquared(subtract(points[a], points[b])).key).toBe(lengthSquared({ x: points[1].x, y: points[1].y }).key);
    for (const [a, b] of RODS) {
      const posts = spindlePosts(2.3, -1.1, 0.77);
      expect(Math.hypot(posts[a][0] - posts[b][0], posts[a][1] - posts[b][1])).toBeCloseTo(1, 12);
    }
    // All 3^7 ways, without any cleverness
    let fine = 0;
    for (let n = 0; n < 3 ** 7; n++) {
      const colors = Array.from({ length: 7 }, (_, i) => Math.floor(n / 3 ** i) % 3);
      if (RODS.every(([a, b]) => colors[a] !== colors[b])) fine++;
    }
    expect(fine).toBe(0);
    expect(tryEverything({ n: 7, edges: RODS }, 4).count).toBeGreaterThan(0);
  });

  it('finds a fault wherever it is put down among three drifts, and none among seven colors', () => {
    const random = seeded(2);
    for (let n = 0; n < 3000; n++) {
      const posts = spindlePosts(random() * 30 - 15, random() * 30 - 15, random() * TURN);
      expect(faultyRods(DRIFTS, posts).length).toBeGreaterThan(0);
      expect(faultyRods(hexagons(7), posts)).toEqual([]);
    }
  });
});

describe('the words', () => {
  it('agree with the status page and never give the claim of 2026 without its standing', () => {
    expect(STATUS.find((s) => s.id === 'exact')!.summary).toContain('5, 6 or 7 from refereed work');
    expect(STATUS.find((s) => s.id === 'six')!.standing).toBe('lean');
    const all = [...OPENING.map(([, line]) => line), ...Object.values(ABOUT_COUNT)];
    for (const line of all) if (line.includes('2026')) expect(line).toMatch(/not (been |yet )?refereed/);
    expect(all.filter((line) => line.includes('2026'))).toHaveLength(2);
  });
});
