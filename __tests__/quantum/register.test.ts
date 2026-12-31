import { describe, expect, it } from 'vitest';
import { ANSWERS, average, BEST_ROUNDS, bitOf, bits, equalMixture, mark, mirror, QUBITS, read } from '@/lib/quantum/register';
import { PLATES, SPACE_KELVIN } from '@/lib/quantum/refrigerator';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { cold, OPENING } from '@/components/Quantum/Room/words';

const after = (rounds: number, answer: number) => {
  let state = equalMixture();
  for (let k = 0; k < rounds; k++) state = mirror(mark(state, answer));
  return state;
};
const theta = Math.asin(1 / 8);

describe('six qubits', () => {
  it('write an answer with qubit 0 first, as the circuit lessons do', () => {
    expect(bits(0b101101)).toBe('101101');
    expect(bits(5)).toBe('000101');
    for (let i = 0; i < ANSWERS; i++) expect(Array.from({ length: QUBITS }, (_, q) => bitOf(i, q)).join('')).toBe(bits(i));
  });

  it('begin in an equal mixture', () => {
    for (const a of equalMixture()) expect(a).toBeCloseTo(1 / 8, 12);
  });
});

describe('one round, built from gates', () => {
  // An uneven state, so that nothing cancels by luck
  const random = makeRandom(3);
  const raw = Array.from({ length: ANSWERS }, () => random() - 0.4);
  const size = Math.hypot(...raw);
  const state = Float64Array.from(raw, (a) => a / size);

  it('turns the sign of the marked answer and of no other, for all 64', () => {
    for (let answer = 0; answer < ANSWERS; answer++) mark(state, answer).forEach((a, i) => expect(a).toBeCloseTo(i === answer ? -state[i] : state[i], 12));
  });

  it('reflects every amplitude about the average', () => {
    const mean = raw.reduce((s, a) => s + a, 0) / size / ANSWERS;
    expect(average(state)).toBeCloseTo(mean, 12);
    mirror(state).forEach((a, i) => expect(a).toBeCloseTo(2 * mean - state[i], 12));
  });
});

describe("Grover's search among 64", () => {
  it('finds the answer with chance sin²((2k + 1)θ), and keeps the chances adding up to 1', () => {
    for (const answer of [0, 45, 63]) for (let k = 0; k <= 12; k++) {
      const state = after(k, answer);
      expect(state[answer] ** 2).toBeCloseTo(Math.sin((2 * k + 1) * theta) ** 2, 10);
      expect(state.reduce((s, a) => s + a * a, 0)).toBeCloseTo(1, 10);
      const others = state.filter((_, i) => i !== answer);
      expect(Math.max(...others) - Math.min(...others)).toBeLessThan(1e-10);
    }
  });

  it('is at its best after 6 rounds, at 99.7%, and gets worse after that', () => {
    const chance = Array.from({ length: 13 }, (_, k) => after(k, 45)[45] ** 2);
    expect(chance.indexOf(Math.max(...chance))).toBe(6);
    expect(BEST_ROUNDS).toBe(6);
    expect((100 * chance[6]).toFixed(1)).toBe('99.7');
    for (let k = 7; k <= 12; k++) expect(chance[k]).toBeLessThan(chance[k - 1]);
    expect(chance[12]).toBeLessThan(0.001);
  });

  it('is read as often as the amplitudes say', () => {
    const random = makeRandom(11);
    const state = after(2, 9);
    const draws = 60000;
    const counts = new Array<number>(ANSWERS).fill(0);
    for (let k = 0; k < draws; k++) counts[read(state, random)]++;
    const p = Math.sin(5 * theta) ** 2;
    expect(Math.abs(counts[9] / draws - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / draws));
    const rest = (1 - p) / 63;
    const chi = counts.reduce((s, n, i) => s + (n - draws * (i === 9 ? p : rest)) ** 2 / (draws * (i === 9 ? p : rest)), 0);
    // 63 degrees of freedom: 63 on average, above 104 once in a thousand
    expect(chi).toBeLessThan(104);
    expect(read(state, () => 1 - 1e-16)).toBe(63);
  });

  it('beats guessing one at a time, which takes 32.5 tries on average', () => {
    const tries = Array.from({ length: ANSWERS }, (_, k) => k + 1).reduce((s, n) => s + n, 0) / ANSWERS;
    expect(tries).toBe(32.5);
    expect(OPENING.some(([, line]) => line.includes('about 32 tries'))).toBe(true);
  });
});

describe('the refrigerator', () => {
  it('has round temperatures close to those measured in one machine', () => {
    // Krinner et al. 2019, table 1
    const measured = [35, 2.85, 0.882, 0.082, 0.006];
    PLATES.forEach(({ kelvin }, i) => expect(Math.abs(Math.log(kelvin / measured[i]))).toBeLessThan(Math.log(2)));
  });

  it('is colder than empty space at its last three plates and no others', () => {
    expect(PLATES.map((p) => p.kelvin < SPACE_KELVIN)).toEqual([false, false, true, true, true]);
  });

  it('gives temperatures in degrees Celsius too', () => {
    expect(PLATES.map((p) => cold(p.kelvin).celsius)).toEqual(['−223 °C', '−269 °C', '−272 °C', '−273.0 °C', '−273.14 °C']);
  });
});
