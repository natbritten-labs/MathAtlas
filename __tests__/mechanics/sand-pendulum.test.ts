import { describe, expect, it } from 'vitest';
import { coriolisParameter, stepFoucault } from '@/lib/mechanics/frames';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { pendulumPeriod, smallAnglePeriod } from '@/lib/mechanics/oscillators';
import { bobAt, CLEARANCE, type Drawing, fallTime, FLOW, type Rig, stepDrawing, stepSwing, type Stroke, type Swing, swingEnergy, swingFrom } from '@/lib/mechanics/sand-pendulum';
import { length2, rotate2, vec2 } from '@/lib/mechanics/vec';

const single = (length: number, damping = 0): Rig => ({ length, lower: length, damping });
const T = smallAnglePeriod(25, G_EARTH);

/** Time between the first two crossings of zero in the same direction. */
function timed(rig: Rig, s: Swing, read: (s: Swing) => number, h = 0.002): number {
  const at: number[] = [];
  for (let i = 0; at.length < 2; i++) {
    const next = stepSwing(rig, s, h);
    if (read(s) < 0 && read(next) >= 0) at.push((i + read(s) / (read(s) - read(next))) * h);
    s = next;
  }
  return at[1] - at[0];
}

/** Direction of the farthest point of each swing, followed from one to the next. */
function apsides(rig: Rig, s: Swing, swings: number, h = 0.01): number[] {
  const out: number[] = [];
  let [a, b] = [bobAt(rig, s).p, bobAt(rig, stepSwing(rig, s, h)).p];
  s = stepSwing(rig, s, h);
  while (out.length < swings) {
    s = stepSwing(rig, s, h);
    const c = bobAt(rig, s).p;
    const [ra, rb, rc] = [length2(a), length2(b), length2(c)];
    if (rb >= ra && rb > rc) {
      const shift = (0.5 * (ra - rc)) / (ra - 2 * rb + rc);
      const p = vec2(b.x + 0.5 * shift * (c.x - a.x), b.y + 0.5 * shift * (c.y - a.y));
      const angle = Math.atan2(p.y, p.x);
      const last = out[out.length - 1] ?? angle;
      out.push(angle - Math.PI * Math.round((angle - last) / Math.PI));
    }
    [a, b] = [b, c];
  }
  return out;
}

describe('the swing', () => {
  it('keeps the exact period of a pendulum, small or large, in any direction', () => {
    for (const angle of [0.04, 1.2]) {
      const exact = pendulumPeriod(25, G_EARTH, angle);
      const r = 25 * Math.sin(angle);
      expect(timed(single(25), swingFrom(single(25), vec2(r, 0)), (s) => s[1])).toBeCloseTo(exact, 4);
      expect(timed(single(25), swingFrom(single(25), vec2(0, r)), (s) => s[0])).toBeCloseTo(exact, 4);
    }
    expect(T).toBeCloseTo(10.03, 2);
  });

  it('turns a position and velocity into a swing and back', () => {
    const rig: Rig = { length: 25, lower: 6.2, damping: 0 };
    const { p, v } = bobAt(rig, swingFrom(rig, vec2(0.7, -0.5), vec2(0.2, 0.3)));
    expect([p.x, p.y, v.x, v.y].map((n) => +n.toFixed(10))).toEqual([0.7, -0.5, 0.2, 0.3]);
  });

  it('keeps its energy without air, and only loses it with air, at the rate γ', () => {
    for (const lower of [25, 6.2]) {
      const free: Rig = { length: 25, lower, damping: 0 };
      let s = swingFrom(free, vec2(0.8, 0.6), vec2(-0.1, 0.2));
      const start = swingEnergy(free, s);
      for (let i = 0; i < 20000; i++) s = stepSwing(free, s, 0.02);
      expect(swingEnergy(free, s) / start).toBeCloseTo(1, 6);

      const air: Rig = { ...free, damping: 0.01 };
      s = swingFrom(air, vec2(0.8, 0.6), vec2(-0.1, 0.2));
      let last = start;
      for (let i = 0; i < 10000; i++) {
        s = stepSwing(air, s, 0.02);
        const e = swingEnergy(air, s);
        expect(e).toBeLessThanOrEqual(last + 1e-12);
        last = e;
      }
      // 200 s at γ = 0.01
      expect(Math.log(start / last)).toBeCloseTo(2, 1);
    }
  });

  it('turns an ellipse by three eighths of ab/L² of a turn each swing, as theory says', () => {
    const rig = single(25);
    const [a, b] = [1.6, 0.8];
    const turns = apsides(rig, swingFrom(rig, vec2(a, 0), vec2(0, (b * 2 * Math.PI) / T)), 41);
    const perSwing = (turns[40] - turns[0]) / 20;
    expect(perSwing / ((2 * Math.PI * 3 * a * b) / (8 * 25 * 25))).toBeCloseTo(1, 1);
  });

  it('swings two different ways on a Y', () => {
    const rig: Rig = { length: 25, lower: 25 / 4, damping: 0 };
    const along = timed(rig, swingFrom(rig, vec2(0.05, 0)), (s) => s[1]);
    const across = timed(rig, swingFrom(rig, vec2(0, 0.05)), (s) => s[0]);
    expect(across).toBeCloseTo(T, 3);
    expect(across / along).toBeCloseTo(2, 4);
  });
});

describe('the sand', () => {
  const draw = (rig: Rig, d: Drawing, time: number, h: number) => {
    const out: Stroke[] = [];
    for (let i = 0; i < Math.round(time / h); i++) out.push(stepDrawing(rig, d, h));
    return out;
  };

  it('falls for the time gravity needs', () => {
    expect(fallTime(bobAt(single(25), [0, 0, 0, 0]))).toBeCloseTo(Math.sqrt((2 * CLEARANCE) / 9.80665), 9);
  });

  it('all reaches the floor, and lies thickest where the bob is slowest', () => {
    const rig = single(25);
    const strokes = draw(rig, { swing: swingFrom(rig, vec2(-1, 0)), floor: 0, turning: 0, spot: null }, 5 * T, 0.01);
    const total = strokes.reduce((sum, s) => sum + s.volume, 0);
    expect(total / (FLOW * 5 * T)).toBeCloseTo(1, 3);
    // Along a line, the share of time spent within x of the middle is (2/π) asin(x/a)
    const reach = Math.max(...strokes.map((s) => Math.abs(s.to.x)));
    const inside = strokes.filter((s) => Math.abs(s.to.x) < 0.5 * reach).reduce((sum, s) => sum + s.volume, 0);
    expect(inside / total).toBeCloseTo(1 / 3, 2);
    for (let i = 1; i < strokes.length; i++) expect(strokes[i].from).toEqual(strokes[i - 1].to);
  });

  it('draws on a floor turning at Ω sin φ what Foucault’s pendulum draws at latitude φ', () => {
    // An Earth that turns a hundred times too fast, in Paris
    const omega = 7.292115e-3;
    const latitude = (48.85 * Math.PI) / 180;
    const turning = coriolisParameter(latitude, omega) / 2;
    const rig = single(2500);
    const d: Drawing = { swing: swingFrom(rig, vec2(1, 0), vec2(0, turning)), floor: 0, turning, spot: null };
    // The lesson counts the centrifugal term as part of gravity; on a flat floor that turns, it has to be taken off
    const g = G_EARTH - turning * turning * 2500;
    let y = [1, 0, 0, 0];
    let worst = 0;
    for (let i = 0; i < 30000; i++) {
      y = stepFoucault(y, 2500, latitude, omega, 0.05, g);
      stepDrawing(rig, d, 0.05);
      const p = rotate2(bobAt(rig, d.swing).p, -d.floor);
      worst = Math.max(worst, Math.hypot(p.x - y[0], p.y - y[1]));
    }
    expect(d.floor).toBeGreaterThan(2 * Math.PI);
    expect(worst).toBeLessThan(0.001);
  });
});
