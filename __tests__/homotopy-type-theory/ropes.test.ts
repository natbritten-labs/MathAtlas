import { describe, expect, it } from 'vitest';
import { createPile, part, PLACES, plantFlower } from '@/lib/homotopy-type-theory/flower';
import { COLUMNS, createPull, evenly, firstPart, GOLD, lengthOf, loopLength, RING, sweep, tautLength, tautPath, THICK, THIN, turnsOf, type Place } from '@/lib/homotopy-type-theory/ropes';

const TURN = 2 * Math.PI;
const D = Math.hypot(...GOLD.at), NEAR = GOLD.r + THICK;
const silk = plantFlower();
const from = (p: Place, c: Place) => Math.hypot(p[0] - c[0], p[1] - c[1]);

/** A loose loop from the ring, n times round the golden column and back, with waves in it */
function loose(n: number, wave = 0.15, points = 241): Place[] {
  const line = Array.from({ length: 1201 }, (_, i): Place => {
    const t = i / 1200, a = Math.PI + TURN * n * t, r = D + (1.9 + wave * Math.sin(23 * t) - D) * Math.sin(Math.PI * t) ** 0.6;
    return [GOLD.at[0] + r * Math.cos(a), GOLD.at[1] + r * Math.sin(a)];
  });
  line[0] = [...RING]; line[1200] = [...RING];
  return evenly(line, points);
}
/** The second way to count turns: by the crossings of a ray that leaves the column */
function crossings(loop: Place[], [cx, cy]: Place, angle = 0.3): number {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  let count = 0;
  for (let i = 1; i < loop.length; i++) {
    const [a, b] = [loop[i - 1], loop[i]].map(([x, y]) => [(x - cx) * c + (y - cy) * s, (y - cy) * c - (x - cx) * s]);
    if (a[1] < 0 === b[1] < 0) continue;
    if (a[0] + ((b[0] - a[0]) * -a[1]) / (b[1] - a[1]) > 0) count += a[1] < 0 ? 1 : -1;
  }
  return count;
}
/**
 * The shortest way from the ring round the column and back, found by search. The column is a polygon just outside the
 * circle, and a state is a corner together with how far round it is, so that one turn and two are different places.
 */
function searched(d: number, r: number, n: number, corners = 360): number {
  const out = r / Math.cos(Math.PI / corners), step = TURN / corners, total = n * corners;
  const at = (k: number): Place => [out * Math.cos(k * step), out * Math.sin(k * step)];
  const clear = (k: number) => {
    // Seen from a place at distance d and angle 0, is corner k in sight?
    const [x, y] = at(k);
    for (let i = 1; i < 200; i++) { const t = i / 200; if (Math.hypot(d + (x - d) * t, y * t) < r * (1 - 1e-9)) return false; }
    return true;
  };
  const best = new Float64Array(total + 1).fill(Infinity);
  for (let k = 0; k <= Math.min(total, corners / 2); k++) if (clear(k)) best[k] = from([d, 0], at(k));
  // Along a round post the only useful moves are to the next corner
  for (let k = 1; k <= total; k++) best[k] = Math.min(best[k], best[k - 1] + from(at(k), at(k - 1)));
  let least = Infinity;
  for (let k = Math.max(0, total - corners / 2); k <= total; k++) if (clear(total - k)) least = Math.min(least, best[k] + from([d, 0], at(total - k)));
  return least;
}

describe('drawing a rope home', () => {
  it('keeps the first part of the track, and nothing else', () => {
    for (const s of silk.filter((_, i) => i % 9 === 0)) for (const share of [0, 0.17, 0.5, 0.83, 1]) {
      const now = firstPart(s.path, share * s.length);
      expect(lengthOf(now)).toBeCloseTo(share * s.length, 6);
      now.slice(0, -1).forEach((p, i) => expect(p).toEqual(s.path[i]));
      // The free end is on the track as well
      const end = now[now.length - 1], k = Math.max(1, now.length - 1);
      expect(from(s.path[k - 1], end) + from(end, s.path[k])).toBeCloseTo(from(s.path[k - 1], s.path[k]), 9);
    }
  });
  it('never takes a rope into a column', () => {
    for (const s of silk) for (const share of [0.3, 0.77, 1]) for (const p of firstPart(s.path, share * s.length)) for (const c of COLUMNS) expect(from(p, c.at)).toBeGreaterThan(c.r + THIN * 0.9);
  });
});

describe('the flower', () => {
  it('has two hundred ropes, as the words say, and all of them begin at the ring', () => {
    expect(silk).toHaveLength(200);
    for (const s of silk) expect(Math.hypot(...s.path[0])).toBeLessThan(0.41);
  });
  it('has ropes that go round columns, one way and the other', () => {
    const most = COLUMNS.slice(0, 3).map((c) => Math.max(...silk.map((s) => Math.abs(sweep(s.path, c.at)) / TURN)));
    for (const m of most) expect(m).toBeGreaterThan(1);
  });
  it('opens the floor round a column without bringing places together', () => {
    const c = GOLD.at;
    for (let a = 0; a < 6; a += 0.7) {
      let was = 0;
      for (let r = 0.01; r < 3; r += 0.01) { const now = from(part([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]), c); expect(now).toBeGreaterThan(was); was = now; }
      expect(from(part([c[0] + 0.001, c[1]]), c)).toBeGreaterThan(GOLD.r);
    }
  });
  it('lays a rope over another one where they cross', () => {
    const line = (x: (t: number) => Place) => { const flat = new Float32Array(PLACES * 2); for (let i = 0; i < PLACES; i++) flat.set(x(i / (PLACES - 1)), 2 * i); return flat; };
    const pile = createPile(), low = new Float32Array(PLACES), high = new Float32Array(PLACES);
    pile.clear();
    const first = line((t) => [3 + 4 * t, 5]);
    pile.lay(first, 0, 4, THIN, low, 0);
    pile.leave(first, 0, 4, 4, THIN, low, 0);
    pile.lay(line((t) => [5, 3 + 4 * t]), 0, 4, THIN, high, 0);
    const middle = PLACES >> 1;
    expect(low[middle]).toBeCloseTo(THIN, 3);
    expect(high[middle] - low[middle]).toBeGreaterThan(1.5 * THIN);
    expect(high[2]).toBeCloseTo(THIN, 2);
  });
});

describe('counting turns', () => {
  it.each([-3, -2, -1, 1, 2, 3])('two ways of counting agree on %i turns', (n) => {
    for (const wave of [0, 0.15, 0.4]) {
      const loop = loose(n, wave);
      expect(turnsOf(loop, GOLD.at)).toBe(n);
      for (const ray of [0.3, 1.9, -1.1]) expect(crossings(loop, GOLD.at, ray)).toBe(n);
      expect(turnsOf(loop, COLUMNS[1].at)).toBe(crossings(loop, COLUMNS[1].at));
    }
  });
  it('adds the numbers when one loop follows another', () => {
    for (const a of [-2, -1, 1, 3]) for (const b of [-3, -1, 2]) {
      const both = [...loose(a), ...loose(b).slice(1)];
      expect(turnsOf(both, GOLD.at)).toBe(a + b);
      expect(crossings(both, GOLD.at)).toBe(a + b);
    }
  });
});

describe('the tight rope', () => {
  it.each([1, 2, 3, 4])('has the length of two straight pieces and an arc for %i turns', (n) => {
    const formula = 2 * Math.sqrt(D * D - NEAR * NEAR) + NEAR * (TURN * n - 2 * Math.acos(NEAR / D));
    expect(loopLength(D, NEAR, n)).toBeCloseTo(formula, 9);
    expect(Math.abs(lengthOf(tautPath(GOLD.at, NEAR, D, TURN * n, 2001)) / formula - 1)).toBeLessThan(1e-4);
    expect(Math.abs(searched(D, NEAR, n) / formula - 1)).toBeLessThan(5e-4);
    expect(loopLength(D, NEAR, -n)).toBe(loopLength(D, NEAR, n));
  });
  it('is the shortest for a far end anywhere, and passes smoothly from straight to bent', () => {
    for (const far of [1, 1.75, 3]) {
      const bend = Math.acos(NEAR / D) + Math.acos(NEAR / far);
      expect(tautLength(D, NEAR, far, bend - 1e-6)).toBeCloseTo(tautLength(D, NEAR, far, bend + 1e-6), 4);
      for (const a of [0.4, 2, 3.1, 5, 9]) {
        const path = tautPath(GOLD.at, NEAR, far, a, 1501);
        expect(Math.abs(lengthOf(path) / tautLength(D, NEAR, far, a) - 1)).toBeLessThan(1e-3);
        expect(Math.min(...path.map((p) => from(p, GOLD.at)))).toBeGreaterThan(NEAR * 0.9999);
        expect(sweep(path, GOLD.at)).toBeCloseTo(a, 6);
      }
    }
  });
  it.each([1, 2, -1])('is where pulling ends, with %i turns at every step', (n) => {
    const pull = createPull(loose(n, 0.15, PLACES), COLUMNS, THICK);
    let tight = false, was = lengthOf(pull.points);
    for (let i = 0; i < 4000 && !tight; i++) {
      tight = pull.pull(Math.max(0.01, 0.02 * (was - loopLength(D, NEAR, n))), 30);
      const now = lengthOf(pull.points);
      expect(now).toBeLessThan(was + 0.02);
      was = now;
      expect(turnsOf(pull.points, GOLD.at)).toBe(n);
      expect(crossings(pull.points, GOLD.at)).toBe(n);
      for (const p of pull.points) expect(from(p, GOLD.at)).toBeGreaterThan(NEAR - 1e-6);
    }
    expect(tight).toBe(true);
    expect(Math.abs(was / loopLength(D, NEAR, n) - 1)).toBeLessThan(0.01);
  });
  it('is nothing at all when the loop goes round no column', () => {
    expect(loopLength(D, NEAR, 0)).toBe(0);
    const loop = evenly(Array.from({ length: 401 }, (_, i): Place => { const a = (TURN * i) / 400; return [1.2 * (Math.cos(a) - 1), 1.2 * Math.sin(a)]; }), 121);
    expect(COLUMNS.map((c) => turnsOf(loop, c.at))).toEqual(COLUMNS.map(() => 0));
    const pull = createPull(loop, COLUMNS, THICK);
    for (let i = 0; i < 400; i++) if (pull.pull(0.05)) break;
    expect(lengthOf(pull.points)).toBeLessThan(0.15);
  });
});
