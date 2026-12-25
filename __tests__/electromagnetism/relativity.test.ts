import { describe, expect, it } from 'vitest';
import { aberrate, between, follow, joltPath, lienardWiechert, radiatedPower, retarded, sheet, steadyField, thrown, turnLine, type Moment, type Path } from '@/lib/electromagnetism/lienard';
import { analyse, focus, pattern, steer } from '@/lib/electromagnetism/arrays';
import { boostEvent, boostFields, coilVolts, copperDrift, invariants, simplestFrame, trackIn, viewWire } from '@/lib/electromagnetism/boost';
import { cross, norm, scale, type V3 } from '@/lib/electromagnetism/vec';
import type { Vec } from '@/lib/electromagnetism/charges';

/** A smooth wiggle: x = A sin(ωt). */
const wiggle = (A: number, w: number, t1: number, dt = 0.01): Path => ({
  dt,
  samples: Array.from({ length: Math.round(t1 / dt) + 1 }, (_, i): Moment => {
    const t = i * dt;
    return { t, x: A * Math.sin(w * t), y: 0, vx: A * w * Math.cos(w * t), vy: 0, ax: -A * w * w * Math.sin(w * t), ay: 0 };
  }),
});

describe('Liénard and Wiechert', () => {
  it('gives Heaviside’s pancake for steady motion', () => {
    const v = 0.8;
    const p: Path = { dt: 1, samples: [0, 1].map((t) => ({ t, x: v * t, y: 0, vx: v, vy: 0, ax: 0, ay: 0 })) };
    for (const [x, y] of [[2, 1], [0.8, 1.5], [-3, 0.4]]) {
      const m = retarded(p, x, y, 1);
      expect(1 - m.t).toBeCloseTo(Math.hypot(x - m.x, y - m.y), 6);
      const f = lienardWiechert(m, x, y);
      const e = steadyField(v, x - v, y);
      expect(f.near[0]).toBeCloseTo(e[0], 5);
      expect(f.near[1]).toBeCloseTo(e[1], 5);
      expect(f.b).toBeCloseTo(v * e[1], 5);
    }
  });
  it('radiates the power Larmor and Liénard give', () => {
    // Flux of E² through a far sphere per unit of the charge's own time; the motion is along x, so the pattern is round it.
    const m: Moment = { t: 0, x: 0, y: 0, vx: 0.5, vy: 0, ax: 0.7, ay: 0 };
    let s = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const th = ((i + 0.5) / n) * Math.PI;
      const R = 1e6;
      const f = lienardWiechert(m, R * Math.cos(th), R * Math.sin(th));
      s += ((f.far[0] ** 2 + f.far[1] ** 2) * R * R * (1 - 0.5 * Math.cos(th)) * 2 * Math.PI * Math.sin(th) * Math.PI) / n;
    }
    expect(s / (4 * Math.PI) / ((2 / 3) * radiatedPower(m))).toBeCloseTo(1, 4);
  });
  it('sends out field lines that lie along the field, through every kink', () => {
    const p = wiggle(0.3, 2, 8);
    const t = 8;
    for (const a0 of [0.4, 1.3, 2.5]) {
      let n: Vec = aberrate(a0, p.samples[0].vx, 0);
      const line: Vec[] = [];
      p.samples.forEach((m, i) => {
        if (i) n = turnLine(n, p.samples[i - 1], m, p.dt);
        line.push([m.x + (t - m.t) * n[0], m.y + (t - m.t) * n[1]]);
      });
      for (let i = 50; i < 700; i += 50) {
        const [x, y] = line[i];
        const f = lienardWiechert(retarded(p, x, y, t), x, y);
        const E: Vec = [f.near[0] + f.far[0], f.near[1] + f.far[1]];
        const d: Vec = [line[i - 1][0] - line[i + 1][0], line[i - 1][1] - line[i + 1][1]];
        expect((E[0] * d[0] + E[1] * d[1]) / (Math.hypot(...E) * Math.hypot(...d))).toBeGreaterThan(0.9995);
      }
    }
  });
  it('follows the hand without passing light', () => {
    let m: Moment = { t: 0, x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 };
    let top = 0;
    for (let i = 0; i < 4000; i++) {
      m = follow(m, i % 200 < 100 ? 50 : -50, 0, 3, 0.01);
      top = Math.max(top, Math.hypot(m.vx, m.vy));
      expect(Number.isFinite(m.x + m.ax)).toBe(true);
    }
    expect(top).toBeLessThan(0.9501);
    expect(top).toBeGreaterThan(0.7);
    for (let i = 0; i < 4000; i++) m = follow(m, 1, 2, 3, 0.01);
    expect(Math.hypot(m.x - 1, m.y - 2)).toBeLessThan(1e-3);
    expect(between({ dt: 1, samples: [m, { ...m, t: m.t + 1 }] }, m.t - 5).x).toBeCloseTo(m.x, 2);
  });
});

describe('aerial arrays', () => {
  const row = Array.from({ length: 8 }, (_, i) => ({ x: 0, y: (i - 3.5) / 2 }));
  it('steers, sharpens with length, and grows a rival when spread too wide', () => {
    const at = (angle: number, k = 1) => {
      const s = row.map((r) => ({ x: r.x, y: r.y * k }));
      const p = steer(s, angle);
      return s.map((r, i) => ({ ...r, phase: p[i] }));
    };
    expect(pattern(at(0.5), 0.5)).toBeCloseTo(1, 9);
    const b = analyse(at(0.5));
    expect(Math.min(Math.abs(b.peak - 0.5), Math.abs(b.peak - (Math.PI - 0.5)))).toBeLessThan(0.02);
    // The eight-element broadside beam is about 0.886 λ/L wide.
    expect(analyse(at(0)).width).toBeCloseTo(0.886 / 4, 1);
    expect(analyse(at(0, 2.4)).rivals).toBeGreaterThan(analyse(at(0)).rivals);
    const f = focus(row, 3, 1);
    const sum = row.reduce((s, r, i) => s + Math.cos(-2 * Math.PI * Math.hypot(3 - r.x, 1 - r.y) + f[i]), 0);
    expect(sum).toBeCloseTo(8, 9);
  });
});

describe('fields and frames', () => {
  const E: V3 = [3, -1, 2];
  const B: V3 = [0.5, 2, -1];
  it('keeps both invariants, and undoes itself', () => {
    const b: V3 = [0.3, -0.5, 0.4];
    const f = boostFields(E, B, b);
    invariants(f.E, f.cB).forEach((v, i) => expect(v).toBeCloseTo(invariants(E, B)[i], 9));
    const g = boostFields(f.E, f.cB, scale(b, -1));
    g.E.forEach((v, i) => expect(v).toBeCloseTo(E[i], 9));
  });
  it('finds the frame with only one field left', () => {
    const e: V3 = [0, 2, 0];
    const v = simplestFrame(e, [0, 0, 1]) as V3;
    expect(norm(boostFields(e, [0, 0, 1], v).cB)).toBeLessThan(1e-12);
    expect(simplestFrame(e, [0, 0, 2])).toBeNull();
    expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
  });
  it('gives the same push on a charge by a wire in every frame', () => {
    const lab = viewWire(1e-9, 0.4, 0.4, 0, 1e-9, 0.01);
    expect(lab.net).toBeCloseTo(0, 20);
    expect(lab.electric).toBeCloseTo(0, 12);
    const rest = viewWire(1e-9, 0.4, 0.4, 0.4, 1e-9, 0.01);
    expect(rest.magnetic).toBeCloseTo(0, 15);
    // Transverse force in the charge's own frame is γ times that in the laboratory.
    for (const frame of [-0.7, 0.1, 0.4, 0.8]) {
      const v = viewWire(1e-9, 0.4, 0.4, frame, 1e-9, 0.01);
      expect((v.total * v.gammaCharge) / (lab.total * lab.gammaCharge)).toBeCloseTo(1, 9);
    }
    // Negative charge drifting with the electrons is attracted by… a parallel current: check the sign.
    expect(viewWire(1e-9, 0.4, 0.4, 0, -1e-9, 0.01).total).toBeLessThan(0);
    expect(copperDrift(10, 1e-6) * 1000).toBeCloseTo(0.734, 2);
  });
});

describe('pictures of radiation', () => {
  it('shades the same wave the exact formula gives', () => {
    const p = { ...joltPath('turn', 0.6, 0.8, 9) };
    const out = new Float32Array(12);
    const at = (i: number, j: number): [number, number] => [-3 + 1.7 * i, -2.2 + 2.1 * j];
    const t = 5;
    sheet(p, t, 4, 3, at, out);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        const [x, y] = at(i, j);
        const m = retarded(p, x, y, t);
        const f = lienardWiechert(m, x, y);
        const R = Math.hypot(x - m.x, y - m.y);
        const n = [(x - m.x) / R, (y - m.y) / R];
        expect(Math.abs(out[j * 4 + i] - R * (n[0] * f.far[1] - n[1] * f.far[0]))).toBeLessThan(0.01);
      }
  });
  it('throws the energy of a slow stop sideways and of a fast turn forwards', () => {
    const slow = joltPath('stop', 0.02, 0.3, 0.3);
    expect(thrown(slow, 0) / thrown(slow, Math.PI / 2)).toBeLessThan(1e-6);
    expect(thrown(slow, Math.PI / 6) / thrown(slow, Math.PI / 2)).toBeCloseTo(0.25, 1);
    const back = joltPath('reverse', 0.02, 0.3, 0.3);
    expect(thrown(back, Math.PI / 2) / thrown(slow, Math.PI / 2)).toBeCloseTo(4, 1);
    const turn = joltPath('turn', 0.95, 0.3, 0.3);
    expect(thrown(turn, Math.PI / 4)).toBeGreaterThan(20 * thrown(turn, (5 * Math.PI) / 4));
  });
});

describe('one motion, many observers', () => {
  it('carries tracks and fields to a moving observer together', () => {
    // Work out the track in one frame and move it, or move the fields and work out the track there.
    const E: V3 = [0, 0.5, 0.2];
    const B: V3 = [0.1, 0, 1];
    const b: V3 = [0.4, 0.2, -0.3];
    const f = boostFields(E, B, b);
    const a = trackIn(E, B, [0, 0, 0], 600, 0.01).map((e) => boostEvent(e, b));
    const c = trackIn(f.E, f.cB, scale(b, -1), 600, 0.01);
    for (const i of [100, 350, 600]) a[i].forEach((v, k) => expect(v).toBeCloseTo(c[i][k], 6));
  });
  it('turns a drifting track into a circle in the right frame', () => {
    const E: V3 = [0, 0.4, 0];
    const B: V3 = [0, 0, 1];
    const v = simplestFrame(E, B) as V3;
    expect(v[0]).toBeCloseTo(0.4, 12);
    const f = boostFields(E, B, v);
    expect(norm(f.E)).toBeLessThan(1e-12);
    const r = trackIn(E, B, [0, 0, 0], 900, 0.01).map((e) => boostEvent(e, v));
    // Radius γv/B′.
    const R = 0.4 / Math.sqrt(1 - 0.16) / norm(f.cB);
    const ys = r.map((e) => e[2]);
    expect((Math.max(...ys) - Math.min(...ys)) / 2).toBeCloseTo(R, 3);
  });
  it('gives a coil a voltage that depends only on the relative motion', () => {
    const both = coilVolts(1, 0.03, 0.02, 0.7, 0.7);
    expect(Math.abs(both.electric + both.magnetic)).toBeLessThan(1e-6 * Math.abs(both.electric));
    const one = coilVolts(1, 0.03, 0.02, -0.5, 0);
    const two = coilVolts(1, 0.03, 0.02, 0, 0.5);
    expect(one.magnetic).toBe(0);
    expect(Math.abs(one.electric / two.magnetic - 1)).toBeLessThan(1e-6);
  });
});
