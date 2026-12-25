import { describe, expect, it } from 'vitest';
import { classify, distances, flatUniverse, growth, hubbleGyr, OURS, redshiftAt, timeAt, timeline } from '@/lib/cosmology/universe';
import { comoving, history } from '@/lib/relativity/cosmology';
import { fateGrid, lifeOf, momentAt } from '@/lib/cosmology/build';
import { sigma8, transfer } from '@/lib/cosmology/structure';
import { makeGrower, plant, ripplesOf, sizeAt, STEPS } from '@/lib/cosmology/web';
import { measurePower, seedBox, stepBox, transformMesh } from '@/lib/cosmology/nbody';
import { matterTransfer } from '@/lib/cosmology/boltzmann';
import { PLANCK, thermal } from '@/lib/cosmology/recombination';

const T = timeline(OURS)!;
const g = hubbleGyr(OURS.h0);
describe('times and distances', () => {
  it('gives our universe its age, edge and event horizon', () => {
    expect(T.t[T.now] * g).toBeCloseTo(13.79, 1);
    expect(T.eta[T.now] * g).toBeGreaterThan(45.5);
    expect(T.eta[T.now] * g).toBeLessThan(46.8);
    expect(T.future * g).toBeGreaterThan(16);
    expect(T.future * g).toBeLessThan(17.5);
  });
  it('agrees with closed forms: matter only, and Milne’s empty universe', () => {
    const eds = timeline({ matter: 1, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 70 })!;
    expect(eds.t[eds.now]).toBeCloseTo(2 / 3, 5);
    expect(eds.eta[eds.now]).toBeCloseTo(2, 4);
    expect(eds.future).toBe(Infinity);
    expect(distances(eds, 1.25).angular / hubbleGyr(70)).toBeCloseTo((2 * (1 - 1 / Math.sqrt(2.25))) / 2.25, 4);
    const milne = timeline({ matter: 0, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 70 })!;
    expect(milne.t[milne.now]).toBeCloseTo(1, 5);
    expect(distances(milne, 1).luminosity / hubbleGyr(70)).toBeCloseTo(1.5, 4);
  });
  it('agrees with the relativity module’s own integrals', () => {
    const [chi] = comoving(OURS, [3]);
    expect(distances(T, 3).now / g).toBeCloseTo(chi, 4);
    expect(T.t[T.now]).toBeCloseTo(history(OURS).age, 2);
    expect(redshiftAt(T, distances(T, 7).now)).toBeCloseTo(7, 2);
    expect(redshiftAt(T, 60)).toBe(Infinity);
    expect(timeAt(T, 1)).toBeCloseTo(T.t[T.now], 8);
  });
  it('sorts universes by their fate', () => {
    expect(classify(1.5, 0)).toMatchObject({ bang: true, fate: 'crunch' });
    expect(classify(0.3, 0.7)).toMatchObject({ bang: true, fate: 'forever' });
    expect(classify(0.3, -0.2)).toMatchObject({ bang: true, fate: 'crunch' });
    expect(classify(0.1, 1.8).bang).toBe(false);
    expect(classify(2, 0.02).fate).toBe('crunch');
    expect(classify(2, 0.5).fate).toBe('forever');
    for (const [m, l] of [[0.3, 1.5], [0.3, 1.72], [0.1, 1.4], [1, 0.5], [3, 0.1], [0.5, 1.9]]) {
      const u = { matter: m, radiation: 0, dark: l, w0: -1, wa: 0, h0: 70 };
      expect(classify(m, l).bang, `${m} ${l}`).toBe(history(u, 40).beginning === 'bang');
      expect(classify(m, l).fate, `${m} ${l}`).toBe(history(u, 40).ending === 'crunch' ? 'crunch' : 'forever');
    }
  });
});
describe('growth of ripples', () => {
  it('is a itself in a universe of matter, and stalls in ours', () => {
    const [q] = growth({ matter: 1, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 70 }, [1]);
    expect(q.d).toBeCloseTo(1, 4);
    expect(q.f).toBeCloseTo(1, 4);
    const [o] = growth(OURS, [1]);
    expect(o.f).toBeCloseTo(0.3153 ** 0.55, 2);
    expect(o.d).toBeCloseTo(0.79, 1);
  });
  const mix = { matter: 0.3153, baryons: 0.0493, h: 0.6736, streaming: 0 };
  it('gives Planck’s σ8 of 0.811', () => {
    expect(Math.abs(sigma8(ripplesOf(OURS, mix)) - 0.811)).toBeLessThan(0.03);
  });
  it('has the transfer function that our Boltzmann solver finds', () => {
    const t = thermal(PLANCK);
    const ks = [0.002, 0.02, 0.1, 0.3];
    const m = matterTransfer(t, ks).map((d, i) => d / ks[i] ** 2);
    ks.forEach((k, i) => expect(m[i] / m[0] / (transfer(k / 0.6736, mix) / transfer(ks[0] / 0.6736, mix)), String(k)).toBeCloseTo(1, 0.9));
  });
});
describe('the particle-mesh simulation', () => {
  it('transforms there and back', () => {
    const re = Float64Array.from({ length: 512 }, (_, i) => Math.sin(i * i));
    const im = new Float64Array(512);
    const c = Float64Array.from(re);
    transformMesh(re, im, 8, 3);
    transformMesh(re, im, 8, 3, true);
    re.forEach((v, i) => expect(v).toBeCloseTo(c[i], 10));
  });
  it.each([2, 3] as const)('grows gentle ripples as linear theory says, in %i dimensions, and keeps momentum', (dim) => {
    const side = dim === 2 ? 64 : 32;
    for (const u of [flatUniverse(1), flatUniverse(0.3)]) {
      const b = seedBox(dim, side, 2 * side, u, (k) => (k < 5 ? 1e-4 : 0), 3, 0.05);
      const start = measurePower(b).filter((q) => q.k < 4.5);
      for (let i = 1; i <= 40; i++) stepBox(b, 0.05 * 20 ** (i / 40));
      const end = measurePower(b).filter((q) => q.k < 4.5);
      const [d0, d1] = growth(u, [0.05, 1]);
      const want = d1.d / d0.d;
      start.forEach((s, i) => expect(Math.abs(Math.sqrt(end[i].power / s.power) / want - 1)).toBeLessThan(dim === 2 ? 0.03 : 0.08));
      const push = [0, 0, 0];
      let size = 0;
      b.p.forEach((v, i) => {
        push[i % dim] += v;
        size += Math.abs(v);
      });
      expect(Math.max(...push.map(Math.abs)) / size).toBeLessThan(1e-4);
      expect(b.density.reduce((s, v) => s + v, 0)).toBeCloseTo(0, 6);
    }
  });
  it('gives the ripples it is asked for', () => {
    const b = seedBox(2, 128, 128, flatUniverse(1), () => 1e-4, 5, 0.9999);
    const p = measurePower(b).filter((q) => q.k > 8 && q.k < 20);
    expect(p.reduce((s, q) => s + q.power, 0) / p.length / 1e-4).toBeCloseTo(1, 0.5);
  });
});

describe('building universes', () => {
  it('gives ours its known age and horizons', () => {
    const l = lifeOf({ matter: 0.315, dark: 0.685, radiation: 9.2e-5, w0: -1, wa: 0, h0: 67.4 });
    expect(l.a[l.now]).toBe(1);
    expect(l.seen[l.now]).toBeGreaterThan(45);
    expect(l.seen[l.now]).toBeLessThan(47.5);
    // The event horizon is about 16.6 billion light years away today.
    expect(l.reach[l.now]).toBeGreaterThan(16);
    expect(l.reach[l.now]).toBeLessThan(17.2);
  });
  it('knows which universes have horizons', () => {
    const make = (matter: number, dark: number, w0 = -1) => lifeOf({ matter, dark, radiation: 9.2e-5, w0, wa: 0, h0: 67.4 });
    expect(make(1, 0).reach[make(1, 0).now]).toBeNaN();
    expect(make(0.2, 1.8).seen[0]).toBeNaN();
    expect(make(2.4, 0).history.ending).toBe('crunch');
    expect(make(0.3, 0.7, -1.7).history.ending).toBe('rip');
    const m = make(1, 0);
    expect(momentAt(m, 0)).toBe(m.now);
    // Matter only: the visible radius is three times the age, or a little less with some light.
    expect(Math.abs(m.seen[m.now] / m.history.age / (977.792 / 67.4) - 2.97)).toBeLessThan(0.06);
  });
  it('draws the map of fates with its known landmarks', () => {
    const n = 50;
    const g = fateGrid(n, n);
    const at = (m: number, d: number) => g.fate[Math.floor(((d + 1) / 3.5) * n) * n + Math.floor((m / 2.5) * n)];
    expect(at(0.3, 0.7)).toBe('forever');
    expect(at(2, 0)).toBe('crunch');
    expect(at(0.5, -0.5)).toBe('crunch');
    expect(at(0.1, 2)).toBe('bounce');
  });
});

describe('the cosmic web', () => {
  it('hands over from the formula to the full solver without a jump', () => {
    const at = (baryons: number) => ripplesOf(flatUniverse(0.14), { matter: 0.14, baryons, h: 0.674, streaming: 0 });
    const [formula, solver] = [at(0.0489), at(0.0491)];
    for (const k of [0.02, 0.3, 1, 2]) expect(Math.abs(Math.sqrt(solver(k) / formula(k)) - 1), `k ${k}`).toBeLessThan(0.12);
  });
  it('hardly forms without dark matter, and does with it', () => {
    const plan = (matter: number) => ({ dim: 2 as const, side: 64, mesh: 64, width: 100, u: flatUniverse(matter), mix: { matter, baryons: 0.049, h: 0.674, streaming: 0 }, loud: 1, seed: 4 });
    const [bare, ours] = [plan(0.049), plan(0.314)].map((p) => sigma8(ripplesOf(p.u, p.mix)));
    expect(bare).toBeLessThan(0.25);
    expect(ours).toBeGreaterThan(0.75);
    const start = plant(plan(0.314));
    const grow = makeGrower();
    // In portions, as the page asks for them.
    expect(grow({ id: 1, plans: [plan(0.314)], to: 0 }).step).toBe(0);
    expect(grow({ id: 2, to: 30 }).step).toBe(30);
    const last = grow({ id: 3, to: STEPS + 5 });
    expect([last.id, last.step, sizeAt(last.step)]).toEqual([3, STEPS, expect.closeTo(1, 9)]);
    const end = last.frames[0];
    expect(end.picture.length).toBe(4 * end.mesh ** 2);
    expect(end.picture.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
    const rms = (d: ArrayLike<number>) => Math.sqrt(Array.from(d).reduce((s, v) => s + v * v, 0) / d.length);
    expect(rms(end.density)).toBeGreaterThan(10 * rms(start.density));
    expect(grow({ id: 4, plans: [plan(0.049)], to: STEPS }).frames[0].density.every(Number.isFinite)).toBe(true);
  });
});
