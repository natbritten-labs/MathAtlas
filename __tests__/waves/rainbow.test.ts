import { describe, expect, it } from 'vitest';
import { waterIndex } from '@/lib/waves/dispersion';
import { airyAi, BOW_ANGLES, BOW_NM, bowProfile, Rainbow, sunlight } from '@/lib/waves/rainbow';

const DEG = 180 / Math.PI;
const degrees = (j: number) => ((j + 0.5) * 90) / BOW_ANGLES;
const brightest = (light: ArrayLike<number>, from: number, to: number) => {
  let best = -1;
  for (let j = 0; j < light.length; j++) if (degrees(j) > from && degrees(j) < to && (best < 0 || light[j] > light[best])) best = j;
  return degrees(best);
};

/** The exact answer for a ball of water, from Maxwell's equations (Mie 1908), by the usual series */
function mie(x: number, n: number, theta: number): number {
  const terms = Math.ceil(x + 4 * x ** (1 / 3) + 2);
  const y = n * x;
  const D = new Float64Array(Math.ceil(y) + 40);
  for (let k = D.length - 1; k > 0; k--) D[k - 1] = k / y - 1 / (D[k] + k / y);
  let [psi0, psi1, chi0, chi1] = [Math.cos(x), Math.sin(x), -Math.sin(x), Math.cos(x)];
  let [pi0, pi1] = [0, 1];
  const mu = Math.cos(theta);
  const s = [0, 0, 0, 0];
  for (let k = 1; k <= terms; k++) {
    const psi = ((2 * k - 1) * psi1) / x - psi0;
    const chi = ((2 * k - 1) * chi1) / x - chi0;
    // a = top / (top − i bottom)
    const part = (w: number) => {
      const [top, bottom] = [w * psi - psi1, w * chi - chi1];
      const size = top * top + bottom * bottom;
      return [(top * top) / size, (top * bottom) / size];
    };
    const a = part(D[k] / n + k / x);
    const b = part(D[k] * n + k / x);
    const tau = k * mu * pi1 - (k + 1) * pi0;
    const f = (2 * k + 1) / (k * (k + 1));
    s[0] += f * (a[0] * pi1 + b[0] * tau); s[1] += f * (a[1] * pi1 + b[1] * tau);
    s[2] += f * (a[0] * tau + b[0] * pi1); s[3] += f * (a[1] * tau + b[1] * pi1);
    [psi0, psi1, chi0, chi1] = [psi1, psi, chi1, chi];
    [pi0, pi1] = [pi1, ((2 * k + 1) * mu * pi1 - (k + 1) * pi0) / k];
  }
  return (s[0] ** 2 + s[1] ** 2 + s[2] ** 2 + s[3] ** 2) / 2 / (x * x);
}

describe('the Airy function', () => {
  it('matches its tabulated values (NIST DLMF 9)', () => {
    expect(airyAi(0)[0]).toBeCloseTo(0.3550280539, 9);
    expect(airyAi(0)[1]).toBeCloseTo(-0.2588194038, 9);
    expect(airyAi(1)[0]).toBeCloseTo(0.1352924163, 9);
    expect(airyAi(-2.3381074105)[0]).toBeCloseTo(0, 8); // first zero
    expect(airyAi(-1.0187929716)[1]).toBeCloseTo(0, 8); // first peak
    expect(airyAi(-1.0187929716)[0]).toBeCloseTo(0.5356566560, 8);
    expect(airyAi(-10)[0]).toBeCloseTo(0.0402412385, 4);
  });
  it('has no step where the two series meet', () => {
    for (const x of [5, -5]) for (const i of [0, 1]) expect(airyAi(x * 1.0000001)[i]).toBeCloseTo(airyAi(x * 0.9999999)[i], 3);
  });
});

describe('the rainbow', () => {
  it('puts red at 42 degrees and violet near 40.5 in the first bow, and the other way round at 50 to 54 in the second', () => {
    const [red, violet] = [bowProfile(680, 1000), bowProfile(410, 1000)];
    expect(brightest(red, 30, 45)).toBeGreaterThan(41.7);
    expect(brightest(red, 30, 45)).toBeLessThan(42.4);
    expect(brightest(violet, 30, 45)).toBeGreaterThan(40);
    expect(brightest(violet, 30, 45)).toBeLessThan(40.8);
    expect(brightest(red, 46, 60)).toBeGreaterThan(50);
    expect(brightest(red, 46, 60)).toBeLessThan(51);
    expect(brightest(violet, 46, 60)).toBeGreaterThan(53);
    expect(brightest(violet, 46, 60)).toBeLessThan(54.2);
  });

  it('agrees with the exact solution of Maxwell’s equations, in place and in strength', () => {
    for (const [nm, radius] of [[650, 100], [450, 60]]) {
      const light = bowProfile(nm, radius, 0);
      const x = (2000 * Math.PI * radius) / nm;
      // Averages over about a degree remove the ripple made by light the approximation leaves out
      const compare = (from: number, to: number) => {
        let [ours, exact] = [0, 0];
        for (let j = 0; j < BOW_ANGLES; j++) {
          if (degrees(j) < from || degrees(j) > to) continue;
          ours += light[j];
          exact += mie(x, waterIndex(nm), Math.PI - degrees(j) / DEG);
        }
        return ours / exact;
      };
      for (const [from, to] of [[36, 37.5], [38, 39.2], [39.2, 40.4], [40.4, 41.6], [41.6, 42.6]]) expect(Math.abs(compare(from, to) - 1)).toBeLessThan(0.15);
      for (const [from, to] of [[50.5, 52.5], [52.5, 54.5], [54.5, 57]]) expect(Math.abs(compare(from, to) - 1)).toBeLessThan(0.2);
    }
  }, 30000);

  it('leaves a dark band between the bows, and is brighter inside the first than outside the second', () => {
    const light = bowProfile(550, 500);
    const mean = (a: number, b: number) => { const part = [...light].filter((_, j) => degrees(j) > a && degrees(j) < b); return part.reduce((s, v) => s + v) / part.length; };
    expect(mean(45, 48)).toBeLessThan(0.2 * mean(25, 35));
    expect(mean(45, 48)).toBeLessThan(0.6 * mean(58, 65));
    expect(mean(25, 35)).toBeGreaterThan(mean(58, 65));
  });

  it('turns into a wide, white fogbow when the drops are tiny', () => {
    const bow = new Rainbow();
    const light = sunlight(Math.PI / 2);
    const colourful = (radius: number) => {
      const out = new Float32Array(4 * BOW_ANGLES);
      bow.paint(radius, radius, 0, light, out);
      const green = Array.from({ length: BOW_ANGLES }, (_, j) => out[4 * j + 1]);
      const j = Math.floor((brightest(green, 30, 45) / 90) * BOW_ANGLES);
      const peak = green[j];
      const width = green.filter((v, i) => degrees(i) > 30 && degrees(i) < 46 && v > 0.6 * peak).length * (90 / BOW_ANGLES);
      const rgb = [out[4 * j], out[4 * j + 1], out[4 * j + 2]];
      return { width, purity: 1 - Math.min(...rgb) / Math.max(...rgb) };
    };
    const [rain, fog] = [colourful(500), colourful(10)];
    expect(fog.width).toBeGreaterThan(2 * rain.width);
    expect(fog.purity).toBeLessThan(0.5 * rain.purity);
  });

  it('is lit by sunlight that is white above the air and red at the horizon', () => {
    const sum = (rows: number[][]) => rows.reduce((s, row) => s.map((v, i) => v + row[i]), [0, 0, 0]);
    const high = sum(sunlight(Math.PI / 2));
    const low = sum(sunlight(0.02));
    expect(high[0] / high[2]).toBeLessThan(1.35);
    // So red that a screen would need less than no blue
    expect(low[2]).toBeLessThan(0.05 * low[0]);
    expect(low[1]).toBeLessThan(0.5 * low[0]);
    expect(BOW_NM[0]).toBeLessThan(400);
  });
});
