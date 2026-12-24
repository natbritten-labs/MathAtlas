import { describe, expect, it } from 'vitest';
import { alphaHalfLife, barrierOf, decay, gamow, timeInWords } from '@/lib/quantum-mechanics/alpha';
import { collapseTime, collapsingRadius, confinedEnergy, integrateCollapse, meanEnergy, orbitFrequency, turnsMade } from '@/lib/quantum-mechanics/classical-atom';
import { absorptionEdge, fermiLevel, gapFactor, occupation } from '@/lib/quantum-mechanics/crystals';
import { ALPHA_EMITTERS } from '@/lib/quantum-mechanics/data/alpha-emitters';
import { CO_LINES, DIATOMICS } from '@/lib/quantum-mechanics/data/molecules';
import { LOCALISATION, catContrast, catMatrix, catMomentum, catWigner, decoherenceTime, overlapFromState, recordOverlap } from '@/lib/quantum-mechanics/decoherence';
import { beamAngles, beamCount, gratingPattern, NICKEL_ROWS } from '@/lib/quantum-mechanics/diffraction';
import { brusEnergy, DOT_RANGE, measuredDiameter, measuredWavelength } from '@/lib/quantum-mechanics/dots';
import { levels, makeLine } from '@/lib/quantum-mechanics/line';
import { current, currentRatio, heightFor, rowSurface } from '@/lib/quantum-mechanics/microscope';
import { massFromRotation, morseCount, morseLevel, morseOf, morsePotential } from '@/lib/quantum-mechanics/morse';
import { beamSplitter, chanceClose, fermiEnergy, fillLevels, freePacket, pairDensity, pulseOverlap } from '@/lib/quantum-mechanics/pairs';
import { chiSquare, cumulative, draw, gaussian, makeRandom } from '@/lib/quantum-mechanics/random';
import { beamSpeed, chain, deflection, direction, drawSpeed, fieldForTurn, overlap, pointing, sameDirectionShare, SILVER_1922, turnAboutZ } from '@/lib/quantum-mechanics/spin';
import { BOHR, DALTON, deBroglie, H2M, HARTREE } from '@/lib/quantum-mechanics/units';
import { ZENO_1990, zenoChance, zenoSteps } from '@/lib/quantum-mechanics/zeno';

const integrate = (f: (x: number) => number, a: number, b: number, n = 2000) => {
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h);
  return s * h;
};

describe('the classical atom', () => {
  it('collapses in about 1.6e-11 s, by the closed form and by stepping', () => {
    expect(collapseTime(BOHR) * 1e-15).toBeCloseTo(1.556e-11, 13);
    expect(integrateCollapse(BOHR, 0) / collapseTime(BOHR)).toBeCloseTo(1, 6);
    expect(collapsingRadius(BOHR, collapseTime(BOHR) / 2)).toBeCloseTo(BOHR * Math.cbrt(0.5), 12);
    expect(collapsingRadius(BOHR, 1e9)).toBe(0);
  });
  it('counts the turns it makes on the way', () => {
    const T = collapseTime(BOHR);
    const n = integrate((t) => orbitFrequency(collapsingRadius(BOHR, t)), 0, 0.9 * T, 20000);
    expect(turnsMade(BOHR, collapsingRadius(BOHR, 0.9 * T)) / n).toBeCloseTo(1, 5);
  });
  it('finds the smallest confined energy at the Bohr radius', () => {
    expect(confinedEnergy(BOHR).total).toBeCloseTo(-HARTREE / 2, 4);
    expect(confinedEnergy(BOHR * 0.9).total).toBeGreaterThan(confinedEnergy(BOHR).total);
    expect(confinedEnergy(BOHR * 1.1).total).toBeGreaterThan(confinedEnergy(BOHR).total);
  });
  it('gives slow vibrations kT and fast ones nothing', () => {
    expect(meanEnergy(0)).toBe(1);
    expect(meanEnergy(1e-3)).toBeCloseTo(1, 3);
    expect(meanEnergy(20)).toBeLessThan(1e-6);
    // The same average from the Boltzmann weights of whole quanta.
    const u = 1.3;
    let z = 0;
    let e = 0;
    for (let n = 0; n < 200; n++) {
      z += Math.exp(-n * u);
      e += n * u * Math.exp(-n * u);
    }
    expect(meanEnergy(u)).toBeCloseTo(e / z, 10);
  });
});

describe('alpha decay', () => {
  it('does the Gamow integral exactly', () => {
    const b = barrierOf(92, 238, 4.27);
    const k = (r: number) => Math.sqrt(2 * b.mass * ((2 * b.Z * 1.439964548) / r - 4.27)) / 197.3269804;
    const n = 200000;
    expect(2 * integrate(k, b.R, b.b, n)).toBeCloseTo(gamow(b, 4.27), 3);
  });
  it('covers two dozen powers of ten with one radius', () => {
    const errors = ALPHA_EMITTERS.map((e) => decay(e.Z, e.A, e.Q).log10 - Math.log10(alphaHalfLife(e)));
    const span = ALPHA_EMITTERS.map((e) => Math.log10(alphaHalfLife(e)));
    expect(Math.max(...span) - Math.min(...span)).toBeGreaterThan(24);
    expect(Math.max(...errors.map(Math.abs))).toBeLessThan(1.1);
    expect(Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)).toBeLessThan(0.5);
  });
  it('puts times into words', () => {
    expect(timeInWords(2.99e-7)).toBe('299 nanoseconds');
    expect(timeInWords(3.8 * 86400)).toBe('3.8 days');
    expect(timeInWords(4.468e9 * 3.15576e7)).toBe('4.5 billion years');
    expect(timeInWords(1e-30)).toMatch(/seconds/);
    expect(timeInWords(1e60)).toMatch(/years/);
  });
});

describe('quantum dots', () => {
  it('shifts to the blue as the dot shrinks, in the model and in the measured fit', () => {
    for (let d = 2; d < 7.5; d += 0.25) {
      expect(brusEnergy(d).total).toBeGreaterThan(brusEnergy(d + 0.25).total);
      expect(measuredWavelength(d)).toBeLessThan(measuredWavelength(d + 0.25));
    }
    expect(brusEnergy(1000).total).toBeCloseTo(1.74, 3);
  });
  it('inverts the sizing curve', () => {
    for (const nm of [450, 520, 600, 650]) expect(measuredWavelength(measuredDiameter(nm))).toBeCloseTo(nm, 6);
    expect(DOT_RANGE[0]).toBeGreaterThan(1.4);
    expect(DOT_RANGE[1]).toBeGreaterThan(7.5);
  });
});

describe('spin', () => {
  it('cancels after one full turn and returns after two', () => {
    for (const a of [0, 0.7, Math.PI, 2 * Math.PI, 5, 4 * Math.PI]) expect(sameDirectionShare(a)).toBeCloseTo((1 + Math.cos(a / 2)) / 2, 12);
    // At 0.18 nm a neutron flies at 2,198 m/s and turns at 1.83 × 10⁸ radians a second in each tesla.
    expect(fieldForTurn(2 * Math.PI, 0.18)).toBeCloseTo((2 * Math.PI * 2197.8) / 1.832472e8, 7);
  });

  it('follows the cosine-squared rule between directions', () => {
    for (const a of [0, 0.4, 1.2, 2.8]) expect(overlap(pointing(0), pointing(a))).toBeCloseTo(Math.cos(a / 2) ** 2, 12);
    const [x, y, z] = direction(pointing(1.1, 0.7));
    expect([x, y, z].map((v) => +v.toFixed(9))).toEqual([Math.sin(1.1) * Math.cos(0.7), Math.sin(1.1) * Math.sin(0.7), Math.cos(1.1)].map((v) => +v.toFixed(9)));
  });
  it('comes back with its sign changed after 360° and unchanged after 720°', () => {
    const s = pointing(1, 0.3);
    const once = turnAboutZ(s, 2 * Math.PI);
    const twice = turnAboutZ(s, 4 * Math.PI);
    expect(once.a[0]).toBeCloseTo(-s.a[0], 12);
    expect(once.b[1]).toBeCloseTo(-s.b[1], 12);
    expect(twice.a[0]).toBeCloseTo(s.a[0], 12);
    expect(overlap(once, s)).toBeCloseTo(1, 12);
  });
  it('sends an atom through chained magnets without losing count', () => {
    const c = chain([{ angle: 0, keep: 'up' }, { angle: Math.PI / 2, keep: 'up' }, { angle: 0, keep: 'up' }]);
    expect(c.map((s) => [s.up, s.down].map((v) => +v.toFixed(12)))).toEqual([[0.5, 0.5], [0.25, 0.25], [0.125, 0.125]]);
    const crossed = chain([{ angle: 0, keep: 'up' }, { angle: 0, keep: 'down' }]);
    expect(crossed[1].down).toBeCloseTo(0, 12);
    const back = chain([{ angle: 0.5, keep: 'down' }, { angle: 0.5, keep: 'down' }]);
    expect(back[1].down).toBeCloseTo(0.5, 12);
  });
  it('reproduces the size of the 1922 splitting for a gradient of order 10 T/cm', () => {
    const v = beamSpeed(SILVER_1922.oven, SILVER_1922.mass);
    expect(v).toBeGreaterThan(500);
    expect(v).toBeLessThan(620);
    const split = 2 * deflection(1, 10, SILVER_1922.length, v, SILVER_1922.mass);
    expect(split).toBeGreaterThan(0.1);
    expect(split).toBeLessThan(0.3);
  });
  it('draws beam speeds with the mean square 4kT/M', () => {
    const r = makeRandom(4);
    let s = 0;
    const n = 40000;
    for (let i = 0; i < n; i++) s += drawSpeed(1323, 107.8682, r) ** 2;
    expect(Math.sqrt(s / n) / beamSpeed(1323, 107.8682)).toBeCloseTo(Math.sqrt(4 / 3), 2);
  });
});

describe('chance', () => {
  it('draws in proportion to the weights', () => {
    const w = [1, 0, 3, 6];
    const c = cumulative(w);
    const r = makeRandom(1);
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 20000; i++) counts[draw(c, r)]++;
    expect(counts[1]).toBe(0);
    expect(Math.abs(chiSquare(counts, w).z)).toBeLessThan(3);
    expect(chiSquare(counts, [6, 0, 3, 1]).z).toBeGreaterThan(20);
    expect(chiSquare([0, 0, 0], [1, 1, 1])).toEqual({ chi2: 0, dof: 0, z: 0 });
  });
  it('makes normal numbers', () => {
    const r = makeRandom(9);
    const v = Array.from({ length: 20000 }, () => gaussian(r));
    expect(v.reduce((s, x) => s + x, 0) / v.length).toBeCloseTo(0, 1);
    expect(v.reduce((s, x) => s + x * x, 0) / v.length).toBeCloseTo(1, 1);
  });
});

describe('molecules that vibrate and turn', () => {
  it('has Morse levels that the grid solver finds too', () => {
    const m = morseOf(DIATOMICS.find((d) => d.formula === 'HCl')!);
    const line = makeLine(0.05, 0.45, 3000, (r) => morsePotential(m, r), m.mass);
    levels(line, 6).forEach((l, v) => expect(l.E).toBeCloseTo(morseLevel(m, v), 3));
    expect(morseCount(m)).toBeGreaterThan(20);
  });
  it('returns the constants it was made from', () => {
    for (const d of DIATOMICS) {
      const m = morseOf(d);
      const cm = (e: number) => e * 8065.543937;
      expect(cm(morseLevel(m, 1) - morseLevel(m, 0))).toBeCloseTo(d.we - 2 * d.wexe, 2);
    }
  });
  it('gets the masses of the nuclei out of the rotation', () => {
    const mu = (a: number, b: number) => ((a * b) / (a + b)) * DALTON;
    const by = (f: string) => massFromRotation(DIATOMICS.find((d) => d.formula === f)!);
    expect(by('CO') / mu(12, 15.9949146)).toBeCloseTo(1, 3);
    expect(by('HCl') / mu(1.00782503, 34.96885268)).toBeCloseTo(1, 3);
    expect(by('DCl') / mu(2.01410178, 34.96885268)).toBeCloseTo(1, 3);
    expect(by('N_2') / mu(14.0030740, 14.0030740)).toBeCloseTo(1, 3);
  });
  it('has evenly spaced CO lines, but for a slight stretch', () => {
    CO_LINES.forEach((f, i) => expect(Math.abs(f / ((i + 1) * CO_LINES[0]) - 1)).toBeLessThan(5e-4));
  });
});

describe('looking', () => {
  it('agrees with the step-by-step count and freezes as n grows', () => {
    for (const n of [1, 2, 4, 8, 64]) expect(zenoSteps(n)[n - 1]).toBeCloseTo(zenoChance(n), 12);
    expect(zenoChance(1)).toBeCloseTo(1, 12);
    expect(zenoChance(1024)).toBeLessThan(0.003);
  });
  it('lies near what was seen in 1990', () => {
    for (const { n, observed, predicted } of ZENO_1990) {
      expect(Math.abs(observed - predicted)).toBeLessThan(0.03);
      expect(Math.abs(observed - zenoChance(n))).toBeLessThan(0.06);
    }
  });
});

describe('the tunnelling microscope', () => {
  it('loses about a factor of ten per tenth of a nanometre', () => {
    expect(1 / currentRatio(0.1, 4.5)).toBeGreaterThan(7);
    expect(1 / currentRatio(0.1, 4.5)).toBeLessThan(10);
  });
  it('rides over atoms and dips at a gap', () => {
    const s = rowSurface(0.25, 9, 2, 5, 4.5);
    const target = current(rowSurface(0.25, 9, null, null, 4.5), 0, 0.6);
    const hollow = heightFor(s, -0.5, target);
    const normal = heightFor(s, 0, target);
    const bump = heightFor(s, 0.375, target);
    expect(hollow).toBeLessThan(normal);
    expect(bump).toBeGreaterThan(normal + 0.1);
    expect(current(s, 0, normal)).toBeCloseTo(target, 6);
  });
});

describe('pairs', () => {
  const n = 160;
  const h = 0.1;
  const x = (i: number) => (i - n / 2 + 0.5) * h;
  const wave = (x0: number, k: number, t = 0): [Float64Array, Float64Array] => {
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) [re[i], im[i]] = freePacket(x(i), t, x0, 0.6, k);
    return [re, im];
  };
  it('moves and spreads a free packet as the closed form says', () => {
    const p = (y: number, t: number) => {
      const [a, b] = freePacket(y, t, -1, 0.6, 2);
      return a * a + b * b;
    };
    for (const t of [0, 10, 30]) {
      expect(integrate((y) => p(y, t), -60, 60, 6000)).toBeCloseTo(1, 8);
      const mean = integrate((y) => y * p(y, t), -60, 60, 6000);
      expect(mean).toBeCloseTo(-1 + ((2 * H2M) / 0.6582119569) * 2 * t, 6);
    }
    // iħψ_t = −(ħ²/2m)ψ_xx at a point, by differences.
    const [t, y, e] = [7, 0.4, 1e-3];
    const f = (yy: number, tt: number) => freePacket(yy, tt, -1, 0.6, 2);
    const dt = [0, 1].map((c) => (f(y, t + e)[c] - f(y, t - e)[c]) / (2 * e));
    const dxx = [0, 1].map((c) => (f(y + e, t)[c] - 2 * f(y, t)[c] + f(y - e, t)[c]) / (e * e));
    expect(-0.6582119569 * dt[1]).toBeCloseTo(-H2M * dxx[0], 4);
    expect(0.6582119569 * dt[0]).toBeCloseTo(-H2M * dxx[1], 4);
  });
  it('keeps fermions apart and lets bosons gather', () => {
    const a = wave(-1, 1);
    const b = wave(1, -1);
    const close = (['bosons', 'different', 'fermions'] as const).map((k) => chanceClose(pairDensity(a, b, k, h), n, h, 0.3));
    expect(close[0]).toBeGreaterThan(close[1]);
    expect(close[1]).toBeGreaterThan(close[2]);
    const f = pairDensity(a, b, 'fermions', h);
    for (let i = 0; i < n; i += 7) expect(f[i * n + i]).toBeLessThan(1e-20);
    expect(f.reduce((s, v) => s + v, 0) * h * h).toBeCloseTo(1, 10);
  });
  it('allows two fermions in one state nowhere at all', () => {
    const a = wave(0, 1);
    expect(Math.max(...pairDensity(a, a, 'fermions', h))).toBe(0);
  });
  it('sends identical bosons out of a fair beam splitter together', () => {
    expect(beamSplitter(0.5, 'bosons', 1).apart).toBeCloseTo(0, 12);
    expect(beamSplitter(0.5, 'fermions', 1).apart).toBeCloseTo(1, 12);
    expect(beamSplitter(0.5, 'different', 1).apart).toBeCloseTo(0.5, 12);
    expect(beamSplitter(0.5, 'bosons', 0).apart).toBeCloseTo(0.5, 12);
    expect(pulseOverlap(0, 50)).toBe(1);
  });
  it('fills levels', () => {
    expect(fillLevels(5, 'fermions', 2)).toEqual([2, 2, 1]);
    expect(fillLevels(5, 'bosons', 2)).toEqual([5]);
    // Copper: 84.9 conduction electrons per nm³.
    expect(fermiEnergy(84.9, H2M)).toBeCloseTo(7.04, 1);
  });
});

describe('decoherence', () => {
  const c = { a: 2, sigma: 0.5, phase: 0.8 };
  it('starts pure and ends as a plain either-or', () => {
    const purity = (D: number) => integrate((x) => integrate((y) => { const [a, b] = catMatrix(c, D, x, y); return a * a + b * b; }, -5, 5, 200), -5, 5, 200);
    expect(integrate((x) => catMatrix(c, 0, x, x)[0], -8, 8)).toBeCloseTo(1, 8);
    expect(purity(0)).toBeCloseTo(1, 6);
    expect(purity(0.4)).toBeLessThan(0.52);
    expect(catContrast(c, 0)).toBe(1);
  });
  it('has a Wigner function that matches the density matrix', () => {
    for (const D of [0, 0.05]) {
      for (const [x, k] of [[0, 0], [0.3, 1.1], [2.1, -0.4]]) {
        const w = integrate((y) => { const [a, b] = catMatrix(c, D, x + y / 2, x - y / 2); return a * Math.cos(k * y) + b * Math.sin(k * y); }, -14, 14, 8000) / (2 * Math.PI);
        expect(catWigner(c, D, x, k)).toBeCloseTo(w, 8);
      }
      for (const k of [0, 0.7, 2]) expect(catMomentum(c, D, k)).toBeCloseTo(integrate((x) => catWigner(c, D, x, k), -9, 9), 8);
      expect(integrate((k) => catMomentum(c, D, k), -20, 20, 4000)).toBeCloseTo(1, 6);
    }
  });
  it('is negative somewhere at first and nowhere in the end', () => {
    const low = (D: number) => Math.min(...Array.from({ length: 200 }, (_, i) => catWigner(c, D, 0, -4 + i * 0.04)));
    expect(low(0)).toBeLessThan(-0.05);
    expect(low(2)).toBeGreaterThan(-1e-3);
  });
  it('agrees with the full state of all the spins', () => {
    const r = makeRandom(3);
    const g = Array.from({ length: 9 }, () => 0.2 + r());
    for (const t of [0, 0.3, 0.9, 2.2]) expect(overlapFromState(g, t)).toBeCloseTo(recordOverlap(g, t), 10);
  });
  it('localises dust in air far faster than anything can move', () => {
    const air = LOCALISATION.find((l) => l.place === 'Air')!;
    expect(decoherenceTime(air.dust, 1)).toBeLessThan(1e-20);
    expect(decoherenceTime(1e6, 1)).toBeCloseTo(1e8, -2);
  });
});

describe('crystals and gratings', () => {
  it('finds the Fermi level by counting', () => {
    const states = Array.from({ length: 40 }, (_, i) => i * 0.1);
    for (const T of [0, 300, 3000]) {
      const mu = fermiLevel(states, 40, T);
      expect(states.reduce((s, e) => s + 2 * occupation(e, mu, T), 0)).toBeCloseTo(40, T === 0 ? 0 : 5);
    }
    expect(occupation(1, 1, 300)).toBe(0.5);
    expect(occupation(50, 1, 1)).toBeGreaterThanOrEqual(0);
  });
  it('separates silicon from diamond', () => {
    expect(gapFactor(1.12, 300) / gapFactor(5.5, 300)).toBeGreaterThan(1e30);
    expect(absorptionEdge(1.12)).toBeCloseTo(1107, 0);
  });
  it('puts the 54-volt beam close to where it was found', () => {
    const [phi] = beamAngles(NICKEL_ROWS, deBroglie(54));
    expect((phi * 180) / Math.PI).toBeGreaterThan(50);
    expect((phi * 180) / Math.PI).toBeLessThan(51.5);
    expect(gratingPattern(phi, NICKEL_ROWS, deBroglie(54), 8)).toBeCloseTo(1, 9);
    expect(beamAngles(NICKEL_ROWS, 0.3)).toEqual([]);
    expect(beamAngles(NICKEL_ROWS, 0.1)).toHaveLength(2);
    // A speck of dust would have thousands of millions; only the first few are listed.
    expect(beamCount(NICKEL_ROWS, 1e-11)).toBeGreaterThan(1e9);
    expect(beamAngles(NICKEL_ROWS, 1e-11)).toHaveLength(4);
  });
});
