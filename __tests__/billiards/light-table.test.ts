import { describe, expect, it } from 'vitest';
import type { Vec } from '@/lib/billiards/table';
import {
  beyond, burst, closingShot, corners, FOCI, hiddenCurve, launch, place, SIZE, steady, travel, type Shape,
} from '@/lib/billiards/light-table';

const { a, b } = SIZE;
const c = Math.sqrt(a * a - b * b);
const angle = (t: number): Vec => ({ x: Math.cos(t), y: Math.sin(t) });
const gap = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, p.y - q.y);

/** Repeatable random numbers (mulberry32) */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** The line through p and q as u x + v y = 1. It touches x²/A + y²/B = 1 exactly when A u² + B v² = 1. */
function line(p: Vec, q: Vec) {
  const det = p.x * q.y - q.x * p.y;
  return { u: (q.y - p.y) / det, v: (p.x - q.x) / det };
}
/** Angular momenta about the two foci, multiplied together, for unit speed */
function momenta(p: Vec, q: Vec) {
  const l = gap(p, q);
  const about = (f: number) => ((p.x - f) * (q.y - p.y) - p.y * (q.x - p.x)) / l;
  return about(-c) * about(c);
}

describe('strokes in the ellipse', () => {
  it('all touch one confocal conic, for thousands of bounces', () => {
    const rand = random(7);
    for (let shot = 0; shot < 12; shot++) {
      const from = { x: (rand() - 0.5) * 1.1, y: (rand() - 0.5) * 0.6 };
      const points = corners('ellipse', from, angle(rand() * 2 * Math.PI), 4000);
      // The conic comes from the first stroke alone: A − B = c² and A u² + B v² = 1
      const first = line(points[0], points[1]);
      const B = (1 - c * c * first.u ** 2) / (first.u ** 2 + first.v ** 2);
      const product = momenta(points[0], points[1]);
      // Two routes to the same number: the product of the momenta is B
      expect(product).toBeCloseTo(B, 10);
      for (let i = 1; i < 4000; i++) {
        const { u, v } = line(points[i], points[i + 1]);
        // Multiplied out, so that a line close to the centre is no special case
        expect(Math.abs((B + c * c) * u * u + B * v * v - 1) / (u * u + v * v)).toBeLessThan(1e-9);
        expect(Math.abs(momenta(points[i], points[i + 1]) - product)).toBeLessThan(1e-9);
      }
      expect(Math.abs(beyond('ellipse', points[4000]))).toBeLessThan(1e-14);
    }
  });

  it('leave the wall at the angle they came in at', () => {
    for (const shape of ['ellipse', 'circle', 'stadium'] as Shape[]) {
      const p = corners(shape, { x: 0.1, y: 0.2 }, angle(0.7), 60);
      for (let i = 1; i < 60; i++) {
        // The wall’s direction here, felt out from how the shape’s own equation changes
        const e = 1e-6;
        const f = (x: number, y: number) => beyond(shape, { x, y });
        const n = { x: f(p[i].x + e, p[i].y) - f(p[i].x - e, p[i].y), y: f(p[i].x, p[i].y + e) - f(p[i].x, p[i].y - e) };
        const l = Math.hypot(n.x, n.y);
        const slope = (q: Vec) => ((q.x - p[i].x) * n.x + (q.y - p[i].y) * n.y) / (l * gap(q, p[i]));
        expect(slope(p[i - 1])).toBeCloseTo(slope(p[i + 1]), 5);
      }
    }
  });

  it('hide an ellipse when they miss the gap between the foci, and a hyperbola when they cross it', () => {
    const rand = random(3);
    const seen = { ellipse: 0, hyperbola: 0 };
    for (let i = 0; i < 800; i++) {
      const from = { x: (rand() - 0.5) * 1.2, y: (rand() - 0.5) * 0.7 };
      const dir = angle(rand() * 2 * Math.PI);
      const x = from.x - (from.y * dir.x) / dir.y;
      if (Math.abs(Math.abs(x) - c) < 1e-3) continue;
      const want = Math.abs(x) < c ? 'hyperbola' : 'ellipse';
      expect(hiddenCurve('ellipse', from, dir)).toBe(want);
      seen[want]++;
      // And the same side of the foci on every stroke
      const p = corners('ellipse', from, dir, 40);
      for (let k = 0; k < 40; k++) {
        const { u } = line(p[k], p[k + 1]);
        expect(Math.abs(1 / u) < c).toBe(want === 'hyperbola');
      }
    }
    expect(Math.min(seen.ellipse, seen.hyperbola)).toBeGreaterThan(80);
  });

  it('go from focus to focus, in equal times, ever closer to the long axis', () => {
    for (const dir of burst(36)) {
      const r = launch('ellipse', FOCI[0], dir);
      const wall = r.to;
      travel(r, 2 * a, () => {});
      expect(gap(place(r), FOCI[1])).toBeLessThan(1e-12);
      // The bounce rule by itself agrees
      const l = gap(wall, FOCI[0]);
      const n = { x: wall.x / a ** 2, y: wall.y / b ** 2 };
      const d = { x: (wall.x - FOCI[0].x) / l, y: (wall.y - FOCI[0].y) / l };
      const k = (2 * (d.x * n.x + d.y * n.y)) / (n.x ** 2 + n.y ** 2);
      expect(gap({ x: d.x - k * n.x, y: d.y - k * n.y }, r.dir)).toBeLessThan(1e-12);
      const heights = corners('ellipse', FOCI[0], dir, 12).slice(1).map((p) => Math.abs(p.y));
      expect(heights[11]).toBeLessThan(1e-6);
      for (let i = 4; i < 12; i++) expect(heights[i]).toBeLessThan(heights[i - 1]);
    }
    expect(hiddenCurve('ellipse', FOCI[0], angle(1))).toBe('focal');
  });

  it('close up after 233 bounces for the opening shot', () => {
    const { from, dir } = closingShot(55, 233, 1.2);
    const p = corners('ellipse', from, dir, 2330);
    expect(gap(p[233], p[0])).toBeLessThan(1e-9);
    expect(gap(p[2330], p[0])).toBeLessThan(1e-7);
    for (let i = 1; i < 233; i++) expect(gap(p[i], p[0])).toBeGreaterThan(0.005);
  });

  it('can be steered through a focus by a near aim, and are otherwise left alone', () => {
    const from = { x: 0.1, y: 0.3 };
    const to = Math.atan2(FOCI[1].y - from.y, FOCI[1].x - from.x);
    expect(hiddenCurve('ellipse', from, steady('ellipse', from, angle(to + 0.006)))).toBe('focal');
    expect(gap(steady('ellipse', from, angle(to + 0.05)), angle(to + 0.05))).toBeLessThan(1e-12);
  });
});

it('goes round the circle by the same angle at every bounce', () => {
  const p = corners('circle', { x: 0.2, y: 0.1 }, angle(1.1), 3000).slice(1);
  const step = (i: number) => Math.atan2(p[i].x * p[i + 1].y - p[i].y * p[i + 1].x, p[i].x * p[i + 1].x + p[i].y * p[i + 1].y);
  for (let i = 1; i < 2999; i++) expect(step(i)).toBeCloseTo(step(0), 9);
});

describe('the stadium', () => {
  it('pulls near shots apart exponentially at first', () => {
    const rand = random(11);
    const mean = Array(13).fill(0);
    const shots = 200;
    for (let s = 0; s < shots; s++) {
      const from = { x: (rand() - 0.5) * 0.8, y: (rand() - 0.5) * 0.8 };
      const t = rand() * 2 * Math.PI;
      const [one, two] = [launch('stadium', from, angle(t)), launch('stadium', from, angle(t + 1e-11))];
      for (let i = 0; i <= 12; i++) {
        travel(one, 1.5, () => {});
        travel(two, 1.5, () => {});
        mean[i] += Math.log(gap(place(one), place(two))) / shots;
      }
    }
    // A straight climb on a logarithmic scale: the second half is as steep as the first
    const [early, late] = [(mean[6] - mean[1]) / 7.5, (mean[12] - mean[6]) / 9];
    expect(early).toBeGreaterThan(0.4);
    expect(late / early).toBeGreaterThan(0.75);
    expect(late / early).toBeLessThan(1.33);
    // In the ellipse the gap grows only in step with time
    const [one, two] = [launch('ellipse', { x: 0.1, y: 0.2 }, angle(0.4)), launch('ellipse', { x: 0.1, y: 0.2 }, angle(0.4 + 1e-11))];
    for (const r of [one, two]) travel(r, 300, () => {});
    expect(gap(place(one), place(two))).toBeLessThan(1e-7);
  });

  it('spends equal time in equal areas, for shots picked at random', () => {
    const rand = random(1979);
    const inside = 4 * SIZE.side * SIZE.end + Math.PI * SIZE.end ** 2;
    // Discs that lie wholly on the table, so that their share of it is known exactly
    const discs = [[0, 0, 0.3], [0.65, 0.1, 0.25], [-0.6, -0.25, 0.2], [0.1, 0.4, 0.2]];
    const step = 0.317;
    const count = 600000;
    for (let shot = 0; shot < 3; shot++) {
      const r = launch('stadium', { x: (rand() - 0.5) * 0.8, y: (rand() - 0.5) * 0.8 }, angle(rand() * 2 * Math.PI));
      const hits = discs.map(() => 0);
      for (let i = 0; i < count; i++) {
        travel(r, step, () => {});
        const p = place(r);
        discs.forEach(([x, y, q], k) => { if (Math.hypot(p.x - x, p.y - y) < q) hits[k]++; });
      }
      discs.forEach(([, , q], k) => {
        const share = (Math.PI * q * q) / inside;
        expect(Math.abs(hits[k] / count / share - 1)).toBeLessThan(0.05);
      });
    }
  });

  it('has shots that never spread: straight up and down between the sides', () => {
    for (const p of corners('stadium', { x: 0.2, y: 0 }, { x: 0, y: 1 }, 500)) expect(p.x).toBeCloseTo(0.2, 12);
  });
});

it('runs backwards along the same path', () => {
  // In the stadium rounding doubles about once a stroke, so only a short run can be undone
  for (const [shape, count, tolerance] of [['ellipse', 2000, 1e-8], ['circle', 2000, 1e-8], ['stadium', 14, 1e-7]] as [Shape, number, number][]) {
    const there = corners(shape, { x: 0.13, y: -0.21 }, angle(0.9), count);
    const [last, before] = [there[count], there[count - 1]];
    const back = corners(shape, last, { x: before.x - last.x, y: before.y - last.y }, count - 1);
    back.forEach((p, i) => expect(gap(p, there[count - i])).toBeLessThan(tolerance));
  }
});

it('travels a whole distance in small steps exactly as in one', () => {
  const [one, many] = [1, 2].map(() => launch('ellipse', { x: 0.3, y: 0.1 }, angle(2)));
  let length = 0;
  travel(one, 50, () => {});
  for (let i = 0; i < 5000; i++) travel(many, 0.01, (p, q) => { length += gap(p, q); });
  expect(length).toBeCloseTo(50, 8);
  expect(gap(place(one), place(many))).toBeLessThan(1e-9);
  expect(many.bounces).toBe(one.bounces);
});
