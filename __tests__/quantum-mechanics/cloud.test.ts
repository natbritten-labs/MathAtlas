import { describe, expect, it } from 'vitest';
import { averagePosition, beatRate, makeCloud } from '@/lib/quantum-mechanics/cloud';
import { type Orbital } from '@/lib/quantum-mechanics/hydrogen';
import { lineWavelength } from '@/lib/quantum-mechanics/hydrogen';
import { LIGHT } from '@/lib/quantum-mechanics/units';

const S = (n: number, l: number, m: number, real = false): Orbital => ({ n, l, m, real });

/** Norm and mean position of the drawn pair, summed over the cube. */
function sums(a: Orbital, b: Orbital, share: number, angle: number, n = 72) {
  const c = makeCloud(a, b, n);
  const h = (2 * c.half) / n;
  const [ca, cb] = [Math.sqrt(1 - share), Math.sqrt(share)];
  const [cos, sin] = [Math.cos(angle), -Math.sin(angle)];
  const out = [0, 0, 0, 0];
  for (let k = 0, i = 0; k < n; k++)
    for (let j = 0; j < n; j++)
      for (let q = 0; q < n; q++, i += 4) {
        const re = ca * c.data[i] + cb * (c.data[i + 2] * cos - c.data[i + 3] * sin);
        const im = ca * c.data[i + 1] + cb * (c.data[i + 2] * sin + c.data[i + 3] * cos);
        const p = (re * re + im * im) * h ** 3;
        out[0] += p;
        out[1] += p * (-c.half + (q + 0.5) * h);
        out[2] += p * (-c.half + (j + 0.5) * h);
        out[3] += p * (-c.half + (k + 0.5) * h);
      }
  return out;
}

describe('hydrogen as a cloud', () => {
  it('holds nearly all of the electron', () => {
    for (const o of [S(2, 1, 0), S(3, 2, 1), S(4, 3, -2), S(4, 0, 0)]) expect(sums(o, o, 0, 0)[0]).toBeGreaterThan(0.985);
  });

  it('sways as the dipole formula says, in every direction', () => {
    for (const [a, b] of [
      [S(1, 0, 0), S(2, 1, 0)],
      [S(1, 0, 0), S(2, 1, 1)],
      [S(1, 0, 0), S(2, 1, -1)],
      [S(2, 1, 1), S(3, 2, 2)],
      [S(1, 0, 0), S(3, 2, 0)],
    ] as const)
      for (const angle of [0, 1, 2.5]) {
        const got = sums(a, b, 0.5, angle);
        averagePosition(a, b, 0.5, angle).forEach((v, i) => expect(got[i + 1]).toBeCloseTo(v, 1));
      }
    expect(averagePosition(S(1, 0, 0), S(2, 1, 0), 0.5, 0)[2]).toBeCloseTo(0.7449, 3);
  });

  it('beats at the frequency of the light', () => {
    const period = (2 * Math.PI) / beatRate(S(1, 0, 0), S(2, 1, 0));
    expect(period * LIGHT).toBeCloseTo(lineWavelength(2, 1), 6);
  });
});
