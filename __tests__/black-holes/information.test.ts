import { describe, expect, it } from 'vitest';
import { PAGE_TIME_FRACTION, entanglementEntropy, haarUnitary, haydenPreskill, islandModel, randomState, rng, subsetEntropy } from '@/lib/black-holes/information';

describe('subset entropies', () => {
  it('agree with the contiguous entropy, and with the complement', () => {
    const state = randomState(7, rng(3));
    for (let k = 1; k < 7; k++) {
      const first = Array.from({ length: k }, (_, i) => i);
      const rest = Array.from({ length: 7 - k }, (_, i) => k + i);
      expect(subsetEntropy(state, 7, first)).toBeCloseTo(entanglementEntropy(state, 7, k), 9);
      expect(subsetEntropy(state, 7, rest)).toBeCloseTo(entanglementEntropy(state, 7, k), 9);
    }
    expect(subsetEntropy(state, 7, [])).toBe(0);
    expect(subsetEntropy(state, 7, [0, 1, 2, 3, 4, 5, 6])).toBe(0);
  });

  it('a Bell pair between qubits 0 and 2 has ln 2 on each, zero on the pair', () => {
    // |00⟩ + |11⟩ on qubits 0, 2 with qubit 1 in |0⟩: basis indices 0b000 and 0b101.
    const re = new Float64Array(8);
    re[0] = Math.SQRT1_2;
    re[5] = Math.SQRT1_2;
    const state = { re, im: new Float64Array(8) };
    expect(subsetEntropy(state, 3, [0])).toBeCloseTo(Math.LN2, 12);
    expect(subsetEntropy(state, 3, [2])).toBeCloseTo(Math.LN2, 12);
    expect(subsetEntropy(state, 3, [1])).toBeCloseTo(0, 12);
    expect(subsetEntropy(state, 3, [0, 2])).toBeCloseTo(0, 12);
  });
});

describe('Haar-random unitaries', () => {
  it('are unitary', () => {
    const d = 8;
    const U = haarUnitary(d, rng(11));
    for (let a = 0; a < d; a++) {
      for (let b = 0; b < d; b++) {
        let re = 0;
        let im = 0;
        for (let r = 0; r < d; r++) {
          re += U.re[r][a] * U.re[r][b] + U.im[r][a] * U.im[r][b];
          im += U.re[r][a] * U.im[r][b] - U.im[r][a] * U.re[r][b];
        }
        expect(re).toBeCloseTo(a === b ? 1 : 0, 10);
        expect(im).toBeCloseTo(0, 10);
      }
    }
  });
});

describe('Hayden–Preskill', () => {
  it('nothing is learnt before any qubit is radiated, and everything once the hole is gone', () => {
    for (const old of [true, false]) {
      const curve = haydenPreskill(3, old, 5);
      expect(curve[0]).toBeCloseTo(old ? 0 : 0, 9);
      expect(curve[curve.length - 1]).toBeCloseTo(1, 9);
      curve.forEach((v) => {
        expect(v).toBeGreaterThanOrEqual(-1e-9);
        expect(v).toBeLessThanOrEqual(1 + 1e-9);
      });
    }
  });

  it('an old hole gives the diary back after a few qubits; a young one only after about half', () => {
    const oldAvg = [0, 0, 0, 0, 0, 0];
    const youngAvg = [0, 0, 0, 0, 0, 0];
    const seeds = [1, 2, 3, 4, 5, 6];
    for (const s of seeds) {
      haydenPreskill(4, true, s).forEach((v, k) => (oldAvg[k] += v / seeds.length));
      haydenPreskill(4, false, s).forEach((v, k) => (youngAvg[k] += v / seeds.length));
    }
    // Old hole: after 2 of its 5 qubits, nearly all the diary is out.
    expect(oldAvg[2]).toBeGreaterThan(0.85);
    // Young hole: with 1 of 5 radiated the radiation knows almost nothing, and with 2 still little.
    expect(youngAvg[1]).toBeLessThan(0.15);
    expect(youngAvg[2]).toBeLessThan(0.4);
    expect(oldAvg[2]).toBeGreaterThan(youngAvg[2] + 0.4);
  });
});

describe('island model', () => {
  it('rises, turns at the Page time and falls to zero', () => {
    expect(islandModel(0).radiation).toBe(0);
    expect(islandModel(1).radiation).toBe(0);
    const p = islandModel(PAGE_TIME_FRACTION);
    expect(p.hawking).toBeCloseTo(p.hole, 12);
    expect(p.hole).toBeCloseTo(4 / 7, 12);
    expect(PAGE_TIME_FRACTION).toBeCloseTo(0.568, 3);
    expect(islandModel(1).hawking).toBeCloseTo(4 / 3, 12);
    expect(islandModel(PAGE_TIME_FRACTION - 0.1).radiation).toBeCloseTo(islandModel(PAGE_TIME_FRACTION - 0.1).hawking, 12);
    expect(islandModel(PAGE_TIME_FRACTION + 0.1).radiation).toBeCloseTo(islandModel(PAGE_TIME_FRACTION + 0.1).hole, 12);
  });
});
