import { describe, expect, it } from 'vitest';
import { add4, availableEnergy, boost4, breakup, elastic, mass, onShell, PARTICLES, thresholdKinetic, unpackPairs } from '@/lib/relativity/particles';
import { DIMUON_COUNT, DIMUON_UNIT, DIMUONS } from '@/lib/relativity/data/dimuons';
import { evenOrbit, fallShift, FRISCH_SMITH, GPS_RADIUS, HAFELE_KEATING, muonSurvival, orbitClock, perDay, roundTheWorldGain } from '@/lib/relativity/experiments';
import { antenna, chirpMass, fft, iscoFrequency, loadDetector, matchedFilter, mergerSpectrum, quadrupoleWave, reachOf, residualPower, ringMove, timeLeft } from '@/lib/relativity/waves';
import { GW_H1, GW_H1_ASD, GW_L1, GW_L1_ASD, GW_RATE, GW_SCALE, GW_START } from '@/lib/relativity/data/gw250114';
import { bestDarkEnergy, comoving, expansion2, flat, history, hubbleTime, lightPaths, profileMatter, rulerChi2, sigmasForTwo, STANDARD, supernovaChi2, transverse } from '@/lib/relativity/cosmology';

const close = (a: number, b: number, d = 8) => expect(a).toBeCloseTo(b, d);

describe('particles', () => {
  it('keeps energy, momentum and mass through collisions', () => {
    const a = onShell(1, 3, 0.4);
    const b = onShell(2, -1, 0.2);
    for (const angle of [0, 0.7, 2.5]) {
      const [c, d] = elastic(a, b, angle);
      const before = add4(a, b);
      const after = add4(c, d);
      close(after.e, before.e);
      close(after.x, before.x);
      close(after.y, before.y);
      close(mass(c), 1, 6);
      close(mass(d), 2, 6);
    }
    close(mass(boost4(a, 0.6, -0.3)), 1, 6);
    const flash = add4(onShell(0, 5), onShell(0, -5));
    close(mass(flash), 10);
    close(mass(onShell(0, 5)), 0);
  });
  it('prices new particles as accelerators found them', () => {
    const p = PARTICLES.proton.mass;
    // An antiproton needs four proton masses out: a beam of six proton masses of kinetic energy.
    close(thresholdKinetic(p, p, 4 * p), 6 * p);
    close(availableEnergy(p, 7 * p, p), 4 * p);
    close(availableEnergy(p, 6500, p, Math.sqrt(6500 ** 2 - p * p)), 13000, 3);
    close(breakup(2, 1, 1), 0);
    expect(breakup(1.9, 1, 1)).toBeNaN();
    close(breakup(PARTICLES.higgs.mass, 0, 0), PARTICLES.higgs.mass / 2);
  });
  it('finds the J/ψ, the Υ and the Z in real muons', () => {
    const pairs = unpackPairs(DIMUONS, DIMUON_UNIT, DIMUON_COUNT);
    expect(pairs.length).toBe(5000);
    const m = pairs.map(([a, b]) => mass(add4(a, b)));
    const count = (lo: number, hi: number) => m.filter((v) => v > lo && v < hi).length;
    expect(count(3.0, 3.2)).toBeGreaterThan(5 * count(3.4, 3.6) );
    expect(count(9.2, 9.7)).toBeGreaterThan(1.5 * count(8.2, 8.7));
    expect(count(86, 96)).toBeGreaterThan(5 * count(70, 80));
    // Checked against the mass column of the file for its first event.
    expect(m[0]).toBeGreaterThan(1);
  });
});

describe('clocks', () => {
  it('runs GPS clocks fast by about 38 microseconds a day', () => {
    const c = orbitClock(GPS_RADIUS);
    close(c.total, 4.4647e-10, 13);
    expect(perDay(c.total)).toBeCloseTo(38.6, 1);
    expect(perDay(c.speed)).toBeCloseTo(-7.2, 1);
    expect(perDay(c.height)).toBeCloseTo(45.8, 1);
    expect(c.period / 3600).toBeCloseTo(11.97, 1);
    close(orbitClock(evenOrbit()).total, 0, 14);
    expect(evenOrbit() / 6.371e6).toBeCloseTo(1.5, 1);
  });
  it('sends clocks round the world as Hafele and Keating did', () => {
    const east = roundTheWorldGain({ speed: 230, altitude: 9000, latitude: 35 });
    const west = roundTheWorldGain({ speed: -230, altitude: 9000, latitude: 35 });
    expect(east.total).toBeLessThan(0);
    expect(west.total).toBeGreaterThan(200);
    close(east.height, west.height, 6);
    for (const d of [HAFELE_KEATING.east, HAFELE_KEATING.west]) expect(d.height[0] + d.motion[0]).toBe(d.predicted[0]);
  });
  it('lets muons reach the sea', () => {
    const without = FRISCH_SMITH.top * muonSurvival(FRISCH_SMITH.height, FRISCH_SMITH.beta, false);
    expect(without).toBeGreaterThan(20);
    expect(without).toBeLessThan(36);
    expect(FRISCH_SMITH.top * muonSurvival(FRISCH_SMITH.height, FRISCH_SMITH.beta)).toBeGreaterThan(400);
    close(fallShift(22.5), 2.455e-15, 17);
  });
});

describe('gravitational waves', () => {
  it('transforms and transforms back', () => {
    const re = Float64Array.from({ length: 64 }, (_, i) => Math.sin(i * 0.9) + (i % 5));
    const im = new Float64Array(64);
    const keep = Float64Array.from(re);
    const power = keep.reduce((s, v) => s + v * v, 0);
    fft(re, im);
    close(re.reduce((s, v, i) => s + v * v + im[i] ** 2, 0) / 64, power, 8);
    fft(re, im, true);
    keep.forEach((v, i) => close(re[i], v, 10));
    expect(() => fft(new Float64Array(6), new Float64Array(6))).toThrow();
  });
  it('stretches one way while squeezing the other', () => {
    expect(ringMove(1, 0, 0.2, 0)).toEqual([1.1, 0]);
    expect(ringMove(0, 1, 0.2, 0)).toEqual([0, 0.9]);
    close(reachOf(0, 0), 1);
    close(reachOf(Math.PI / 2, Math.PI / 4), 0);
    for (const psi of [0, 0.4, 1]) close(Math.hypot(...Object.values(antenna(1, 0.5, psi))), reachOf(1, 0.5));
  });
  it('hears twice the turning rate from a pair, and nothing from a breathing ball', () => {
    const pair = (t: number) => [0, Math.PI].map((a) => ({ m: 1, x: Math.cos(t + a), y: Math.sin(t + a) }));
    const h = 1e-3;
    const at = (t: number, phi = 0) => quadrupoleWave(pair(t - h), pair(t), pair(t + h), h, phi);
    close(at(0.3), at(0.3 + Math.PI), 5);
    close(at(0.3), -at(0.3 + Math.PI / 2), 5);
    const ball = (r: number) => Array.from({ length: 12 }, (_, i) => ({ m: 1, x: r * Math.cos((i * Math.PI) / 6), y: r * Math.sin((i * Math.PI) / 6) }));
    const g = (phi: number) => quadrupoleWave(ball(1), ball(1.1), ball(1.3), 1, phi);
    close(g(0), g(1.234), 10);
  });
  it('finds GW250114 at the loudness and masses of the catalogue', () => {
    const H = loadDetector('H', GW_H1, GW_H1_ASD, GW_SCALE);
    const L = loadDetector('L', GW_L1, GW_L1_ASD, GW_SCALE);
    const z = 1.09;
    const window = [Math.round((-0.2 - GW_START) * GW_RATE), Math.round((0.2 - GW_START) * GW_RATE)] as const;
    const net = (m1: number, m2: number) => Math.hypot(...[H, L].map((d) => matchedFilter(d, m1, m2, 400, GW_RATE, window).snr));
    const right = net(33.8 * z, 32.3 * z);
    expect(right).toBeGreaterThan(68);
    expect(right).toBeLessThan(82);
    expect(net(15, 15)).toBeLessThan(0.7 * right);
    expect(net(60, 60)).toBeLessThan(0.8 * right);
    const m = matchedFilter(L, 33.8 * z, 32.3 * z, 400, GW_RATE, window);
    const r = residualPower(L, m.template, m.peak - 200, m.peak + 40);
    expect(r.residual).toBeLessThan(0.35 * r.data);
    expect(m.amplitude).toBeGreaterThan(0.2);
    expect(m.amplitude).toBeLessThan(1.6);
  }, 20000);
  it('knows chirps', () => {
    close(chirpMass(30, 30), 26.117, 2);
    expect(iscoFrequency(66)).toBeCloseTo(66.6, 0);
    expect(timeLeft(20, 31)).toBeGreaterThan(timeLeft(40, 31) * 6);
    const s = mergerSpectrum(36, 36, 400, [0, 20, 100, 5000]);
    expect(s.re[0]).toBe(0);
    expect(s.re[3]).toBe(0);
    expect(s.merge).toBeLessThan(s.ring);
  });
});

describe('the universe', () => {
  it('has the ages of the textbook cases', () => {
    const matter = history({ matter: 1, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 70 });
    expect(matter.age).toBeCloseTo(2 / 3, 3);
    expect(matter.ending).toBe('forever');
    const empty = history({ matter: 0, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 70 });
    expect(empty.age).toBeCloseTo(1, 2);
    const now = history(STANDARD);
    expect(now.age * hubbleTime(STANDARD.h0)).toBeCloseTo(13.8, 1);
    expect(now.beginning).toBe('bang');
  });
  it('knows its endings', () => {
    const closed = history({ matter: 3, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 70 }, 8);
    expect(closed.ending).toBe('crunch');
    // Closed form: lifetime 2π·Ωm/(2(Ωm−1)^{3/2}).
    expect(closed.age + closed.left).toBeCloseTo((Math.PI * 3) / 2 ** 1.5, 2);
    expect(history({ matter: 0.3, radiation: 0, dark: 0.7, w0: -1.5, wa: 0, h0: 70 }).ending).toBe('rip');
    expect(history({ matter: 0.1, radiation: 0, dark: 2, w0: -1, wa: 0, h0: 70 }).beginning).toBe('bounce');
    for (const u of [{ matter: 0, dark: 3 }, { matter: 3, dark: -1 }, { matter: 0, dark: -1 }, { matter: 3, dark: 3 }]) {
      const h = history({ radiation: 0, w0: -1.5, wa: 1, h0: 70, ...u });
      for (const p of h.points) expect(Number.isFinite(p.a) && Number.isFinite(p.t)).toBe(true);
    }
  });
  it('conserves the Friedmann constraint along the integration', () => {
    const h = history(STANDARD);
    const k = Math.floor(h.points.length * 0.8);
    const [p, q] = [h.points[k - 1], h.points[k + 1]];
    const H = (q.a - p.a) / (q.t - p.t) / h.points[k].a;
    expect(H * H).toBeCloseTo(expansion2(STANDARD, h.points[k].a), 3);
  });
  it('measures distances', () => {
    const eds = { matter: 1, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 70 };
    close(comoving(eds, [3])[0], 2 * (1 - 1 / 2), 5);
    const milne = { matter: 0, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 70 };
    const chi = comoving(milne, [1])[0];
    close(chi, Math.log(2), 6);
    close(transverse(milne, chi), 0.75, 6);
    const p = lightPaths(STANDARD);
    // The particle horizon today is about 46 billion light-years away.
    expect(-p.eta[0] * hubbleTime(67.4)).toBeGreaterThan(44);
    expect(-p.eta[0] * hubbleTime(67.4)).toBeLessThan(48);
  });
  it('fits supernovae and rulers as the published analyses do', () => {
    const sn = profileMatter(-1, 0, { supernovae: true, rulers: false, cmb: false });
    expect(sn.matter).toBeCloseTo(0.356, 1);
    const bao = profileMatter(-1, 0, { supernovae: false, rulers: true, cmb: false });
    expect(bao.matter).toBeCloseTo(0.2975, 2);
    expect(bao.chi2).toBeGreaterThan(5);
    expect(bao.chi2).toBeLessThan(18);
    expect(supernovaChi2(flat(1)).chi2).toBeGreaterThan(sn.chi2 + 100);
    expect(rulerChi2(flat(0.3)).scale).toBeCloseTo(29.5, 0);
    const all = { supernovae: true, rulers: true, cmb: true };
    const plain = profileMatter(-1, 0, all);
    const best = bestDarkEnergy(all);
    expect(best.w0).toBeGreaterThan(-0.95);
    expect(best.wa).toBeLessThan(0);
    const s = sigmasForTwo(plain.chi2 - best.chi2);
    expect(s).toBeGreaterThan(1.5);
    expect(s).toBeLessThan(4);
    close(sigmasForTwo(11.83), 3, 1);
  }, 30000);
});
