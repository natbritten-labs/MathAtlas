import { describe, expect, it } from 'vitest';
import { integrate, makeRng } from '@/lib/qft/numerics';
import {
  ALPHA_INVERSE,
  G2_COEFFICIENTS,
  G2_MEASURED,
  G2_OTHER_TERMS,
  G2_OTHER_TERMS_FROM_ORDER,
  G2_TENTH_ORDER,
  G2_TENTH_ORDER_DIAGRAMS,
  TWO_SLIT,
  alphaInverseFromAnomaly,
  alphaInverseFromAnomalyUncertainty,
  cloneGaugeField,
  covariantEnergy,
  g2OtherTermsTotal,
  g2Prediction,
  g2PredictionUncertainty,
  g2Terms,
  gaugeTransform,
  hoppingEnergy,
  largestDifference,
  makeGaugeField,
  matchingDecimals,
  plaquettes,
  potentialIntegral,
  potentialPhases,
  ringCurrent,
  ringCurrentNumeric,
  ringGroundEnergy,
  ringLevel,
  ringLinkPhases,
  ringSpectrum,
  ringSpectrumExact,
  slitEnvelope,
  stringGaugeFunction,
  symmetricPotential,
  totalFlux,
  twistLink,
  twoSlitIntensity,
  wrapAngle,
  type GaugeField,
  type Point,
} from '@/lib/qft/gauge';

const TWO_PI = 2 * Math.PI;

/** A generic configuration: random matter field, random links. */
function randomField(n: number, seed: number): GaugeField {
  const rng = makeRng(seed);
  const f = makeGaugeField(n);
  for (let i = 0; i < n * n; i++) {
    f.re[i] = rng.gaussian();
    f.im[i] = rng.gaussian();
    f.ax[i] = TWO_PI * (rng.uniform() - 0.5);
    f.ay[i] = TWO_PI * (rng.uniform() - 0.5);
  }
  return f;
}

function randomAngles(count: number, seed: number): Float64Array {
  const rng = makeRng(seed);
  return Float64Array.from({ length: count }, () => TWO_PI * (rng.uniform() - 0.5));
}

describe('a phase at every point', () => {
  it('a field of equal phases with trivial links costs nothing', () => {
    const f = makeGaugeField(6);
    expect(hoppingEnergy(f)).toBe(0);
    expect(covariantEnergy(f)).toBe(0);
    expect(totalFlux(f)).toBe(0);
  });

  it('the plain hopping energy is unchanged by a global rotation', () => {
    const f = randomField(12, 1);
    const before = hoppingEnergy(f);
    gaugeTransform(f, new Float64Array(144).fill(1.2345), false);
    expect(Math.abs(hoppingEnergy(f) - before)).toBeLessThan(1e-11 * before);
  });

  it('the plain hopping energy changes under a local rotation', () => {
    const f = randomField(12, 2);
    const before = hoppingEnergy(f);
    gaugeTransform(f, randomAngles(144, 3), false);
    expect(Math.abs(hoppingEnergy(f) - before)).toBeGreaterThan(0.01 * before);
  });

  it('with trivial links the two energies are the same thing', () => {
    const f = randomField(8, 4);
    f.ax.fill(0);
    f.ay.fill(0);
    expect(covariantEnergy(f)).toBe(hoppingEnergy(f));
  });

  it('the covariant energy and every plaquette survive 100 random gauge transformations', () => {
    const f = randomField(12, 5);
    const energy = covariantEnergy(f);
    const flux = plaquettes(f);
    for (let k = 0; k < 100; k++) {
      const before = cloneGaugeField(f);
      gaugeTransform(f, randomAngles(144, 100 + k));
      // The description really does change …
      expect(largestDifference(before.ax, f.ax)).toBeGreaterThan(1);
      // … and nothing gauge invariant does.
      expect(Math.abs(covariantEnergy(f) - energy)).toBeLessThan(1e-12 * energy);
      expect(largestDifference(plaquettes(f), flux)).toBeLessThan(1e-12);
    }
  });

  it('twisting one link changes exactly two plaquettes, by plus and minus the twist', () => {
    for (const direction of ['x', 'y'] as const) {
      const f = randomField(12, 6);
      const before = plaquettes(f);
      const site = 5 + 12 * 7;
      twistLink(f, direction, site, 0.7);
      const after = plaquettes(f);
      const changed: number[] = [];
      for (let i = 0; i < 144; i++) if (Math.abs(after[i] - before[i]) > 1e-12) changed.push(i);
      expect(changed).toHaveLength(2);
      const deltas = changed.map((i) => after[i] - before[i]).sort((a, b) => a - b);
      expect(deltas[0]).toBeCloseTo(-0.7, 12);
      expect(deltas[1]).toBeCloseTo(0.7, 12);
      // The square above an x link, or to the right of a y link, contains it with a plus sign.
      expect(changed).toContain(site);
      expect(changed).toContain(direction === 'x' ? site - 12 : site - 1);
    }
  });

  it('a twist is physical: the covariant energy changes', () => {
    const f = randomField(12, 7);
    const before = covariantEnergy(f);
    twistLink(f, 'x', 30, 0.7);
    expect(Math.abs(covariantEnergy(f) - before)).toBeGreaterThan(1e-3);
  });

  it('the total flux through a torus is zero, and a multiple of 2π when reduced square by square', () => {
    const f = randomField(12, 8);
    const rng = makeRng(9);
    for (let k = 0; k < 50; k++) twistLink(f, rng.uniform() < 0.5 ? 'x' : 'y', rng.int(144), 6 * (rng.uniform() - 0.5));
    expect(Math.abs(totalFlux(f))).toBeLessThan(1e-10);
    let reduced = 0;
    for (const p of plaquettes(f)) reduced += wrapAngle(p);
    const turns = reduced / TWO_PI;
    expect(Math.abs(turns - Math.round(turns))).toBeLessThan(1e-9);
  });

  it('wrapAngle lands in (−π, π]', () => {
    expect(wrapAngle(3 * Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(wrapAngle(-Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(wrapAngle(TWO_PI + 0.25)).toBeCloseTo(0.25, 12);
    expect(wrapAngle(-0.25)).toBeCloseTo(-0.25, 12);
  });
});

describe('two slits round a solenoid', () => {
  const solenoid: Point = [TWO_SLIT.solenoidX, 0];

  it('the symmetric potential integrates along a segment to the angle swept over 2π', () => {
    const p: Point = [-7, 2];
    const q: Point = [9, 5];
    const numeric = integrate(
      (t) => {
        const a = symmetricPotential([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])], solenoid);
        return a[0] * (q[0] - p[0]) + a[1] * (q[1] - p[1]);
      },
      0,
      1,
      4000,
    );
    expect(potentialIntegral('symmetric', p, q, solenoid)).toBeCloseTo(numeric, 10);
  });

  it('the two potentials differ by the gradient of a function, so they are gauge equivalent', () => {
    const rng = makeRng(11);
    let crossings = 0;
    for (let k = 0; k < 400; k++) {
      const p: Point = [20 * (rng.uniform() - 0.5), 20 * (rng.uniform() - 0.5)];
      const q: Point = [20 * (rng.uniform() - 0.5), 20 * (rng.uniform() - 0.5)];
      const string = potentialIntegral('string', p, q, solenoid);
      const symmetric = potentialIntegral('symmetric', p, q, solenoid);
      if (string !== 0) crossings++;
      expect(string).toBeCloseTo(symmetric + stringGaugeFunction(q, solenoid) - stringGaugeFunction(p, solenoid), 10);
    }
    expect(crossings).toBeGreaterThan(20);
  });

  it('each path’s phase depends on the gauge; the difference is 2π per flux quantum in both', () => {
    for (const u of [-0.45, -0.2, 0, 0.13, 0.45]) {
      const a = potentialPhases(TWO_SLIT, 'symmetric', 0.3, u);
      const b = potentialPhases(TWO_SLIT, 'string', 0.3, u);
      expect(Math.abs(a.upper - b.upper)).toBeGreaterThan(0.5);
      expect(a.lower - a.upper).toBeCloseTo(TWO_PI * 0.3, 11);
      expect(b.lower - b.upper).toBeCloseTo(TWO_PI * 0.3, 11);
    }
  });

  it('the pattern is the same in both gauges', () => {
    for (const flux of [0, 0.25, 0.5, 0.8, 1.7, -0.4]) {
      for (let k = -50; k <= 50; k++) {
        const u = 0.009 * k;
        expect(
          Math.abs(twoSlitIntensity(TWO_SLIT, 'symmetric', flux, u) - twoSlitIntensity(TWO_SLIT, 'string', flux, u)),
        ).toBeLessThan(1e-12);
      }
    }
  });

  it('with no flux it is the textbook two-slit pattern', () => {
    const { separation, wavelength } = TWO_SLIT;
    for (const u of [0, 0.05, 0.2, -0.31]) {
      const expected = slitEnvelope(TWO_SLIT, u) * Math.cos((Math.PI * separation * u) / wavelength) ** 2;
      expect(twoSlitIntensity(TWO_SLIT, 'symmetric', 0, u)).toBeCloseTo(expected, 12);
    }
    expect(twoSlitIntensity(TWO_SLIT, 'string', 0, 0)).toBe(1);
  });

  it('the fringes move by one fringe per flux quantum under a fixed envelope', () => {
    const spacing = TWO_SLIT.wavelength / TWO_SLIT.separation;
    for (const flux of [0.2, 0.5, 1, 1.3]) {
      for (const u of [-0.2, 0.01, 0.17]) {
        // Divide out the envelope: what is left is the no-flux fringe pattern displaced by flux × spacing.
        const fringes = twoSlitIntensity(TWO_SLIT, 'symmetric', flux, u) / slitEnvelope(TWO_SLIT, u);
        const displaced = u + flux * spacing;
        const reference = twoSlitIntensity(TWO_SLIT, 'symmetric', 0, displaced) / slitEnvelope(TWO_SLIT, displaced);
        expect(fringes).toBeCloseTo(reference, 10);
      }
    }
  });

  it('a whole flux quantum is invisible', () => {
    for (let k = -40; k <= 40; k++) {
      const u = 0.011 * k;
      const base = twoSlitIntensity(TWO_SLIT, 'string', 0.37, u);
      expect(twoSlitIntensity(TWO_SLIT, 'string', 1.37, u)).toBeCloseTo(base, 11);
      expect(twoSlitIntensity(TWO_SLIT, 'symmetric', -0.63, u)).toBeCloseTo(base, 11);
    }
  });
});

describe('a ring threaded by flux', () => {
  it('both gauges carry the same total phase', () => {
    for (const gauge of ['uniform', 'one-link'] as const) {
      const sum = ringLinkPhases(9, 0.3, gauge).reduce((s, t) => s + t, 0);
      expect(sum).toBeCloseTo(TWO_PI * 0.3, 12);
    }
    expect(ringLinkPhases(9, 0.3, 'one-link').filter((t) => t !== 0)).toHaveLength(1);
  });

  it('the numerical spectrum is −2 cos((2πm + 2πΦ)/N)', () => {
    for (const n of [6, 13, 24, 40]) {
      for (const flux of [0, 0.2, 0.5, 0.77]) {
        expect(largestDifference(ringSpectrum(n, flux, 'uniform'), ringSpectrumExact(n, flux))).toBeLessThan(1e-11);
      }
    }
  });

  it('the spectrum is identical in both gauges', () => {
    for (const n of [6, 17, 40]) {
      for (const flux of [0.1, 0.5, 0.9, 1.6]) {
        expect(largestDifference(ringSpectrum(n, flux, 'uniform'), ringSpectrum(n, flux, 'one-link'))).toBeLessThan(
          1e-12,
        );
      }
    }
  });

  it('the spectrum has period one flux quantum, and is even in the flux', () => {
    for (const n of [6, 20]) {
      const base = ringSpectrum(n, 0.31, 'one-link');
      expect(largestDifference(base, ringSpectrum(n, 1.31, 'one-link'))).toBeLessThan(1e-12);
      expect(largestDifference(base, ringSpectrum(n, -0.31, 'one-link'))).toBeLessThan(1e-12);
      expect(largestDifference(ringSpectrumExact(n, 0.31), ringSpectrumExact(n, 2.31))).toBeLessThan(1e-12);
    }
  });

  it('each followed level is one of the eigenvalues, and the ground energy is the lowest', () => {
    const n = 10;
    const flux = 0.64;
    const spectrum = ringSpectrum(n, flux, 'uniform');
    for (let m = 0; m < n; m++) {
      const level = ringLevel(n, m, flux);
      expect(Math.min(...spectrum.map((e) => Math.abs(e - level)))).toBeLessThan(1e-12);
    }
    for (const f of [0, 0.2, 0.49, 0.51, 0.64, 1.3, -0.8]) {
      expect(ringGroundEnergy(n, f)).toBeCloseTo(ringSpectrum(n, f, 'one-link')[0], 12);
    }
  });

  it('the persistent current is minus the slope of the ground energy', () => {
    for (const n of [6, 12, 30]) {
      for (const flux of [-0.3, 0.1, 0.25, 0.4, 0.7, 1.2]) {
        const exact = ringCurrent(n, flux);
        const slope = -(ringGroundEnergy(n, flux + 1e-5) - ringGroundEnergy(n, flux - 1e-5)) / 2e-5;
        expect(exact).toBeCloseTo(slope, 8);
        expect(ringCurrentNumeric(n, flux, 'uniform')).toBeCloseTo(exact, 6);
        expect(ringCurrentNumeric(n, flux, 'one-link')).toBeCloseTo(exact, 6);
      }
    }
  });

  it('the current vanishes at whole flux and reverses across a level crossing', () => {
    expect(ringCurrent(12, 0)).toBeCloseTo(0, 12);
    expect(ringCurrent(12, 1)).toBeCloseTo(0, 12);
    expect(ringCurrent(12, 0.49)).toBeLessThan(0);
    expect(ringCurrent(12, 0.51)).toBeGreaterThan(0);
    expect(ringCurrent(12, 0.49)).toBeCloseTo(-ringCurrent(12, 0.51), 12);
  });
});

describe('the electron’s anomalous magnetic moment', () => {
  const volkov = G2_TENTH_ORDER['volkov-2024'];
  const revised = G2_TENTH_ORDER['ahkn-2025'];
  const old = G2_TENTH_ORDER['akn-2019'];

  it('every datum has an https source and a citation', () => {
    const all = [
      ...G2_COEFFICIENTS,
      ...Object.values(G2_TENTH_ORDER),
      ...G2_OTHER_TERMS,
      G2_MEASURED,
      ...Object.values(ALPHA_INVERSE),
    ];
    expect(all).toHaveLength(13);
    for (const d of all) {
      expect(d.url).toMatch(/^https:\/\/(arxiv\.org\/abs|doi\.org)\//);
      expect(d.citation.length).toBeGreaterThan(10);
      expect(Number.isFinite(d.value)).toBe(true);
      expect(d.uncertainty).toBeGreaterThanOrEqual(0);
    }
  });

  it('the diagram counts are 1, 7, 72, 891 and 12 672', () => {
    expect(G2_COEFFICIENTS.map((c) => c.diagrams)).toEqual([1, 7, 72, 891]);
    expect(G2_COEFFICIENTS.map((c) => c.order)).toEqual([1, 2, 3, 4]);
    expect(G2_TENTH_ORDER_DIAGRAMS).toBe(12672);
  });

  it('the two-loop coefficient is the closed form of Petermann and Sommerfield', () => {
    const zeta3 = 1.2020569031595942;
    const closed = 197 / 144 + Math.PI ** 2 / 12 + (3 / 4) * zeta3 - (Math.PI ** 2 / 2) * Math.log(2);
    expect(G2_COEFFICIENTS[1].value).toBeCloseTo(closed, 13);
  });

  it('Schwinger’s term alone is 0.0011614', () => {
    for (const alpha of Object.values(ALPHA_INVERSE)) {
      const schwinger = g2Prediction(alpha.value, volkov.value, 1);
      expect(schwinger).toBeCloseTo(1 / (TWO_PI * alpha.value), 15);
      expect(schwinger.toFixed(7)).toBe('0.0011614');
    }
    expect(g2Prediction(137.036, volkov.value, 0)).toBe(0);
  });

  it('the terms alternate in sign and shrink by a factor of a few hundred each', () => {
    const terms = g2Terms(ALPHA_INVERSE.rubidium.value, volkov.value);
    expect(terms.map((t) => Math.sign(t))).toEqual([1, -1, 1, -1, 1]);
    for (let n = 1; n < terms.length; n++) {
      const ratio = Math.abs(terms[n - 1] / terms[n]);
      expect(ratio).toBeGreaterThan(100);
      expect(ratio).toBeLessThan(700);
    }
    expect(terms[4]).toBeCloseTo(3.98e-13, 15);
  });

  it('the other terms come in from two loops and total 4.47 × 10⁻¹²', () => {
    expect(g2OtherTermsTotal()).toBeCloseTo(4.4708e-12, 16);
    const a = ALPHA_INVERSE.rubidium.value;
    expect(g2Prediction(a, volkov.value, 1, true)).toBe(g2Prediction(a, volkov.value, 1, false));
    expect(G2_OTHER_TERMS_FROM_ORDER).toBe(2);
    expect(g2Prediction(a, volkov.value, 2, true) - g2Prediction(a, volkov.value, 2, false)).toBeCloseTo(
      g2OtherTermsTotal(),
      18,
    );
  });

  // Published totals, reproduced from the pieces to the last digit quoted.
  it('reproduces the 2018 theory value of Aoyama, Kinoshita and Nio to 0.002 × 10⁻¹²', () => {
    // arXiv:1712.06060: with 1/α(Rb 2016) = 137.035 998 995 and C₅ = 6.675,
    // a(theory) = 1 159 652 182.032 × 10⁻¹².
    expect(Math.abs(g2Prediction(137.035998995, 6.675) - 1159652182.032e-12)).toBeLessThan(2e-15);
  });

  it('reproduces their 1/α from the 2008 measurement to 2 × 10⁻¹⁰', () => {
    // Same paper: a(2008) = 1 159 652 180.73 × 10⁻¹² gives 1/α = 137.035 999 1491.
    expect(Math.abs(alphaInverseFromAnomaly(1159652180.73e-12, 6.675) - 137.0359991491)).toBeLessThan(2e-10);
  });

  it('reproduces the 1/α of Fan and colleagues, 137.035 999 166 (15), with the coefficient they used', () => {
    // arXiv:2209.13084, with the 2019 coefficient 6.737; they note that Volkov’s
    // 2019 no-fermion-loop value would change the last digits from 66 to 59.
    expect(alphaInverseFromAnomaly(G2_MEASURED.value, old.value).toFixed(9)).toBe('137.035999166');
    expect(alphaInverseFromAnomaly(G2_MEASURED.value, 6.793 - 0.93042).toFixed(9)).toBe('137.035999159');
    expect(Math.abs(alphaInverseFromAnomalyUncertainty(G2_MEASURED, old) - 15e-9)).toBeLessThan(1e-9);
  });

  it('reproduces the tensions they quote: 2.1σ from rubidium, 3.9σ from caesium', () => {
    const pulls = (['rubidium', 'caesium'] as const).map((key) => {
      const alpha = ALPHA_INVERSE[key];
      const sigma = Math.hypot(G2_MEASURED.uncertainty, g2PredictionUncertainty(alpha, old).total);
      return (G2_MEASURED.value - g2Prediction(alpha.value, old.value)) / sigma;
    });
    expect(pulls[0]).toBeCloseTo(2.1, 1);
    expect(pulls[1]).toBeCloseTo(-3.9, 1);
  });

  it('the two atom-recoil values of α disagree by 5.5σ', () => {
    const { rubidium, caesium } = ALPHA_INVERSE;
    const sigma = (rubidium.value - caesium.value) / Math.hypot(rubidium.uncertainty, caesium.uncertainty);
    expect(sigma).toBeCloseTo(5.5, 1);
  });

  it('the two current tenth-order coefficients agree, and the superseded one does not', () => {
    expect(revised.value).toBeCloseTo(5.86958, 10);
    expect(Math.abs(volkov.value - revised.value)).toBeLessThan(Math.hypot(volkov.uncertainty, revised.uncertainty));
    expect(Math.abs(volkov.value - old.value) / Math.hypot(volkov.uncertainty, old.uncertainty)).toBeGreaterThan(4);
    expect(old.superseded).toBe(true);
    // The choice moves the prediction by less than half the experimental error.
    const a = ALPHA_INVERSE.rubidium.value;
    expect(Math.abs(g2Prediction(a, old.value) - g2Prediction(a, volkov.value))).toBeLessThan(
      G2_MEASURED.uncertainty / 2,
    );
  });

  it('the two values of α put the prediction on either side of the measurement', () => {
    const rb = g2Prediction(ALPHA_INVERSE.rubidium.value, volkov.value);
    const cs = g2Prediction(ALPHA_INVERSE.caesium.value, volkov.value);
    expect(rb).toBeLessThan(G2_MEASURED.value);
    expect(cs).toBeGreaterThan(G2_MEASURED.value);
    expect((G2_MEASURED.value - rb) * 1e12).toBeCloseTo(0.39, 2);
    expect((cs - G2_MEASURED.value) * 1e12).toBeCloseTo(0.96, 2);
    // Both agree with experiment to about one part in 10⁹ of a, 10⁻¹² of g/2.
    expect(Math.abs(cs - G2_MEASURED.value)).toBeLessThan(1.1e-12);
  });

  it('the prediction’s error is dominated by α, not by the theory or the measurement', () => {
    const rb = g2PredictionUncertainty(ALPHA_INVERSE.rubidium, volkov);
    const cs = g2PredictionUncertainty(ALPHA_INVERSE.caesium, volkov);
    expect(rb.alpha * 1e12).toBeCloseTo(0.093, 3);
    expect(cs.alpha * 1e12).toBeCloseTo(0.228, 3);
    expect(rb.tenthOrder * 1e12).toBeCloseTo(0.004, 3);
    expect(rb.hadronic * 1e12).toBeCloseTo(0.012, 3);
    expect(rb.alpha).toBeGreaterThan(5 * Math.hypot(rb.tenthOrder, rb.hadronic));
    expect(rb.total).toBeCloseTo(Math.hypot(rb.alpha, rb.tenthOrder, rb.hadronic), 20);
    // The gap between the two predictions is ten times the experimental error.
    const gap = g2Prediction(ALPHA_INVERSE.caesium.value, volkov.value) - g2Prediction(ALPHA_INVERSE.rubidium.value, volkov.value);
    expect(gap / G2_MEASURED.uncertainty).toBeGreaterThan(10);
  });

  it('inverting the prediction recovers the α that went in, and lands between the two atom values', () => {
    for (const alpha of Object.values(ALPHA_INVERSE)) {
      const a = g2Prediction(alpha.value, volkov.value);
      expect(alphaInverseFromAnomaly(a, volkov.value)).toBeCloseTo(alpha.value, 10);
    }
    const fromG = alphaInverseFromAnomaly(G2_MEASURED.value, volkov.value);
    expect(Math.abs(fromG - 137.0359991595)).toBeLessThan(2e-10);
    expect(fromG).toBeGreaterThan(ALPHA_INVERSE.caesium.value);
    expect(fromG).toBeLessThan(ALPHA_INVERSE.rubidium.value);
  });

  it('counts matching decimals', () => {
    expect(matchingDecimals(0.00115965218059, 0.00115965218059)).toBe(14);
    expect(matchingDecimals(0.00115965218059, 0.0011614097)).toBe(4);
    expect(matchingDecimals(0.00115965218059, 0)).toBe(2);
    expect(matchingDecimals(0.00115965218059, 0.00115965218019)).toBe(12);
    expect(matchingDecimals(1.5, 0.5)).toBe(0);
  });
});
