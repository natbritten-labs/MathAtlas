import { describe, expect, it } from 'vitest';
import { averages, copyWave, countNodes, edgeAbsorber, evolve, expand, freeSpread, levels, makeLine, makeStepper, momentumDensity, norm, packet, shoot, zeroWave } from '@/lib/quantum-mechanics/line';
import { bandEnergy, bands, boundLevels, boxLevel, flatBarrier, halfTrace, slice, transmission, wkb } from '@/lib/quantum-mechanics/barriers';
import { ALPHA, BOHR, COULOMB, H2M, HARTREE, HBAR, HC, RYDBERG, airWavelength, deBroglie, kineticEnergy, photonEnergy, photonWavelength, speedOf, waveNumber } from '@/lib/quantum-mechanics/units';

describe('units', () => {
  it('agree with one another', () => {
    expect(HC).toBeCloseTo(1239.841984, 5);
    expect(H2M).toBeCloseTo(0.0380998212, 9);
    // a₀ = ħ²/mₑ(e²/4πε₀), E_h = e²/4πε₀a₀, and Ry = α²mₑc²/2.
    expect((2 * H2M) / COULOMB).toBeCloseTo(BOHR, 10);
    expect(COULOMB / BOHR).toBeCloseTo(HARTREE, 7);
    expect((ALPHA ** 2 * 510998.95069) / 2).toBeCloseTo(RYDBERG, 6);
    expect(photonEnergy(photonWavelength(2.5))).toBeCloseTo(2.5, 12);
    expect(kineticEnergy(waveNumber(3.7, 2), 2)).toBeCloseTo(3.7, 12);
  });
  it('give the textbook electron wavelengths, with relativity at high energy', () => {
    expect(deBroglie(54)).toBeCloseTo(0.16689, 4);
    expect(deBroglie(100_000)).toBeCloseTo(0.0037014, 6);
    expect(speedOf(waveNumber(1))).toBeCloseTo(0.5931, 3); // 593 km/s
  });
  it('turn vacuum wavelengths into air ones', () => {
    // NIST ASD lists the sodium D2 line at 588.995095 nm in air, 589.158324 nm in vacuum.
    expect(airWavelength(589.158324)).toBeCloseTo(588.995095, 4);
  });
});

describe('energy levels on a line', () => {
  it('match a box with hard walls', () => {
    const found = levels(makeLine(0, 2, 1200, () => 0), 6);
    found.forEach(({ E, nodes }, i) => {
      expect(E / boxLevel(i + 1, 2)).toBeCloseTo(1, 4);
      expect(nodes).toBe(i);
    });
  });
  it('match the harmonic oscillator', () => {
    // V = ½mω²x² with ħω = 0.2 eV: in these units ½mω² = (ħω)²/(4·ħ²/2m).
    const w = 0.2;
    const found = levels(makeLine(-6, 6, 1500, (x) => ((w * w) / (4 * H2M)) * x * x), 8);
    found.forEach(({ E, nodes }, n) => {
      expect(E).toBeCloseTo(w * (n + 0.5), 3);
      expect(nodes).toBe(n);
    });
  });
  it('match the Pöschl–Teller well, which has exactly its known number of levels', () => {
    // V = −c λ(λ+1)/a² sech²(x/a) has levels −c(λ−n)²/a² for n < λ.
    const a = 0.5;
    const lam = 3.5;
    const line = makeLine(-12, 12, 2400, (x) => (-H2M * lam * (lam + 1)) / (a * a * Math.cosh(x / a) ** 2));
    const found = levels(line, 20, 0);
    expect(found).toHaveLength(4);
    found.forEach(({ E }, n) => expect(E / ((-H2M * (lam - n) ** 2) / (a * a))).toBeCloseTo(1, 2));
  });
  it('match the finite well solved by the independent method', () => {
    const exact = boundLevels([{ w: 1.5, V: -2 }], 0, 0);
    const found = levels(makeLine(-6, 6, 4000, (x) => (Math.abs(x) < 0.75 ? -2 : 0)), 20, 0);
    expect(found.length).toBe(exact.length);
    found.forEach(({ E }, i) => expect(E).toBeCloseTo(exact[i], 2));
  });
  it('separate the close pair of a double well, even and odd', () => {
    const V = (x: number) => (Math.abs(x) > 1.5 ? 4 : Math.abs(x) < 0.5 ? 4 : 0);
    const line = makeLine(-3, 3, 1200, V);
    const [g, u] = levels(line, 2);
    expect(u.E - g.E).toBeGreaterThan(0);
    expect(u.E - g.E).toBeLessThan(0.01 * g.E);
    const n = line.x.length;
    expect(g.psi[300] / g.psi[n - 1 - 300]).toBeCloseTo(1, 4);
    expect(u.psi[300] / u.psi[n - 1 - 300]).toBeCloseTo(-1, 4);
  });
  it('are orthonormal, for any potential', () => {
    const line = makeLine(-4, 4, 600, (x) => 0.3 * Math.sin(5 * x) + 0.1 * x);
    const found = levels(line, 10);
    for (let i = 0; i < 10; i++)
      for (let j = 0; j <= i; j++) {
        let s = 0;
        for (let k = 0; k < line.x.length; k++) s += found[i].psi[k] * found[j].psi[k] * line.h;
        expect(s).toBeCloseTo(i === j ? 1 : 0, 8);
      }
  });
  it('are where the shooting solution returns to zero', () => {
    const line = makeLine(0, 3, 1500, (x) => 0.4 * x);
    const found = levels(line, 4);
    for (const { E, nodes } of found) {
      const end = (e: number) => {
        const y = shoot(line, e);
        return y[y.length - 1] / Math.max(...y.map(Math.abs));
      };
      expect(Math.sign(end(E * 0.98))).not.toBe(Math.sign(end(E * 1.02)));
      expect(countNodes(shoot(line, E * 1.02))).toBe(nodes + 1);
    }
  });
});

describe('stepping a wave in time', () => {
  it('keeps the norm and the energy', () => {
    const line = makeLine(-10, 10, 800, (x) => (Math.abs(x) < 0.3 ? 0.5 : 0));
    const w = packet(line, -4, 0.6, 3);
    const e0 = averages(line, w).E;
    const step = makeStepper(line, 0.05);
    for (let i = 0; i < 400; i++) step(w);
    expect(norm(w, line.h)).toBeCloseTo(1, 10);
    expect(averages(line, w).E).toBeCloseTo(e0, 9);
  });
  it('spreads and moves a free packet as the exact solution does', () => {
    const line = makeLine(-15, 25, 4000, () => 0);
    const w = packet(line, 0, 0.8, 2);
    const step = makeStepper(line, 0.02);
    for (let i = 0; i < 1000; i++) step(w);
    const a = averages(line, w);
    expect(a.x).toBeCloseTo(speedOf(2) * 20, 2);
    expect(a.dx).toBeCloseTo(freeSpread(0.8, 20), 3);
    expect(a.dk).toBeCloseTo(1 / (2 * 0.8), 3);
  });
  it('agrees with the sum over energy levels', () => {
    const line = makeLine(0, 6, 300, (x) => 0.05 * (x - 3) ** 2);
    const w = packet(line, 2, 0.4, 1.5);
    const all = levels(line, 300);
    const c = expand(all, w, line.h);
    const direct = copyWave(w);
    const step = makeStepper(line, 0.002);
    for (let i = 0; i < 2500; i++) step(direct);
    const exact = evolve(all, c, 5, zeroWave(300));
    let worst = 0;
    for (let i = 0; i < 300; i++) worst = Math.max(worst, Math.hypot(direct.re[i] - exact.re[i], direct.im[i] - exact.im[i]));
    expect(worst).toBeLessThan(2e-3);
  }, 60_000);
  it('brings an oscillator packet back after one period', () => {
    const w0 = 0.2;
    const line = makeLine(-6, 6, 1000, (x) => ((w0 * w0) / (4 * H2M)) * x * x);
    const w = packet(line, 1.5, 0.3, 0);
    const start = copyWave(w);
    const T = (2 * Math.PI * HBAR) / w0;
    const step = makeStepper(line, T / 4000);
    for (let i = 0; i < 4000; i++) step(w);
    let re = 0;
    let im = 0;
    for (let i = 0; i < 1000; i++) {
      re += (start.re[i] * w.re[i] + start.im[i] * w.im[i]) * line.h;
      im += (start.re[i] * w.im[i] - start.im[i] * w.re[i]) * line.h;
    }
    expect(Math.hypot(re, im)).toBeGreaterThan(0.9995);
  });
  it('obeys Ehrenfest’s theorem: d⟨k⟩/dt is the mean force over ħ', () => {
    const line = makeLine(-8, 8, 1600, (x) => 0.02 * x ** 4 - 0.1 * x);
    const w = packet(line, -1, 0.4, 1);
    const step = makeStepper(line, 0.005);
    const a = averages(line, w);
    step(w);
    step(w);
    const b = averages(line, w);
    expect((b.k - a.k) / 0.01).toBeCloseTo((a.force + b.force) / 2 / HBAR, 2);
  });
  it('loses norm in an absorbing edge, and only there', () => {
    const line = makeLine(0, 20, 1000, () => 0);
    const w = packet(line, 10, 0.8, 4);
    const step = makeStepper(line, 0.05, edgeAbsorber(line, 4, 0.8));
    for (let i = 0; i < 20; i++) step(w);
    expect(norm(w, line.h)).toBeGreaterThan(0.999);
    for (let i = 0; i < 1500; i++) step(w);
    expect(norm(w, line.h)).toBeLessThan(0.02);
  });
  it('gives momentum densities that integrate to one, centred on k₀', () => {
    const line = makeLine(-10, 10, 800, () => 0);
    const w = packet(line, 1, 0.5, 2);
    const ks = Array.from({ length: 801 }, (_, i) => -10 + 0.025 * i + 2);
    const d = momentumDensity(line, w, ks);
    expect(d.reduce((s, v) => s + v, 0) * 0.025).toBeCloseTo(1, 4);
    expect(d.reduce((s, v, i) => s + v * ks[i], 0) * 0.025).toBeCloseTo(2, 3);
  });
});

describe('barriers', () => {
  it('match the textbook formula, over and under the top', () => {
    for (const E of [0.1, 0.5, 0.999, 1.001, 1.5, 4]) expect(transmission(E, [{ w: 0.6, V: 1 }]).T).toBeCloseTo(flatBarrier(E, 1, 0.6), 9);
    expect(transmission(1, [{ w: 0.6, V: 1 }]).T).toBeCloseTo(flatBarrier(1, 1, 0.6), 6);
  });
  it('conserve probability on uneven ground and do not care which way they are crossed', () => {
    const steps = [{ w: 0.3, V: 0.8 }, { w: 0.5, V: -0.4 }, { w: 0.2, V: 1.4 }];
    const s = transmission(1, steps, 1, 0, 0.3);
    expect(s.T + s.R).toBeCloseTo(1, 10);
    expect(transmission(1, [...steps].reverse(), 1, 0.3, 0).T).toBeCloseTo(s.T, 10);
  });
  it('give the step formula 4k₁k₂/(k₁+k₂)²', () => {
    const [a, b] = [waveNumber(1), waveNumber(0.6)];
    expect(transmission(1, [], 1, 0, 0.4).T).toBeCloseTo((4 * a * b) / (a + b) ** 2, 12);
  });
  it('survive barriers far too thick for floating point', () => {
    const s = transmission(1, [{ w: 500, V: 5 }]);
    expect(s.T).toBe(0);
    expect(Number.isFinite(s.logT)).toBe(true);
    expect(s.logT).toBeCloseTo(-2 * 500 * Math.sqrt(4 / H2M) + Math.log((16 * 1 * 4) / 25), 6);
  });
  it('let everything through at the resonance of two barriers', () => {
    const b = { w: 0.3, V: 1 };
    const E0 = boundLevels([{ w: 1, V: 0 }], 1, 1)[0];
    let best = 0;
    for (let E = E0 * 0.85; E < E0 * 1.15; E += E0 * 1e-4) best = Math.max(best, transmission(E, [b, { w: 1, V: 0 }, b]).T);
    expect(best).toBeGreaterThan(0.999);
  });
  it('agree with a packet sent at them on the grid', () => {
    // Each grid point feels the barrier's average over its own cell, so the width is exact.
    const cell = 80 / 6001;
    const line = makeLine(-40, 40, 6000, (x) => 0.6 * Math.max(0, Math.min(1, (0.25 - Math.abs(x)) / cell + 0.5)));
    const k0 = waveNumber(0.5);
    const w = packet(line, -14, 3, k0);
    const step = makeStepper(line, 0.05);
    for (let i = 0; i < 1300; i++) step(w);
    let through = 0;
    line.x.forEach((x, i) => {
      if (x > 0) through += (w.re[i] ** 2 + w.im[i] ** 2) * line.h;
    });
    // The packet is a spread of energies: average the exact curve over it.
    let mean = 0;
    let total = 0;
    for (let z = -4; z <= 4; z += 0.05) {
      const k = k0 + z / 6;
      if (k <= 0) continue;
      const g = Math.exp(-z * z / 2);
      mean += g * transmission(kineticEnergy(k), [{ w: 0.5, V: 0.6 }]).T;
      total += g;
    }
    expect(through).toBeCloseTo(mean / total, 2);
  }, 60_000);
  it('fall off as the WKB estimate says when they are thick', () => {
    const smooth = slice((x) => 2 * Math.exp(-x * x), -4, 4, 800);
    const exact = transmission(0.5, smooth).logT;
    expect(Math.abs(exact - Math.log(wkb(0.5, smooth))) / Math.abs(exact)).toBeLessThan(0.06);
  });
});

describe('bands', () => {
  const cell = [{ w: 0.3, V: 0 }, { w: 0.1, V: 8 }];
  it('are where a long finite row has its levels, found without Bloch’s theorem', () => {
    const found = bands(cell, 3);
    const row = Array.from({ length: 30 }, () => cell).flat().slice(0, -1);
    const lv = boundLevels([{ w: 0.05, V: 8 }, ...row, { w: 0.05, V: 8 }], 8, 8, 60).filter((E) => E < 8);
    const [lo, hi] = found[0];
    const first = lv.slice(0, 30);
    expect(first[0]).toBeGreaterThan(lo - 0.02);
    expect(first[29]).toBeLessThan(hi + 0.02);
    expect(first[29] - first[0]).toBeGreaterThan(0.9 * (hi - lo));
    if (lv.length > 30) expect(lv[30]).toBeGreaterThan(found[1][0] - 0.02);
  });
  it('fill the whole line when the ground is flat', () => {
    for (const E of [0.1, 1, 7]) expect(halfTrace(E, [{ w: 0.4, V: 0 }])).toBeCloseTo(Math.cos(waveNumber(E) * 0.4), 12);
  });
  it('have energies that follow cos ka = half the trace', () => {
    const band = bands(cell, 1)[0];
    expect(bandEnergy(cell, band, 0)).toBeCloseTo(band[0], 6);
    expect(bandEnergy(cell, band, Math.PI)).toBeCloseTo(band[1], 6);
    const E = bandEnergy(cell, band, 1);
    expect(halfTrace(E, cell)).toBeCloseTo(Math.cos(1), 8);
  });
  it('shrink to the levels of one well as the walls grow', () => {
    const one = boundLevels([{ w: 0.3, V: 0 }], 8, 8)[0];
    const [lo, hi] = bands([{ w: 0.3, V: 0 }, { w: 0.8, V: 8 }], 1)[0];
    expect(hi - lo).toBeLessThan(1e-3);
    expect(lo).toBeLessThan(one + 1e-6);
    expect(hi).toBeGreaterThan(one - 1e-6);
  });
});
