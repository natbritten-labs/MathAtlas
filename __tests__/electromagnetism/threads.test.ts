import { describe, expect, it } from 'vitest';
import { lienardWiechert, turnLine, type Moment } from '@/lib/electromagnetism/lienard';
import { atRest, carry, chase, evenRings, evenSpokes, sentAlong, type Carried } from '@/lib/electromagnetism/threads';
import { add, cross, dot, norm, scale, sub, type V3 } from '@/lib/electromagnetism/vec';

/** A looping path in space that reaches about 0.8 of the speed of light */
const momentum = (t: number, flat = false): V3 => [1.1 * Math.sin(1.7 * t), 0.8 * Math.sin(2.3 * t), flat ? 0 : 0.7 * Math.sin(1.1 * t)];
function travel(until: number, dt: number, flat = false): Carried[] {
  const path = [atRest([0, 0, 0])];
  for (let i = 1; i * dt <= until + 1e-9; i++) path.push(carry(path[i - 1], momentum(i * dt, flat), dt));
  return path;
}
/** The exact field in space, written out from the textbook form (Jackson, equation 14.14) */
function field(c: Carried, a: V3, at: V3): V3 {
  const away = sub(at, c.r);
  const R = norm(away);
  const n = scale(away, 1 / R);
  const k = 1 - dot(n, c.v);
  const lean = sub(n, c.v);
  const near = scale(lean, (1 - dot(c.v, c.v)) / (k ** 3 * R * R));
  return add(near, scale(cross(n, cross(lean, a)), 1 / (k ** 3 * R)));
}
const LINES: V3[] = [[1, 0, 0], [0, 0.6, 0.8], [-0.48, 0.64, -0.6], [0.36, -0.48, 0.8]];

describe('field lines drawn from the past of the charge', () => {
  it('run along the Liénard–Wiechert field everywhere', () => {
    const dt = 0.001;
    const path = travel(6, dt);
    const now = 6;
    for (const e of LINES) for (let i = 200; i < path.length - 200; i += 370) {
      const place = (j: number) => add(path[j].r, scale(sentAlong(path[j], e), now - path[j].t));
      const along = sub(place(i - 1), place(i + 1));
      const E = field(path[i], scale(sub(path[i + 1].v, path[i - 1].v), 1 / (2 * dt)), place(i));
      expect(dot(along, E) / (norm(along) * norm(E))).toBeGreaterThan(1 - 1e-6);
    }
  });

  it('agree with the lines and the field of the module’s own plane version', () => {
    const dt = 0.002;
    const path = travel(4, dt, true);
    const flat = (c: Carried, a: V3): Moment => ({ t: c.t, x: c.r[0], y: c.r[1], vx: c.v[0], vy: c.v[1], ax: a[0], ay: a[1] });
    const slope = (i: number) => scale(sub(path[Math.min(i + 1, path.length - 1)].v, path[Math.max(i - 1, 0)].v), 1 / (dt * (i > 0 && i < path.length - 1 ? 2 : 1)));
    let n: [number, number] = [0.6, 0.8];
    for (let i = 1; i < path.length; i++) n = turnLine(n, flat(path[i - 1], slope(i - 1)), flat(path[i], slope(i)), dt);
    const mine = sentAlong(path[path.length - 1], [0.6, 0.8, 0]);
    expect(mine[0]).toBeCloseTo(n[0], 4);
    expect(mine[1]).toBeCloseTo(n[1], 4);
    expect(mine[2]).toBeCloseTo(0, 12);

    const c = path[1300];
    const at = add(c.r, [2, -3, 0]);
    const theirs = lienardWiechert(flat(c, slope(1300)), at[0], at[1]);
    const here = field(c, slope(1300), at);
    expect(here[0]).toBeCloseTo(theirs.near[0] + theirs.far[0], 10);
    expect(here[1]).toBeCloseTo(theirs.near[1] + theirs.far[1], 10);
  });

  it('turn at a rate that gives the strength of the wave: R·E = −n′/γ²(1 − n·v)³', () => {
    const dt = 0.0005;
    const path = travel(3, dt);
    for (const e of LINES) for (const i of [900, 2600, 5200]) {
      const c = path[i];
      const n = sentAlong(c, e);
      const turning = scale(sub(sentAlong(path[i + 1], e), sentAlong(path[i - 1], e)), 1 / (2 * dt));
      const a = scale(sub(path[i + 1].v, path[i - 1].v), 1 / (2 * dt));
      const k = 1 - dot(n, c.v);
      const wave = scale(cross(n, cross(sub(n, c.v), a)), 1 / k ** 3);
      const said = scale(turning, -(1 - dot(c.v, c.v)) / k ** 3);
      expect(norm(sub(wave, said))).toBeLessThan(1e-4 * (1 + norm(wave)));
    }
  });

  it('keep their axes square to one another and to the motion', () => {
    const c = travel(40, 0.0125).pop()!;
    const by = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] - a[3] * b[3];
    expect(by(c.u, c.u)).toBeCloseTo(-1, 9);
    c.axes.forEach((a, i) => {
      expect(by(a, c.u)).toBeCloseTo(0, 9);
      c.axes.forEach((b, j) => expect(by(a, b)).toBeCloseTo(i === j ? 1 : 0, 9));
    });
  });
});

describe('a charge that follows a hand', () => {
  it('stays below its top speed however far the hand jumps, and arrives', () => {
    let c = atRest([0, 0, 0]);
    let fastest = 0;
    for (let i = 0; i < 2400; i++) {
      c = chase(c, [6, -4, 1], 6, 0.0125, 0.9);
      fastest = Math.max(fastest, norm(c.v));
    }
    expect(fastest).toBeGreaterThan(0.6);
    expect(fastest).toBeLessThan(0.9);
    expect(norm(sub(c.r, [6, -4, 1]))).toBeLessThan(1e-3);
  });
});

it.each([['rings', evenRings(12, 40)], ['spokes', evenSpokes(480)]])('shares the %s out evenly over a sphere', (_, d) => {
  const sum = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < d.length; i += 3) {
    expect(Math.hypot(d[i], d[i + 1], d[i + 2])).toBeCloseTo(1, 6);
    for (let k = 0; k < 3; k++) { sum[k] += d[i + k]; sum[3 + k] += d[i + k] ** 2; }
  }
  const n = d.length / 3;
  for (let k = 0; k < 3; k++) {
    expect(sum[k] / n).toBeCloseTo(0, 2);
    expect(sum[3 + k] / n).toBeCloseTo(1 / 3, 2);
  }
});
