/**
 * Apportionment: dividing a whole number of seats among states in
 * proportion to population. A state's quota is its exact fair share,
 * seats × population / total; the methods differ in how they round.
 *
 * - Hamilton (largest remainder): everyone gets the whole part of their
 *   quota, and leftover seats go to the largest fractional parts.
 * - Divisor methods find a divisor d and round population / d: down
 *   (Jefferson, also D'Hondt), to the nearest whole number (Webster, also
 *   Sainte-Laguë), or at the geometric mean of neighbouring whole numbers
 *   (Huntington–Hill, used for the US House since 1941). They are computed
 *   here by the equivalent "highest averages" procedure, handing out seats
 *   one at a time to the state with the highest priority.
 */

export type ApportionmentMethod = 'hamilton' | 'jefferson' | 'webster' | 'huntington-hill';

export const METHOD_NAMES: Record<ApportionmentMethod, string> = {
  hamilton: 'Hamilton',
  jefferson: 'Jefferson',
  webster: 'Webster',
  'huntington-hill': 'Huntington–Hill',
};

export function quotas(populations: readonly number[], house: number): number[] {
  const total = populations.reduce((a, b) => a + b, 0);
  return populations.map((p) => (p * house) / total);
}

/**
 * Largest remainder. With `minimum` > 0 a state whose quota rounds down
 * below the minimum is lifted to it first, and the remaining seats are
 * divided among the others by remainder (how the Constitution's guarantee
 * of one seat per state combined with Hamilton's method in 1880).
 */
export function hamilton(populations: readonly number[], house: number, minimum = 0): number[] {
  const q = quotas(populations, house);
  const seats = q.map((x) => Math.max(minimum, Math.floor(x)));
  const lifted = q.map((x) => Math.floor(x) < minimum);
  let left = house - seats.reduce((a, b) => a + b, 0);
  const order = q
    .map((x, i) => i)
    .filter((i) => !lifted[i])
    .sort((a, b) => q[b] - Math.floor(q[b]) - (q[a] - Math.floor(q[a])) || a - b);
  for (let k = 0; left > 0 && k < order.length; k++, left--) seats[order[k]]++;
  return seats;
}

/** Priority of a state holding s seats for its next seat under a divisor method. */
function priority(method: Exclude<ApportionmentMethod, 'hamilton'>, population: number, s: number): number {
  switch (method) {
    case 'jefferson':
      return population / (s + 1);
    case 'webster':
      return population / (s + 0.5);
    case 'huntington-hill':
      return s === 0 ? Infinity : population / Math.sqrt(s * (s + 1));
  }
}

/** A divisor method by highest averages, starting every state at `minimum` seats. */
export function divisorMethod(method: Exclude<ApportionmentMethod, 'hamilton'>, populations: readonly number[], house: number, minimum = 0): number[] {
  const seats = populations.map(() => minimum);
  for (let given = minimum * populations.length; given < house; given++) {
    let best = 0;
    let bp = -1;
    populations.forEach((p, i) => {
      const pr = priority(method, p, seats[i]);
      if (pr > bp) {
        bp = pr;
        best = i;
      }
    });
    seats[best]++;
  }
  return seats;
}

export function apportion(method: ApportionmentMethod, populations: readonly number[], house: number, minimum = 0): number[] {
  return method === 'hamilton' ? hamilton(populations, house, minimum) : divisorMethod(method, populations, house, minimum);
}

/** States whose seats fall outside the floor and ceiling of their quota. */
export function quotaViolations(populations: readonly number[], house: number, seats: readonly number[]): number[] {
  const q = quotas(populations, house);
  return seats.map((s, i) => i).filter((i) => seats[i] < Math.floor(q[i] + 1e-9) || seats[i] > Math.ceil(q[i] - 1e-9));
}

export interface AlabamaEvent {
  /** the house size at which the state loses a seat (compared with one fewer) */
  house: number;
  state: number;
  from: number;
  to: number;
}

/** Every house size in (from, to] where some state loses a seat as the house grows by one. */
export function alabamaEvents(method: ApportionmentMethod, populations: readonly number[], from: number, to: number, minimum = 0): AlabamaEvent[] {
  const events: AlabamaEvent[] = [];
  let prev = apportion(method, populations, from, minimum);
  for (let h = from + 1; h <= to; h++) {
    const next = apportion(method, populations, h, minimum);
    next.forEach((s, i) => {
      if (s < prev[i]) events.push({ house: h, state: i, from: prev[i], to: s });
    });
    prev = next;
  }
  return events;
}

/**
 * Population paradox: between two censuses, a state that grew faster (in
 * percentage terms) loses a seat while one that grew slower gains one.
 * Returns the pairs [loser, gainer].
 */
export function populationParadoxes(method: ApportionmentMethod, before: readonly number[], after: readonly number[], house: number): [number, number][] {
  const s0 = apportion(method, before, house);
  const s1 = apportion(method, after, house);
  const growth = before.map((p, i) => after[i] / p);
  const out: [number, number][] = [];
  for (let i = 0; i < before.length; i++)
    for (let j = 0; j < before.length; j++)
      if (s1[i] < s0[i] && s1[j] > s0[j] && growth[i] > growth[j]) out.push([i, j]);
  return out;
}

/**
 * New states paradox: admit a state with population `newPopulation`, grow
 * the house by its fair share of seats (rounded quota at the old divisor),
 * and compare the old states' seats before and after.
 */
export function newStateTest(method: ApportionmentMethod, populations: readonly number[], house: number, newPopulation: number) {
  const total = populations.reduce((a, b) => a + b, 0);
  const added = Math.round((newPopulation * house) / total);
  const before = apportion(method, populations, house);
  const afterAll = apportion(method, [...populations, newPopulation], house + added);
  const after = afterAll.slice(0, populations.length);
  return { added, newStateSeats: afterAll[populations.length], before, after, changed: after.some((s, i) => s !== before[i]) };
}

/**
 * The 38 states' populations in the 1880 census. Under Hamilton's method,
 * with every state guaranteed a seat, Alabama has 8 seats in a House of
 * 299 but 7 in a House of 300: the original Alabama paradox, found by the
 * Census Office's chief clerk C. W. Seaton.
 */
export const CENSUS_1880: readonly { name: string; abbr: string; population: number }[] = [
  ['New York', 'NY', 5082871],
  ['Pennsylvania', 'PA', 4282891],
  ['Ohio', 'OH', 3198062],
  ['Illinois', 'IL', 3077871],
  ['Missouri', 'MO', 2168380],
  ['Indiana', 'IN', 1978301],
  ['Massachusetts', 'MA', 1783085],
  ['Kentucky', 'KY', 1648690],
  ['Michigan', 'MI', 1636937],
  ['Iowa', 'IA', 1624615],
  ['Texas', 'TX', 1591749],
  ['Tennessee', 'TN', 1542359],
  ['Georgia', 'GA', 1542180],
  ['Virginia', 'VA', 1512565],
  ['North Carolina', 'NC', 1399750],
  ['Wisconsin', 'WI', 1315497],
  ['Alabama', 'AL', 1262505],
  ['Mississippi', 'MS', 1131597],
  ['New Jersey', 'NJ', 1131116],
  ['Kansas', 'KS', 996096],
  ['South Carolina', 'SC', 995577],
  ['Louisiana', 'LA', 939946],
  ['Maryland', 'MD', 934943],
  ['California', 'CA', 864694],
  ['Arkansas', 'AR', 802525],
  ['Minnesota', 'MN', 780773],
  ['Maine', 'ME', 648936],
  ['Connecticut', 'CT', 622700],
  ['West Virginia', 'WV', 618457],
  ['Nebraska', 'NE', 452402],
  ['New Hampshire', 'NH', 346991],
  ['Vermont', 'VT', 332286],
  ['Rhode Island', 'RI', 276531],
  ['Florida', 'FL', 269493],
  ['Colorado', 'CO', 194327],
  ['Oregon', 'OR', 174768],
  ['Delaware', 'DE', 146608],
  ['Nevada', 'NV', 62266],
].map(([name, abbr, population]) => ({ name: name as string, abbr: abbr as string, population: population as number }));

/**
 * A population paradox under Hamilton's method in a 10-seat legislature:
 * all three states grow, Birchland faster than Cedaria, yet Birchland
 * loses a seat and Cedaria gains one.
 */
export const POPULATION_PARADOX = {
  names: ['Ashford', 'Birchland', 'Cedaria'],
  before: [794000, 597000, 261000],
  after: [897000, 610000, 263000],
  house: 10,
};

/**
 * A new states paradox under Hamilton's method: admitting Dunmore with
 * exactly its fair share of two new seats moves a seat from Cedaria to
 * Birchland, though neither state's population changed.
 */
export const NEW_STATE_PARADOX = {
  names: ['Ashford', 'Birchland', 'Cedaria'],
  newName: 'Dunmore',
  populations: [425000, 228000, 610000],
  newPopulation: 143000,
  house: 20,
};
