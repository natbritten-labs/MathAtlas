import { describe, expect, it } from 'vitest';
import {
  CENSUS_1880,
  NEW_STATE_PARADOX,
  POPULATION_PARADOX,
  alabamaEvents,
  apportion,
  divisorMethod,
  hamilton,
  newStateTest,
  populationParadoxes,
  quotaViolations,
  quotas,
} from '@/lib/economics/social-choice/apportionment';

describe('apportionment methods', () => {
  // Quotas at 10 seats: 4.286, 4.286, 1.429 (the Wikipedia example)
  const P = [6, 6, 2];

  it('gives the textbook Alabama paradox under Hamilton', () => {
    expect(hamilton(P, 10)).toEqual([4, 4, 2]);
    expect(hamilton(P, 11)).toEqual([5, 5, 1]);
    expect(alabamaEvents('hamilton', P, 10, 11)).toEqual([{ house: 11, state: 2, from: 2, to: 1 }]);
  });

  it('computes divisor methods by highest averages', () => {
    // quotas 5.3, 2.8, 1.9 with 10 seats; Jefferson's divisor 900 gives 5.9, 3.1, 2.1 → 5, 3, 2
    const pops = [5300, 2800, 1900];
    expect(quotas(pops, 10)).toEqual([5.3, 2.8, 1.9]);
    expect(divisorMethod('jefferson', pops, 10)).toEqual([5, 3, 2]);
    // with 9 seats Jefferson's divisor 1000 floors 5.3, 2.8, 1.9 to 5, 2, 1 = 8; at 950, 5.6, 2.9, 2.0 → 5, 2, 2
    expect(divisorMethod('jefferson', pops, 9)).toEqual([5, 2, 2]);
    expect(divisorMethod('webster', pops, 10)).toEqual([5, 3, 2]);
    expect(divisorMethod('huntington-hill', pops, 10)).toEqual([5, 3, 2]);
    expect(hamilton(pops, 10)).toEqual([5, 3, 2]);
  });

  it('flags Jefferson’s method giving a large state more than its upper quota', () => {
    const pops = [7270, 1230, 1100, 400];
    const seats = apportion('jefferson', pops, 20);
    expect(seats[0]).toBeGreaterThan(Math.ceil(quotas(pops, 20)[0]));
    expect(quotaViolations(pops, 20, seats)).toContain(0);
    expect(quotaViolations(pops, 20, hamilton(pops, 20))).toEqual([]);
  });

  it('gives Huntington–Hill everyone a first seat', () => {
    expect(divisorMethod('huntington-hill', [1000, 10], 3)).toEqual([2, 1]);
  });

  it('reproduces Alabama’s lost seat in the 1880 census', () => {
    const pops = CENSUS_1880.map((s) => s.population);
    const al = CENSUS_1880.findIndex((s) => s.abbr === 'AL');
    const tx = CENSUS_1880.findIndex((s) => s.abbr === 'TX');
    const il = CENSUS_1880.findIndex((s) => s.abbr === 'IL');
    const s299 = hamilton(pops, 299, 1);
    const s300 = hamilton(pops, 300, 1);
    expect([s299[al], s300[al]]).toEqual([8, 7]);
    expect([s300[tx] - s299[tx], s300[il] - s299[il]]).toEqual([1, 1]);
    expect(alabamaEvents('hamilton', pops, 298, 300, 1)).toEqual([{ house: 300, state: al, from: 8, to: 7 }]);
    // divisor methods never shrink a state as the house grows
    expect(alabamaEvents('webster', pops, 275, 350, 1)).toEqual([]);
    // Congress chose 325 seats, where Hamilton and Webster agree
    expect(hamilton(pops, 325, 1)).toEqual(apportion('webster', pops, 325, 1));
  });

  it('has a population paradox under Hamilton but not Webster', () => {
    const { before, after, house } = POPULATION_PARADOX;
    expect(hamilton(before, house)).toEqual([5, 4, 1]);
    expect(hamilton(after, house)).toEqual([5, 3, 2]);
    expect(populationParadoxes('hamilton', before, after, house)).toEqual([[1, 2]]);
    expect(populationParadoxes('webster', before, after, house)).toEqual([]);
    expect(populationParadoxes('huntington-hill', before, after, house)).toEqual([]);
  });

  it('has a new states paradox under Hamilton but not divisor methods', () => {
    const { populations, newPopulation, house } = NEW_STATE_PARADOX;
    const r = newStateTest('hamilton', populations, house, newPopulation);
    expect(r).toMatchObject({ added: 2, newStateSeats: 2, before: [7, 3, 10], after: [7, 4, 9], changed: true });
    expect(newStateTest('webster', populations, house, newPopulation).changed).toBe(false);
  });
});
