import { describe, expect, it } from 'vitest';
import { averagePosition } from '@/lib/quantum-mechanics/cloud';
import { meanRadius, orbital, type Orbital } from '@/lib/quantum-mechanics/hydrogen';
import { look, stateOf, waveAt } from '@/lib/quantum-mechanics/looks';

const STATES: Orbital[] = [
  { n: 2, l: 1, m: 0, real: false }, { n: 4, l: 2, m: 1, real: false }, { n: 5, l: 2, m: -2, real: false }, { n: 4, l: 2, m: 2, real: true }, { n: 5, l: 3, m: 1, real: true },
];
/** Random numbers that are the same every time */
const seeded = () => { let s = 7; return () => ((s = (s * 48271) % 2147483647) / 2147483647); };

describe('looking for the electron', () => {
  it.each(STATES)('works ψ out as hydrogen.ts does for %j', (o) => {
    const s = stateOf(o);
    const random = seeded();
    for (let i = 0; i < 60; i++) {
      const p = [0, 0, 0].map(() => (random() - 0.5) * 20) as [number, number, number];
      const [re, im] = orbital(o, ...p);
      const sign = !o.real && o.m > 0 && o.m % 2 ? -1 : 1;
      const [x, y] = waveAt(s, ...p);
      expect(Math.hypot(x - sign * re, y - sign * im)).toBeLessThan(1e-4);
    }
  });

  it.each(STATES)('finds it at the right distance on average for %j', (o) => {
    const s = stateOf(o);
    const random = seeded();
    let sum = 0;
    for (let i = 0; i < 20000; i++) sum += Math.hypot(...look(s, s, 0, 0, random));
    expect(sum / 20000 / meanRadius(o.n, o.l)).toBeCloseTo(1, 1);
  });

  it('sways as it should part of the way through a jump', () => {
    const [a, b]: Orbital[] = [{ n: 4, l: 2, m: 0, real: false }, { n: 2, l: 1, m: 0, real: false }];
    const random = seeded();
    for (const angle of [0, 2]) {
      let z = 0;
      for (let i = 0; i < 40000; i++) z += look(stateOf(a), stateOf(b), 0.5, angle, random)[2];
      expect(Math.abs(z / 40000 - averagePosition(a, b, 0.5, angle)[2])).toBeLessThan(0.25);
    }
  });
});
