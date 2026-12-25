import { describe, expect, it } from 'vitest';
import { C } from '@/lib/electromagnetism/constants';
import { EARTH_FIELD, EARTH_RADIUS, SPECIES, boris, bottleField, cyclotronHertz, earthField, kineticMeV, lossCone, mirrorLatitude, mirrorRatio, moment, momentumOf, rigidityGV, runCyclotron, stormerCutoff, traceArrival, type Particle } from '@/lib/electromagnetism/particles';
import { norm, scale, type V3 } from '@/lib/electromagnetism/vec';

const qm = SPECIES.proton.q / SPECIES.proton.m;

describe('the Boris push', () => {
  it('goes round a circle of the right size and keeps its energy', () => {
    const u = momentumOf('proton', 5);
    const p: Particle = { x: [0, 0, 0], u: [u, 0, 0] };
    const B = 1.5;
    const R = (u * C) / (qm * B);
    const T = (2 * Math.PI * Math.sqrt(1 + u * u)) / (qm * B);
    let far = 0;
    for (let i = 0; i < 4000; i++) {
      boris(p, qm, T / 400, () => null, () => [0, 0, B]);
      far = Math.max(far, Math.hypot(p.x[0], p.x[1]));
    }
    expect(far / (2 * R)).toBeCloseTo(1, 3);
    expect(Math.hypot(p.x[0], p.x[1]) / R).toBeLessThan(1e-3);
    expect(kineticMeV('proton', p.u)).toBeCloseTo(5, 9);
  });
  it('drifts at E/B in crossed fields', () => {
    const p: Particle = { x: [0, 0, 0], u: [0, 0, 0] };
    const T = (2 * Math.PI) / qm;
    for (let i = 0; i < 2000; i++) boris(p, qm, T / 200, () => [0, 1e5, 0], () => [0, 0, 1]);
    expect(p.x[0] / (10 * T) / 1e5).toBeCloseTo(1, 3);
  });
});

describe('trapping', () => {
  it('holds a steep particle in a bottle and lets a shallow one out', () => {
    const b = { a: 0.2, half: 0.3, I: 4e5 };
    expect(mirrorRatio(b)).toBeGreaterThan(2);
    const run = (pitch: number) => {
      const u = momentumOf('proton', 0.002);
      const p: Particle = { x: [0.01, 0, 0], u: [0, u * Math.sin(pitch), u * Math.cos(pitch)] };
      const m0 = moment(p.u, bottleField(b, p.x));
      let far = 0;
      let drift = 0;
      for (let i = 0; i < 60000 && Math.abs(p.x[2]) < 0.6; i++) {
        boris(p, qm, 2e-10, () => null, (x) => bottleField(b, x));
        far = Math.max(far, Math.abs(p.x[2]));
        if (Math.abs(p.x[2]) < 0.3) drift = Math.max(drift, Math.abs(moment(p.u, bottleField(b, p.x)) / m0 - 1));
      }
      return { far, drift };
    };
    const kept = run(1.2);
    expect(kept.far).toBeLessThan(0.3);
    expect(kept.drift).toBeLessThan(0.15);
    expect(run(0.3).far).toBeGreaterThan(0.55);
  });
  it('has the Earth’s field double at the poles, and follows a dipole field line', () => {
    expect(norm(earthField([1, 0, 0]))).toBeCloseTo(EARTH_FIELD, 12);
    expect(earthField([1, 0, 0])[2]).toBeGreaterThan(0);
    expect(norm(earthField([0, 0, 1])) / EARTH_FIELD).toBeCloseTo(2, 9);
    const L = 4;
    const lat = Math.acos(Math.sqrt(1 / L));
    expect(mirrorLatitude(lossCone(L))).toBeCloseTo(lat, 6);
  });
  it('bounces and drifts a belt proton at the known rates', () => {
    const L = 3;
    const MeV = 10;
    const alpha = Math.PI / 4;
    const u = momentumOf('proton', MeV);
    const p: Particle = { x: [L, 0, 0], u: [0, u * Math.sin(alpha), u * Math.cos(alpha)] };
    const dt = 1e-3;
    let crossings = 0;
    let first = 0;
    let last = 0;
    let turn = 0;
    let angle = 0;
    let top = 0;
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const z = p.x[2];
      const v: V3 = [...p.x];
      // Work in Earth radii: dividing the field's length scale is the same as shrinking the step in space.
      const m: Particle = { x: scale(p.x, EARTH_RADIUS), u: p.u };
      boris(m, qm, dt, () => null, (x) => earthField(scale(x, 1 / EARTH_RADIUS)));
      p.x = scale(m.x, 1 / EARTH_RADIUS);
      turn += Math.atan2(v[0] * p.x[1] - v[1] * p.x[0], v[0] * p.x[0] + v[1] * p.x[1]);
      angle = turn;
      top = Math.max(top, Math.atan2(p.x[2], Math.hypot(p.x[0], p.x[1])));
      if (z < 0 && p.x[2] >= 0) {
        crossings++;
        if (!first) first = i;
        last = i;
      }
    }
    const v = (u / Math.sqrt(1 + u * u)) * C;
    const bounce = ((last - first) * dt) / (crossings - 1);
    const theory = ((4 * L * EARTH_RADIUS) / v) * (1.3 - 0.56 * Math.sin(alpha));
    expect(bounce / theory).toBeGreaterThan(0.9);
    expect(bounce / theory).toBeLessThan(1.1);
    // Protons drift west (clockwise seen from the north); a round trip takes about 43.8/(L E) minutes at 90°.
    expect(angle).toBeLessThan(0);
    const minutes = ((2 * Math.PI) / Math.abs(angle)) * ((N * dt) / 60);
    expect(minutes / (43.8 / (L * MeV))).toBeGreaterThan(0.9);
    expect(minutes / (43.8 / (L * MeV))).toBeLessThan(1.4);
    expect(Math.abs(top - mirrorLatitude(alpha))).toBeLessThan(0.06);
    expect(kineticMeV('proton', p.u)).toBeCloseTo(MeV, 8);
  });
  it('gives Størmer’s cutoff of about 14 GV at the equator', () => {
    expect(stormerCutoff(0)).toBeGreaterThan(13.5);
    expect(stormerCutoff(0)).toBeLessThan(15);
    expect(rigidityGV('proton', 1e5)).toBeCloseTo(100.9, 0);
  });
  it('finds the same cutoff by following paths, and a positive ray that comes more easily from the west', () => {
    const at = (lat: number): V3 => [1.00001 * Math.cos(lat), 0, 1.00001 * Math.sin(lat)];
    for (const lat of [0, 0.5]) {
      const R = stormerCutoff(lat);
      // Straight down. Just above the cutoff some paths are still blocked, so stay clear of it.
      expect(traceArrival(R * 1.35, at(lat), scale(at(lat), -1)).from).toBe('space');
      expect(traceArrival(R * 0.75, at(lat), scale(at(lat), -1)).from).not.toBe('space');
    }
    // At x = 1 on the equator, east is +y. Flying east means having come from the west.
    const slant = (east: number): V3 => [-1, east, 0];
    expect(traceArrival(12, at(0), slant(1)).from).toBe('space');
    expect(traceArrival(12, at(0), slant(-1)).from).not.toBe('space');
  });
});

describe('the cyclotron', () => {
  it('reaches the energy its radius allows when in tune, and not when out of tune', () => {
    const c = { B: 1.4, volts: 40000, hertz: cyclotronHertz(1.4), gap: 0.006, radius: 0.12 };
    const good = runCyclotron(c, 0);
    expect(good.out).toBe(true);
    const u = (qm * c.B * c.radius) / C;
    // The circles are not quite centred on the machine, so the edge is met a little early.
    const share = good.MeV[good.MeV.length - 1] / kineticMeV('proton', [u, 0, 0]);
    expect(share).toBeGreaterThan(0.8);
    expect(share).toBeLessThan(1.05);
    const bad = runCyclotron({ ...c, hertz: c.hertz * 1.12 }, 0, 20000);
    expect(bad.out).toBe(false);
  });
});
