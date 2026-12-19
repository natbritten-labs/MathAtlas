import { describe, expect, it } from 'vitest';
import {
  J1_FIRST_ZERO,
  airy,
  apertureIntensity,
  besselJ1,
  filmReflectance,
  filmReflectanceTwoBeam,
  fringeSpacing,
  gratingAngle,
  phasorSum,
  rayleighAngle,
  slitsIntensity,
  twoSourceIntensity,
  twoStarDip,
} from '@/lib/waves/interference';
import {
  axisCrossing,
  brewsterAngle,
  criticalAngle,
  crossingTime,
  fastestCrossing,
  fresnel,
  lensmaker,
  magnification,
  parallelRayFocus,
  refract,
  sphericalLens,
  snellAngle,
  thinLensImage,
  trace,
  type Surface,
} from '@/lib/waves/rays';
import {
  airmass,
  descartesImpact,
  dropDeviation,
  dropPath,
  glassIndex,
  prismDeviation,
  prismMinimumDeviation,
  rainbowAngle,
  rainbowAngleByScan,
  rayleighDepth,
  skyRadiance,
  sunTransmission,
  waterIndex,
} from '@/lib/waves/dispersion';
import { apply, equalStepsTransmission, intensity, linear, malus, polariser, throughPolarisers, wavePlate, fieldEllipse } from '@/lib/waves/polarisation';
import { cie, fitGamut, reflectedColour, spectrumToXyz, wavelengthColour, xyzToLinearRgb } from '@/lib/waves/colour';

const DEG = Math.PI / 180;

describe('interference', () => {
  it('two sources: bright on the centre line, dark half a wavelength off', () => {
    const d = 4;
    const lambda = 1;
    const far = 2000;
    const bright = twoSourceIntensity(0, far, d, lambda);
    // First dark fringe where d sin θ = λ/2.
    const theta = Math.asin(lambda / (2 * d));
    const dark = twoSourceIntensity(far * Math.tan(theta), far, d, lambda);
    expect(dark / bright).toBeLessThan(1e-3);
    expect(fringeSpacing(500e-9, 1, 0.5e-3)).toBeCloseTo(1e-3, 12);
  });

  it('a numerical Huygens sum over the slit reproduces sinc²', () => {
    const a = 5;
    const lambda = 1;
    const norm = apertureIntensity(0, lambda, [[-a / 2, a / 2]], 40);
    for (const deg of [3, 7, 11.5, 20, 35]) {
      const th = deg * DEG;
      expect(apertureIntensity(th, lambda, [[-a / 2, a / 2]], 40) / norm).toBeCloseTo(slitsIntensity(th, lambda, a, 0, 1), 3);
    }
  });

  it('N slits: numerical sum equals the closed form, with N − 2 secondary peaks between orders', () => {
    const a = 0.4;
    const d = 2;
    const N = 5;
    const openings: [number, number][] = Array.from({ length: N }, (_, j) => {
      const c = (j - (N - 1) / 2) * d;
      return [c - a / 2, c + a / 2];
    });
    const norm = apertureIntensity(0, 1, openings, 60);
    for (const deg of [2, 9, 14.48, 22]) {
      const th = deg * DEG;
      expect(apertureIntensity(th, 1, openings, 60) / norm).toBeCloseTo(slitsIntensity(th, 1, a, d, N), 3);
    }
    // Principal maximum at sin θ = λ/d.
    expect(slitsIntensity(Math.asin(0.5), 1, 0, d, N)).toBeCloseTo(1, 9);
    expect(Math.sin(gratingAngle(1, 0.65, 1.6, 0))).toBeCloseTo(0.65 / 1.6, 12);
    // Red light straight down on a CD has two orders a side; on a Blu-ray disc it has none.
    expect([-3, -2, -1, 0, 1, 2, 3].filter((m) => Number.isFinite(gratingAngle(m, 0.65, 1.6, 0)))).toEqual([-2, -1, 0, 1, 2]);
    expect(gratingAngle(1, 0.65, 0.32, 0)).toBeNaN();
    // m = 0 is the mirror reflection.
    expect(gratingAngle(0, 0.65, 1.6, 0.4)).toBeCloseTo(0.4, 12);
  });

  it('Bessel J₁ and the Airy pattern', () => {
    expect(besselJ1(1)).toBeCloseTo(0.44005058574493355, 12);
    expect(besselJ1(10)).toBeCloseTo(0.04347274616886144, 12);
    expect(besselJ1(J1_FIRST_ZERO)).toBeCloseTo(0, 12);
    expect(airy(0)).toBe(1);
    expect(airy(J1_FIRST_ZERO)).toBeCloseTo(0, 12);
    // Rayleigh: 1.22 λ/D.
    expect(rayleighAngle(550e-9, 2.4) / (550e-9 / 2.4)).toBeCloseTo(1.21967, 4);
  });

  it('two stars at the Rayleigh limit leave a dip of about 26%', () => {
    const lambda = 1;
    const D = 100;
    const sep = rayleighAngle(lambda, D);
    expect(twoStarDip(sep, lambda, D)).toBeCloseTo(0.735, 2);
    expect(twoStarDip(sep * 0.5, lambda, D)).toBeGreaterThan(0.99);
  });

  it('thin films: the exact sum is close to two beams for a soap film, and a quarter-wave layer cancels', () => {
    for (const t of [100, 300, 450]) {
      expect(filmReflectance(t, 550, 1, 1.33, 1)).toBeCloseTo(filmReflectanceTwoBeam(t, 550, 1.33), 2);
    }
    // Very thin film: black (destructive), as in the top of a draining bubble.
    expect(filmReflectance(2, 550, 1, 1.33, 1)).toBeLessThan(1e-3);
    // Quarter-wave antireflection coating with n₁ = √n₂ on glass.
    const n2 = 1.52;
    const n1 = Math.sqrt(n2);
    expect(filmReflectance(550 / (4 * n1), 550, 1, n1, n2)).toBeCloseTo(0, 10);
    expect(phasorSum(1, 1, Math.PI)).toBeCloseTo(0, 12);
    expect(phasorSum(1, 1, 0)).toBe(2);
  });
});

describe('rays', () => {
  it('vector refraction obeys Snell, and reports total internal reflection', () => {
    const th = 40 * DEG;
    const d: [number, number] = [Math.sin(th), -Math.cos(th)];
    const out = refract(d, [0, 1], 1, 1.5)!;
    expect(Math.asin(out[0])).toBeCloseTo(snellAngle(th, 1, 1.5), 12);
    expect(refract([Math.sin(50 * DEG), -Math.cos(50 * DEG)], [0, 1], 1.5, 1)).toBeNull();
    expect(criticalAngle(1.5, 1) / DEG).toBeCloseTo(41.81, 2);
  });

  it('Fermat’s least time gives Snell’s law', () => {
    const v1 = 7;
    const v2 = 2;
    const x = fastestCrossing(3, 4, 10, v1, v2);
    const sin1 = x / Math.hypot(x, 3);
    const sin2 = (10 - x) / Math.hypot(10 - x, 4);
    expect(sin1 / v1).toBeCloseTo(sin2 / v2, 7);
    expect(crossingTime(x, 3, 4, 10, v1, v2)).toBeLessThan(crossingTime(x + 0.01, 3, 4, 10, v1, v2));
  });

  it('Fresnel: normal incidence 4% for glass, p vanishes at Brewster, energy is between 0 and 1', () => {
    const n = 1.5;
    expect(fresnel(0, 1, n).s).toBeCloseTo(0.04, 12);
    expect(fresnel(brewsterAngle(1, n), 1, n).p).toBeCloseTo(0, 12);
    expect(brewsterAngle(1, n) / DEG).toBeCloseTo(56.31, 2);
    for (let a = 0; a < 90; a += 7) {
      const { s, p } = fresnel(a * DEG, 1, n);
      expect(s).toBeGreaterThanOrEqual(p - 1e-12);
      expect(s).toBeLessThanOrEqual(1);
    }
    expect(fresnel(60 * DEG, 1.5, 1)).toEqual({ s: 1, p: 1 });
  });

  it('thin lens equation and magnification', () => {
    expect(thinLensImage(30, 10)).toBeCloseTo(15, 12);
    expect(magnification(30, 15)).toBeCloseTo(-0.5, 12);
    expect(thinLensImage(5, 10)).toBeCloseTo(-10, 12); // virtual image, magnifying glass
    expect(thinLensImage(10, 10)).toBe(Infinity);
  });

  it('tracing a thin spherical lens agrees with the lensmaker focal length near the axis', () => {
    const n = 1.5;
    const R = 20;
    const lens = sphericalLens(0, R, -R, 0.4, n, 3);
    const f = lensmaker(n, R, -R, 0.4);
    // Back focal distance from the rear vertex: f(1 − (n − 1)d/(nR₁)).
    const focus = parallelRayFocus(0.05, lens);
    expect(focus - 0.2).toBeCloseTo(f * (1 - (0.5 * 0.4) / (n * R)), 3);
    // Spherical aberration: marginal rays focus closer.
    expect(parallelRayFocus(2.8, lens)).toBeLessThan(focus - 0.1);
  });

  it('a lens with one flat face passes every ray through exactly two surfaces', () => {
    const n = 1.5;
    const R = 100 * (n - 1);
    for (const [R1, R2] of [[R, -1e7], [1e7, -R]]) {
      const lens = sphericalLens(0, R1, R2, 9, n, 26);
      for (let y = -25; y <= 25; y += 0.625) {
        const r = trace([-60, y], [1, 0], lens, { escapeLength: 1 });
        expect(r.events.map((e) => e.kind)).toEqual(['refract', 'refract']);
      }
      expect(parallelRayFocus(0.01, lens, -60)).toBeCloseTo(R1 > 1e6 ? 104.5 : 98.5, 2);
    }
  });

  it('a concave mirror brings paraxial rays to R/2', () => {
    const R = 10;
    const mirror: Surface = { kind: 'arc', centre: [0, 0], radius: R, start: -0.4, sweep: 0.8, front: 1, back: 1, mirror: true };
    const r = trace([-5, 0.05], [1, 0], [mirror], { escapeLength: 1 });
    expect(r.events[0].kind).toBe('mirror');
    expect(axisCrossing(r.points[1], r.direction)).toBeCloseTo(R / 2, 3);
  });

  it('a ray in a glass slab exits parallel to how it entered', () => {
    const slab: Surface[] = [
      { kind: 'segment', a: [0, -5], b: [0, 5], front: 1, back: 1.5 },
      { kind: 'segment', a: [2, 5], b: [2, -5], front: 1, back: 1.5 },
    ];
    const r = trace([-2, 0], [1, 0.4], slab);
    const d0 = Math.atan2(0.4, 1);
    expect(Math.atan2(r.direction[1], r.direction[0])).toBeCloseTo(d0, 12);
    expect(r.events.map((e) => e.kind)).toEqual(['refract', 'refract']);
  });
});

describe('dispersion, rainbows and the sky', () => {
  it('water and glass indices match tabulated values', () => {
    // Daimon & Masumura at 589.3 nm, 20 °C: 1.3330; N-BK7 n_d = 1.5168.
    expect(waterIndex(589.3)).toBeCloseTo(1.333, 3);
    expect(glassIndex(587.6)).toBeCloseTo(1.5168, 4);
    // Normal dispersion: blue bends more.
    expect(waterIndex(450)).toBeGreaterThan(waterIndex(650));
  });

  it('the primary bow is near 42° and the secondary near 51°, red outside on the primary', () => {
    const red = waterIndex(650);
    const blue = waterIndex(450);
    expect(rainbowAngle(red, 1) / DEG).toBeCloseTo(42.3, 0);
    expect(rainbowAngle(red, 2) / DEG).toBeCloseTo(50.4, 0);
    expect(rainbowAngle(red, 1)).toBeGreaterThan(rainbowAngle(blue, 1));
    expect(rainbowAngle(red, 2)).toBeLessThan(rainbowAngle(blue, 2));
    for (const k of [1, 2] as const) expect(rainbowAngleByScan(red, k)).toBeCloseTo(rainbowAngle(red, k), 5);
    // Descartes's ray is where dD/db = 0.
    const b = descartesImpact(red, 1);
    expect((dropDeviation(b + 1e-5, red, 1) - dropDeviation(b - 1e-5, red, 1)) / 2e-5).toBeCloseTo(0, 3);
  });

  it('the drawn path leaves in the direction of the deviation', () => {
    const n = 1.333;
    const pts = dropPath(0.86, n, 1);
    const [x1, y1] = pts[pts.length - 2];
    const [x2, y2] = pts[pts.length - 1];
    expect(Math.hypot(x1, y1)).toBeCloseTo(1, 12);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    expect(Math.cos(angle)).toBeCloseTo(Math.cos(-dropDeviation(0.86, n, 1)), 12);
  });

  it('prisms: the scanned minimum equals the closed form', () => {
    const A = 60 * DEG;
    const n = 1.5168;
    let min = Infinity;
    for (let i = 30; i < 90; i += 0.01) min = Math.min(min, prismDeviation(i * DEG, A, n) || Infinity);
    expect(min).toBeCloseTo(prismMinimumDeviation(A, n), 6);
    expect(prismDeviation(5 * DEG, A, n)).toBeNaN();
  });

  it('Rayleigh: blue is scattered about 5.5 times as much as red; airmass is 1 overhead and about 38 at the horizon', () => {
    expect(rayleighDepth(450) / rayleighDepth(700)).toBeGreaterThan(5.5);
    expect(rayleighDepth(550)).toBeCloseTo(0.0973, 3);
    expect(airmass(0)).toBeCloseTo(1, 3);
    expect(airmass(90 * DEG)).toBeCloseTo(38.09, 0);
    expect(sunTransmission(450, 88 * DEG)).toBeLessThan(sunTransmission(650, 88 * DEG));
  });

  it('the sky overhead is blue and the setting Sun is red', () => {
    const zs = 30 * DEG;
    const sky = xyzToLinearRgb(spectrumToXyz((nm) => skyRadiance(nm, zs, 0, Math.cos(zs)) * 1e3));
    expect(sky[2]).toBeGreaterThan(sky[0]);
    const sunset = reflectedColour((nm) => sunTransmission(nm, 89 * DEG));
    expect(sunset[0]).toBeGreaterThan(sunset[2] * 3);
    const noon = reflectedColour((nm) => sunTransmission(nm, 0));
    expect(noon[0] / noon[2]).toBeLessThan(1.3);
  });
});

describe('colour', () => {
  it('the colour-matching functions peak in the right places', () => {
    expect(cie(555)[1]).toBeGreaterThan(cie(500)[1]);
    expect(cie(450)[2]).toBeGreaterThan(cie(600)[2]);
    expect(cie(600)[0]).toBeGreaterThan(1);
  });

  it('a flat spectrum under sunlight is white and out-of-gamut colours are brought in', () => {
    const white = reflectedColour(() => 1);
    for (const c of white) expect(c).toBeCloseTo(white[0], 1);
    const fitted = fitGamut([-0.2, 0.5, 1.6]);
    expect(Math.min(...fitted)).toBeGreaterThanOrEqual(-1e-12);
    expect(Math.max(...fitted)).toBeLessThanOrEqual(1 + 1e-12);
    expect(wavelengthColour(650)).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  });
});

describe('polarisation', () => {
  it('Malus’s law from Jones matrices', () => {
    for (const a of [0, 20, 45, 77, 90]) {
      const out = apply(polariser(a * DEG), linear(0));
      expect(intensity(out)).toBeCloseTo(malus(a * DEG), 12);
    }
  });

  it('crossed polarisers block everything; a third at 45° between them lets an eighth through', () => {
    expect(throughPolarisers([0, Math.PI / 2])).toBeCloseTo(0, 12);
    expect(throughPolarisers([0, Math.PI / 4, Math.PI / 2])).toBeCloseTo(0.125, 12);
    for (const N of [2, 3, 5, 10]) {
      const angles = Array.from({ length: N }, (_, i) => (i * Math.PI) / 2 / (N - 1));
      expect(throughPolarisers(angles)).toBeCloseTo(equalStepsTransmission(N), 12);
    }
    expect(equalStepsTransmission(100)).toBeGreaterThan(0.48);
  });

  it('a quarter-wave plate at 45° makes circular light', () => {
    const out = apply(wavePlate(Math.PI / 4, Math.PI / 2), linear(0));
    const ellipse = fieldEllipse(out);
    for (const [x, y] of ellipse) expect(Math.hypot(x, y)).toBeCloseTo(Math.SQRT1_2, 9);
    // A half-wave plate at 22.5° turns 0° into 45°.
    const turned = apply(wavePlate(Math.PI / 8, Math.PI), linear(0));
    expect(intensity(apply(polariser(Math.PI / 4), turned))).toBeCloseTo(1, 12);
  });
});
