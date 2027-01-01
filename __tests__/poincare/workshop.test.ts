import { describe, expect, it } from 'vitest';
import { chainProfile, deepestNeck, ROUND_RATIO } from '@/lib/poincare/neck';
import { lightBehind, throughBall } from '@/lib/poincare/ball-lens';
import { advance, embedProfile, fromProfile, profile, roundSphere, volume } from '@/lib/poincare/ricci';
import { blow, CUT, light, metricOf, outline, POINTS, press, radiusAt, settle, stoke, type Firing, type Shape } from '@/lib/poincare/workshop';

const run = (shape: Shape): Firing => {
  const firing = light(shape)!;
  while (!stoke(firing, 50));
  return firing;
};
const leaves = (f: Firing) => f.tracks.filter((k) => !k.piece.children);
/** A repeatable stand-in for a visitor's hands */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const string = () => settle(blow([0.51, 0.93, 0.53, 0.76, 0.37], [0.15, 0.13, 0.1, 0.05]), 0.007);

const shapes: [string, () => Shape][] = [
  ['string', string],
  ['dumbbell', () => settle(blow([0.95, 0.62], [0.14]), 0.007)],
  ['peanut', () => settle(blow([0.9, 0.7], [0.35]), 0.007)],
];

describe('outlines', () => {
  it('draws a round 3-sphere as a round ball, exactly', () => {
    const o = outline(roundSphere(2, 0.8, 72)!)!;
    expect(o.length).toBeCloseTo(1.6, 2);
    expect(o.size).toBeCloseTo(0.8, 2);
    for (let i = 0; i <= POINTS; i++) {
      const z = o.length * (i / POINTS - 0.5);
      expect(o.data[3 * i]).toBeCloseTo((o.length / 2) ** 2 - z * z, 2);
      expect(o.data[3 * i + 1]).toBeCloseTo(-2 * z, 2);
      expect(o.data[3 * i + 2]).toBeCloseTo(1, 1);
    }
  });

  it('lays out the same surface as the chords of embedProfile, for a chain made elsewhere', () => {
    const c = chainProfile({ bulbs: [0.9, 0.6, 0.4], necks: [0.27, 0.18] })!;
    const state = fromProfile(2, c.s, c.r, 200)!;
    const o = outline(state)!;
    expect(o.length).toBeCloseTo(c.z[0] - c.z[c.z.length - 1], 1);
    const e = embedProfile(state);
    for (let i = 10; i < 190; i += 7) {
      const at = (0.5 - e.z[i] / (e.z[0] - e.z[200])) * POINTS;
      const k = Math.floor(at);
      const q = o.data[3 * k] + (at - k) * (o.data[3 * k + 3] - o.data[3 * k]);
      expect(Math.abs(Math.sqrt(q) - e.r[i])).toBeLessThan(0.02);
    }
  });

  it('never leaves the glass, and stays above nothing between the poles', () => {
    for (const [, make] of shapes) {
      const o = outline(metricOf(make())!)!;
      for (let i = 1; i < POINTS; i++) expect(o.data[3 * i]).toBeGreaterThan(0);
    }
  });
});

describe('the flow in the picture', () => {
  it('follows the exact law R² = R₀² − 4t for a round 3-sphere', () => {
    const f = run({ half: 0.8, bulge: new Float64Array(241) });
    const { times, outlines } = f.tracks[0];
    expect(f.cuts).toHaveLength(0);
    expect(f.end).toBeCloseTo(0.16, 3);
    for (let i = 0; i < times.length * 0.9; i += 9) expect(outlines[i].size ** 2).toBeCloseTo(0.64 - 4 * times[i], 3);
  });

  it('thins a neck faster and faster, towards the round cylinder’s law: r² falling at rate 2', () => {
    // The glass beside a neck still feeds it, so the rate comes up to 2 from below as the neck gets thinner
    const state = metricOf(shapes[1][1]())!;
    const rates: number[] = [];
    let [t, r] = [0, Infinity];
    for (const stop of [0.2, 0.1, 0.05, 0.025, 0.012, 0.006]) {
      while (deepestNeck(state)!.radius > stop) advance(state, { maxSteps: 4, neckRatio: 0 });
      const now = deepestNeck(state)!.radius;
      if (Number.isFinite(r)) rates.push((r * r - now * now) / (state.t - t));
      [t, r] = [state.t, now];
    }
    for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeGreaterThan(rates[i - 1]);
    expect(rates[rates.length - 1]).toBeGreaterThan(1.8);
    expect(rates[rates.length - 1]).toBeLessThan(2.05);
    // What is recorded for the picture is the same neck
    const recorded = run(shapes[1][1]()).necks.filter((n) => n.radius < 0.11);
    const [from, to] = [recorded[0], recorded[recorded.length - 1]];
    const rate = (from.radius ** 2 - to.radius ** 2) / (to.t - from.t);
    expect(Math.abs(rate - rates[1])).toBeLessThan(0.15);
  });

  it.each(shapes)('%s: one piece more than cuts, and every last piece ends round', (_, make) => {
    const f = run(make());
    expect(f.round).toBe(true);
    expect(leaves(f)).toHaveLength(f.cuts.length + 1);
    for (const k of leaves(f)) {
      expect(k.piece.status).toBe('vanished');
      expect(k.piece.roundness!).toBeLessThan(ROUND_RATIO);
      expect(k.roundness[k.roundness.length - 1]).toBeGreaterThan(0.9);
    }
  });

  it('cuts the string four times and the peanut never', () => {
    expect(run(shapes[0][1]()).cuts).toHaveLength(4);
    expect(run(shapes[1][1]()).cuts).toHaveLength(1);
    expect(run(shapes[2][1]()).cuts).toHaveLength(0);
  });

  it('makes the pieces rounder after the last cut, and loses little volume in a cut', () => {
    const f = run(string());
    for (const k of leaves(f)) expect(k.roundness[k.roundness.length - 1]).toBeGreaterThan(k.roundness[0]);
    for (const k of f.tracks.filter((t) => t.piece.children)) {
      const before = volume(k.piece.state);
      const after = k.piece.children!.reduce((sum, id) => {
        const { s, r } = f.tracks[id].piece.birth;
        return sum + volume(fromProfile(2, s, r, 72)!);
      }, 0);
      expect(Math.abs(after / before - 1)).toBeLessThan(0.02);
      expect(f.run.events.find((e) => e.piece === k.piece.id)!.radius!).toBeLessThanOrEqual(CUT);
    }
  });
});

describe('pieces made by hand', () => {
  it('lets a press thin the glass where it falls, within limits', () => {
    const shape = settle(blow([0.7, 0.7], [0.6]), 0.007);
    const before = radiusAt(shape, 0.2);
    press(shape, 0.2, -0.3);
    expect(radiusAt(shape, 0.2) / before).toBeCloseTo(Math.exp(-0.3), 1);
    for (let i = 0; i < 60; i++) press(shape, 0.2, -0.3);
    expect(radiusAt(shape, 0.2)).toBeGreaterThan(0.14);
    for (let i = 0; i < 60; i++) press(shape, -0.4, 0.3);
    for (let x = -1; x <= 1; x += 0.02) expect(radiusAt(shape, x)).toBeLessThan(1.3);
  });

  // The picture needs |ψ_s| ≤ 1 all the way, or there is no surface to draw
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])('hand %i: the flow never breaks, and can always be drawn', (seed) => {
    const roll = dice(seed * 7919);
    const [name, make] = shapes[seed % 3];
    const shape = make();
    for (let i = 0; i < 4 + 10 * roll(); i++) {
      const x = 2 * roll() - 1;
      const way = roll() < 0.6 ? -1 : 1;
      for (let k = 0; k < 14 * roll(); k++) press(shape, x, 0.12 * way);
    }
    const start = metricOf(shape)!;
    expect(embedProfile(start).worstSlope, name).toBeLessThanOrEqual(1 + 1e-6);
    const f = light(shape)!;
    let worst = 0;
    while (!stoke(f, 4)) for (const p of f.run.pieces) if (p.status === 'alive') worst = Math.max(worst, ...profile(p.state).psiS.map(Math.abs));
    expect(worst).toBeLessThan(1.01);
    expect(f.run.pieces.some((p) => p.status === 'failed')).toBe(false);
    expect(f.round).toBe(true);
    expect(leaves(f)).toHaveLength(f.cuts.length + 1);
    for (const k of f.tracks) for (const o of k.outlines) expect(o.data.every(Number.isFinite)).toBe(true);
  });

  it('settles a creased piece the way the flow does', () => {
    const raw = blow([0.95, 0.62], [0.14]);
    const state = metricOf(raw)!;
    advance(state, { untilTime: 0.007, maxSteps: 40_000 });
    const soft = metricOf(settle(raw, 0.007))!;
    expect(volume(soft) / volume(state)).toBeCloseTo(1, 1);
    expect(embedProfile(soft).z[0]).toBeCloseTo(embedProfile(state).z[0], 1);
  });
});

describe('light through a ball', () => {
  it('meets the axis at the focal length of a ball lens, n/(2(n − 1)) from the centre', () => {
    for (const n of [1.33, 1.5, 1.7]) {
      const { along, off, angle } = throughBall(1e-3, n);
      expect(along + off / Math.tan(angle)).toBeCloseTo(n / (2 * (n - 1)), 3);
    }
  });

  it('loses 4% at each face straight on, and all light at the edge', () => {
    expect(throughBall(1e-6, 1.5).passed).toBeCloseTo(0.96 ** 2, 5);
    expect(throughBall(1 - 1e-9, 1.5).passed).toBeLessThan(0.01);
  });

  it('keeps the light that gets through', () => {
    const [columns, rows, wide] = [120, 20, 4];
    const table = lightBehind(1.5, columns, rows, wide, 4, 4000);
    let passed = 0;
    for (let k = 0; k < 4000; k++) passed += throughBall(Math.sqrt((k + 0.5) / 4000), 1.5).passed / 4000;
    for (const j of [4, 7]) {
      let sum = 0;
      for (let i = 0; i < columns; i++) sum += table[j * columns + i] * (wide / columns) ** 2 * (2 * i + 1);
      expect(sum).toBeCloseTo(passed, 1);
    }
  });
});
