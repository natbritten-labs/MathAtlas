import { describe, expect, it } from 'vitest';
import { ageBetween, extend, foreverAccelerating, meetings, relation, squeeze, timeFor, unsqueeze } from '@/lib/relativity/diagrams';
import { flashesRound, roundTheWorld } from '@/lib/relativity/trips';
import { boost, gamma, measuredIn } from '@/lib/relativity/minkowski';

const home = [{ x: 0, t: 0 }, { x: 0, t: 10 }];
const away = [{ x: 0, t: 0 }, { x: 4, t: 5 }, { x: 0, t: 10 }];
describe('diagrams', () => {
  it('finds meetings and the ages between them, in any frame', () => {
    const m = meetings(home, away);
    expect(m.map((e) => e.t)).toEqual([0, 10]);
    expect(ageBetween(home, 0, 10)).toBeCloseTo(10, 12);
    expect(ageBetween(away, 0, 10)).toBeCloseTo(6, 12);
    const [h, a] = [home, away].map((l) => l.map((e) => boost(e, 0.5)));
    const n = meetings(h, a);
    expect(ageBetween(h, n[0].t, n[1].t)).toBeCloseTo(10, 9);
    expect(ageBetween(a, n[0].t, n[1].t)).toBeCloseTo(6, 9);
    expect(meetings(home, [{ x: 1, t: 1 }, { x: 2, t: 9 }])).toEqual([]);
  });
  it('measures a moving rod as short and its clocks as slow', () => {
    const g = gamma(0.6);
    const half = 1 / g;
    const [l, r] = [-half, half].map((x) => measuredIn(0.6, 2, x, 0.6).x);
    expect(r - l).toBeCloseTo(2, 12);
    const [p, q] = [0, 1].map((x) => measuredIn(0.6, 2, x, 0).x);
    expect(q - p).toBeCloseTo(1 / g, 12);
    const e = measuredIn(0.6, 2, 0.3, -0.2);
    expect(boost(e.here, 0.6).t).toBeCloseTo(2, 12);
    expect(boost(e.here, 0.6).x).toBeCloseTo(e.x, 12);
  });
  it('never changes the order of events inside the cone', () => {
    for (let k = 0; k < 400; k++) {
      const e = { x: Math.sin(k), y: Math.cos(3 * k), t: 1.6 * Math.sin(7 * k) };
      if (relation(e) !== 'elsewhere') expect(timeFor(e, 0.9 * Math.cos(k), 0.4 * Math.sin(k)) * e.t).toBeGreaterThan(0);
    }
  });
  it('squeezes the plane into a diamond and back', () => {
    for (const e of [{ x: 0, t: 0 }, { x: 5, t: -3 }, { x: -40, t: 12 }]) {
      const q = squeeze(e);
      expect(Math.abs(q.x) + Math.abs(q.t)).toBeLessThan(Math.PI / 2);
      expect(unsqueeze(q).x).toBeCloseTo(e.x, 6);
      expect(unsqueeze(q).t).toBeCloseTo(e.t, 6);
    }
    // A light ray stays at 45°.
    const [a, b] = [squeeze({ x: 1, t: 2 }), squeeze({ x: 11, t: 12 })];
    expect(b.x - a.x).toBeCloseTo(b.t - a.t, 12);
  });
  it('extends drawn lives without outrunning light', () => {
    for (const l of [extend(away), foreverAccelerating(0.8)]) for (let i = 1; i < l.length; i++) expect(Math.abs(l[i].x - l[i - 1].x)).toBeLessThan(l[i].t - l[i - 1].t);
  });
});

describe('a closed universe', () => {
  it('sends flashes round and back at the times the diagram shows', () => {
    const f = flashesRound(4, 0.6);
    // The traveller at x = 0.6 t meets the forward flash when it has gained a whole lap: t(1 − 0.6) = 4.
    expect(f.ahead).toBeCloseTo((4 / 0.4) * 0.8, 12);
    expect(f.behind).toBeCloseTo((4 / 1.6) * 0.8, 12);
    expect(flashesRound(4, 0)).toEqual({ ahead: 4, behind: 4 });
    expect(roundTheWorld(4, 0.6).traveller).toBeCloseTo((4 / 0.6) * 0.8, 12);
  });
});
