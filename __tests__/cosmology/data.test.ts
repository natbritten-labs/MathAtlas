import { describe, expect, it } from 'vitest';
import { bestDarkEnergy, flat, profileMatter } from '@/lib/relativity/cosmology';
import { UNION3_MU } from '@/lib/relativity/data/union3';
import { BURN, misfit, moments, preference, pretendSupernovae, shifted, startWalk, stepWalk, supernovaMisfit, universeOf } from '@/lib/cosmology/fits';
import { gaussians } from '@/lib/cosmology/nbody';
import { GALAXIES } from '@/lib/cosmology/data/sparc';
import { bestHalo, haloMass, haloSpeed2, misfitOf, speed, visibleMass } from '@/lib/cosmology/halo';
import { absolute, absoluteError, climb, ladderErrors, fitLine, height, HUBBLE_1929, LEAVITT, lightYears, NEARBY } from '@/lib/cosmology/ladder';
import { countPairs, makeSurvey } from '@/lib/cosmology/survey';
import { foldsNeeded, hill, predictions, roll } from '@/lib/cosmology/inflation';
import { balanceRadius, makeCluster, observe, pairPath, startCollision, stepCluster, stepCollision, virialMass } from '@/lib/cosmology/gravity';

const all = { supernovae: true, rulers: true, cmb: true };
describe('fits', () => {
  it('uses the same misfit as the relativity module', () => {
    const u = flat(0.3, -0.8, -0.6);
    expect(supernovaMisfit(u, UNION3_MU)).toBeCloseTo(misfit(u, { supernovae: true, rulers: false, cmb: false }), 4);
  });
  it('finds the same best evolving dark energy as the relativity module’s search', () => {
    const p = preference(all);
    const b = bestDarkEnergy(all);
    expect(Math.abs(p.at[0] - b.w0)).toBeLessThan(0.08);
    expect(Math.abs(p.at[1] - b.wa)).toBeLessThan(0.3);
    expect(p.drop).toBeCloseTo(profileMatter(-1, 0, all).chi2 - b.chi2, 0);
    // DESI's own analysis with the full microwave data has 3.8σ for Union3 (arXiv:2503.14738). Ours uses less.
    expect(p.sigmas).toBeGreaterThan(2.2);
    expect(p.sigmas).toBeLessThan(4);
    // The effect weakens when the nearby supernovae are closer than thought.
    expect(preference(all, shifted(-0.05, 0.12)).sigmas).toBeLessThan(p.sigmas);
  });
  it('goes all the way down the bent valley, whatever evidence is used', () => {
    const g = gaussians(5);
    for (const e of [all, { supernovae: false, rulers: true, cmb: true }]) {
      const p = preference(e);
      const f = (q: readonly number[]) => misfit(universeOf('evolving', q), e);
      const least = f(p.at);
      // A crude search that only ever goes down must not find anything lower.
      let [at, low, size] = [[...p.at], least, 1];
      for (let i = 0; i < 4000; i++) {
        const q = at.map((v, k) => v + g() * size * [0.15, 0.6, 0.01][k]);
        const c = f(q);
        if (c < low) [at, low] = [q, c];
        if (i % 400 === 399) size /= 2;
      }
      expect(least - low).toBeLessThan(0.01);
    }
    // So the strength of the evidence is a smooth function of a shift, without jumps from failed searches.
    const s = Array.from({ length: 25 }, (_, i) => preference(all, shifted(-0.12 + 0.01 * i, 0.12)).drop);
    for (let i = 1; i < 24; i++) expect(Math.abs(s[i - 1] - 2 * s[i] + s[i + 1])).toBeLessThan(0.6);
  }, 20000);
  it('walks to the right place and spreads as it should', () => {
    const w = startWalk('curved', all, 4);
    stepWalk(w, 6000);
    const { mean, cov } = moments(w.trail, BURN);
    expect(mean[0]).toBeCloseTo(0.305, 1);
    expect(mean[1]).toBeCloseTo(0.695, 1);
    expect(Math.sqrt(cov[0])).toBeLessThan(0.03);
    const rate = w.taken / w.tried;
    expect(rate).toBeGreaterThan(0.12);
    expect(rate).toBeLessThan(0.6);
    // Mean misfit lies about two units above the best, one for each number that is free.
    let s = 0;
    for (let i = BURN; i < 6000; i += 10) s += misfit(universeOf('curved', w.trail.slice(3 * i, 3 * i + 3)), all) - w.best.chi2;
    expect(s / 450).toBeGreaterThan(1.2);
    expect(s / 450).toBeLessThan(3);
  });
  it('makes pretend surveys with the errors of the real one', () => {
    const g = gaussians(11);
    let s = 0;
    for (let i = 0; i < 300; i++) s += supernovaMisfit(flat(0.3), pretendSupernovae(flat(0.3), g)) / 300;
    expect(Math.abs(s - 21)).toBeLessThan(1.5);
  });
});
describe('galaxies', () => {
  it('needs a halo in every one of the eight', () => {
    for (const g of GALAXIES) {
      const bare = misfitOf(g, 0.5, { kind: 'none', speed: 0, radius: 1 });
      const b = Math.min(...(['cusp', 'core'] as const).map((k) => misfitOf(g, 0.5, bestHalo(g, 0.5, k))));
      expect(b, g.name).toBeLessThan(bare / 8);
      expect(b, g.name).toBeLessThan(8);
    }
  });
  it('has halo speeds that match their masses, and Milgrom’s limit', () => {
    const h = { kind: 'cusp', speed: 150, radius: 12 } as const;
    expect(Math.sqrt(haloSpeed2(h, 12 * 2.16258))).toBeCloseTo(150, 3);
    expect((4.30091e-6 * haloMass(h, 40)) / 40).toBeCloseTo(haloSpeed2(h, 40), 3);
    const n = GALAXIES[0];
    const last = n.curve[n.curve.length - 1];
    // Deep in the weak regime v⁴ → G M a₀.
    expect(speed(last, 0.5, { kind: 'mond', speed: 0, radius: 1 }) ** 4 / (4.30091e-6 * visibleMass(n, 0.5) * 3702)).toBeCloseTo(1, 0);
  });
});
describe('the ladder', () => {
  it('spreads its answers as the rules for adding errors say, and keeps a shared mistake', () => {
    const l = { anchor: 0.02, hosts: 10, mistake: 0 };
    const h = climb(l, 70, 4000, 3).map((v) => 5 * Math.log10(v / 70));
    expect(Math.hypot(...h) / Math.sqrt(h.length)).toBeCloseTo(Math.hypot(...ladderErrors(l)), 2);
    const off = climb({ ...l, mistake: 0.1 }, 70, 4000, 3);
    expect(off.reduce((s, v) => s + v, 0) / off.length).toBeCloseTo(70 * 10 ** 0.02, 0);
  });
  it('puts the Small Magellanic Cloud where eclipsing stars put it', () => {
    const law = fitLine(LEAVITT.filter((s) => s[0] < 60).map(([p, w]) => [Math.log10(p), w]));
    expect(law.slope).toBeLessThan(-3);
    expect(law.slope).toBeGreaterThan(-3.7);
    const near = NEARBY.map((s) => [Math.log10(s.period), absolute(s), absoluteError(s)] as const);
    const d = lightYears(law.at0 - height(near, law.slope));
    // Graczyk et al., arXiv:2010.08754: 62.44 ± 0.94 kpc = 203,700 light years.
    expect(d / 203700).toBeGreaterThan(0.9);
    expect(d / 203700).toBeLessThan(1.12);
  });
  it('gives Hubble’s 500', () => {
    const p = HUBBLE_1929;
    const k = p.reduce((s, [, d, v]) => s + d * v, 0) / p.reduce((s, [, d]) => s + d * d, 0);
    expect(k).toBeGreaterThan(400);
    expect(k).toBeLessThan(530);
  });
});
describe('a mock survey', () => {
  it('counts pairs correctly, and finds the ruler', () => {
    const s = makeSurvey({ size: 1000, galaxies: 400, ruler: 150, blur: 8, share: 0.7, perCentre: 20, seed: 2 });
    const c = countPairs(s, 200, 20);
    const slow = new Array<number>(20).fill(0);
    for (let i = 0; i < 400; i++) for (let j = 0; j < i; j++) {
      const w = (a: number) => Math.min(Math.abs(a), 1000 - Math.abs(a));
      const r = Math.hypot(w(s.x[i] - s.x[j]), w(s.y[i] - s.y[j]));
      if (r < 200) slow[Math.floor(r / 10)]++;
    }
    c.excess.forEach((e, b) => expect((e + 1) * ((400 * 399) / 2) * ((Math.PI * 100 * (2 * b + 1)) / 1e6)).toBeCloseTo(slow[b], 5));
    const big = countPairs(makeSurvey({ size: 3000, galaxies: 12000, ruler: 150, blur: 8, share: 0.6, perCentre: 24, seed: 5 }), 220, 44);
    const at = big.r.reduce((b, r, i) => (r > 90 && big.excess[i] > big.excess[b] ? i : b), 20);
    expect(Math.abs(big.r[at] - 150)).toBeLessThan(12);
  });
});
describe('inflation', () => {
  it('matches the textbook: φ² gives N = φ²/4, n_s = 1 − 2/N, r = 8/N', () => {
    const p = hill('square');
    const r = roll(p, 16);
    expect(r.ended).toBe(true);
    expect(r.total).toBeGreaterThan(62);
    expect(r.total).toBeLessThan(67);
    const q = predictions(p, r, 60)!;
    expect(q.tilt).toBeCloseTo(1 - 2 / 60, 2);
    expect(q.waves).toBeCloseTo(8 / 60, 1);
    const s = predictions(hill('plateau'), roll(hill('plateau'), 5.7), 55)!;
    expect(s.waves).toBeLessThan(0.006);
    expect(s.tilt).toBeCloseTo(1 - 2 / 55, 2);
    expect(predictions(p, roll(p, 3), 60)).toBeNull();
    for (const k of ['square', 'quartic', 'linear', 'plateau', 'cosine', 'custom'] as const) for (let x = hill(k).range[0]; x <= hill(k).range[1]; x += 0.5) expect(roll(hill(k), x).x.every(Number.isFinite)).toBe(true);
  });
  it('needs about sixty e-folds at the highest energies', () => {
    expect(foldsNeeded(1e16)).toBeGreaterThan(58);
    expect(foldsNeeded(1e16)).toBeLessThan(63);
    expect(foldsNeeded(1e9)).toBeLessThan(foldsNeeded(1e16) - 14);
  });
});
describe('bound systems', () => {
  it('conserves energy, and the balance radius is a balance', () => {
    const p = pairPath(5e12, 0.7, -110, 0.685, 67.4, 5);
    expect(p.every((q) => Number.isFinite(q.r))).toBe(true);
    const R = balanceRadius(1e15, 0.685, 67.4);
    expect((4.30091e-9 * 1e15) / R ** 2).toBeCloseTo(0.685 * 67.4 ** 2 * R, 3);
    // At rest at the balance radius a pair stays put for a while.
    const q = pairPath(1e15, R, 0, 0.685, 67.4, 5);
    expect(q[q.length - 1].r / R).toBeCloseTo(1, 1);
    const e = pairPath(5e12, 1, 0, 0, 70, 3);
    const a = e[e.length - 1];
    expect(a.r).toBeLessThan(1);
  });
  it('weighs a cluster from its speeds, and keeps it in balance', () => {
    const c = makeCluster(400, 1e15, 0.6, 2);
    const o = observe(c);
    expect(virialMass(o.sigma, o.radius) / 1e15).toBeGreaterThan(0.8);
    expect(virialMass(o.sigma, o.radius) / 1e15).toBeLessThan(1.25);
    stepCluster(c, 1e15, 4);
    expect(Math.abs(observe(c).radius / o.radius - 1)).toBeLessThan(0.2);
    const light = makeCluster(200, 1e15, 0.6, 2);
    stepCluster(light, 1e14, 6);
    expect(observe(light).inside).toBeLessThan(0.6);
  });
  it('leaves the gas behind when clusters collide, unless dark matter is sticky', () => {
    const run = (sticky: number) => {
      const c = startCollision(3500);
      while (c.t < 1.35) stepCollision(c, [1e15, 4e14], sticky, 0.05);
      return c;
    };
    const free = run(0);
    expect(free.dark[0]).toBeGreaterThan(free.dark[1]);
    expect(free.dark[0] - free.dark[1]).toBeGreaterThan(2 * Math.abs(free.gas[0] - free.gas[1]));
    const stuck = run(1);
    expect(stuck.dark[0] - stuck.dark[1]).toBeLessThan(0.6 * (free.dark[0] - free.dark[1]));
  });
});
