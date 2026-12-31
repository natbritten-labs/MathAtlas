/**
 * The labour market as fish in three ponds. A fish stands for 250,000 people
 * of the civilian population aged 16 and over. Every month the ponds hold the
 * published numbers of people, and the fish cross at the published flows.
 *
 * The published flows do not add up exactly to the changes in the stocks:
 * people turn 16, move to the country or die, the population estimates are
 * revised every January, and it is a survey. Here the stocks win. The change
 * in the total takes place in the third pond (neither in work nor looking),
 * and what is left over is shared equally between the two directions of the
 * crossings between that pond and each of the other two.
 */

import { EMPLOYED_M, FLOW_EN, FLOW_EU, FLOW_NE, FLOW_NU, FLOW_UE, FLOW_UN, UNEMPLOYMENT_M } from './data/labour';
import { averageTransitions, steadyState, stepFlows, stocksAt, unemploymentRate, type Stocks, type Transitions } from './labour';
import { timeAt, valueAt } from './series';

/** Thousands of people that one fish stands for */
export const PER_FISH = 250;

/** The ponds: 0 in work, 1 looking for work, 2 neither */
export type Pond = 0 | 1 | 2;
export type Counts = [number, number, number];

/** The six crossings, in the order used by every list of flows here */
export const CROSSINGS: readonly [Pond, Pond][] = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]];
const SERIES = [FLOW_EU, FLOW_EN, FLOW_UE, FLOW_UN, FLOW_NE, FLOW_NU];
const RATES = ['EU', 'EN', 'UE', 'UN', 'NE', 'NU'] as const;
const way = (from: number, to: number) => CROSSINGS.findIndex(([a, b]) => a === from && b === to);

/** Months of data, from January 1990 */
export const MONTHS = EMPLOYED_M.values.length;
export const timeOf = (month: number) => timeAt(EMPLOYED_M, month);
export const monthOf = (year: number, month: number) => (year - 1990) * 12 + month - 1;
/** The published unemployment rate, or null for the month that was not collected */
export const publishedRate = (month: number) => valueAt(UNEMPLOYMENT_M, timeOf(month));

export interface Month {
  /** Thousands of people in each pond. For a month that was not collected, halfway between its neighbours. */
  people: Counts;
  collected: boolean;
  fish: Counts;
  /** Thousands who crossed since the month before, made to agree with the stocks */
  flows: number[];
  /** The same in whole fish */
  crossings: number[];
  /** Fish that joined the third pond (or left it, if negative) because the population changed */
  joined: number;
}

const list = (s: Stocks): Counts => [s.E, s.U, s.N];
const whole = (people: readonly number[]) => people.map((x) => Math.round(x / PER_FISH)) as Counts;
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** Change flows (in thousands) as little as needed for them to lead from one month's stocks to the next's */
function balance(flows: number[], from: Counts, to: Counts): number[] {
  const f = [...flows];
  for (const pond of [0, 1] as const) {
    const inward = way(2, pond);
    const outward = way(pond, 2);
    const net = CROSSINGS.reduce((t, [a, b], k) => t + (b === pond ? f[k] : 0) - (a === pond ? f[k] : 0), 0);
    const gap = to[pond] - from[pond] - net;
    f[inward] += gap / 2;
    f[outward] -= gap / 2;
    // A flow cannot be negative, so what one direction cannot give the other one takes
    for (const [a, b] of [[inward, outward], [outward, inward]]) if (f[a] < 0) { f[b] -= f[a]; f[a] = 0; }
  }
  return f;
}

/** Whole fish for flows in thousands. What is rounded away is carried to the next month, and the counts come out exactly. */
function inFish(flows: number[], carry: number[], from: Counts, to: Counts, joined: number): number[] {
  const want = flows.map((f, k) => f / PER_FISH + carry[k]);
  const n = want.map((w) => Math.max(0, Math.round(w)));
  const after = [...from];
  after[2] += joined;
  n.forEach((x, k) => { after[CROSSINGS[k][0]] -= x; after[CROSSINGS[k][1]] += x; });
  for (;;) {
    const rich = after.findIndex((x, i) => x > to[i]);
    const poor = after.findIndex((x, i) => x < to[i]);
    if (rich < 0 || poor < 0) break;
    const more = way(rich, poor);
    const less = way(poor, rich);
    // One more fish this way, or one fewer that way: whichever is nearer to the flows
    if (n[less] > 0 && n[less] - want[less] > want[more] - n[more]) n[less]--;
    else if (want[more] - n[more] > -1 || n[less] === 0) n[more]++;
    else n[less]--;
    after[rich]--;
    after[poor]++;
  }
  want.forEach((w, k) => { carry[k] = w - n[k]; });
  return n;
}

let kept: Month[] | null = null;
/** Every month since January 1990. The first has no crossings. */
export function record(): Month[] {
  if (kept) return kept;
  const months: Month[] = [];
  const carry = [0, 0, 0, 0, 0, 0];
  for (let m = 0; m < MONTHS; m++) {
    const found = stocksAt(timeOf(m));
    const people = found ? list(found)
      : list(stocksAt(timeOf(m - 1))!).map((x, i) => (x + list(stocksAt(timeOf(m + 1))!)[i]) / 2) as Counts;
    const fish = whole(people);
    const before = months[m - 1];
    if (!before) {
      months.push({ people, collected: true, fish, flows: [0, 0, 0, 0, 0, 0], crossings: [0, 0, 0, 0, 0, 0], joined: 0 });
      continue;
    }
    const published = SERIES.map((s) => valueAt(s, timeOf(m)));
    // Two months in 2025 have no flows. They get the average rates of the year before.
    const flows = published.every((x) => x !== null) ? published as number[]
      : flowsOf(before.people, averageTransitions(timeOf(m - 12))!);
    const flowing = balance(flows, before.people, people);
    const joined = sum(fish) - sum(before.fish);
    months.push({ people, collected: !!found, fish, flows: flowing, crossings: inFish(flowing, carry, before.fish, fish, joined), joined });
  }
  return (kept = months);
}

const flowsOf = (people: Counts, p: Transitions) => RATES.map((key, k) => people[CROSSINGS[k][0]] * p[key]);

/** The monthly chances of crossing around a date: the average of the 12 months up to it */
export function ratesAt(month: number): Transitions {
  return averageTransitions(timeOf(Math.max(1, month - 11)))!;
}
/** The same, with another chance of finding a job within the month */
export const gated = (p: Transitions, chance: number): Transitions => ({ ...p, UE: Math.min(chance, 1 - p.UN) });
/** The unemployment rate at which the ponds would settle if these chances lasted */
export const settledRate = (p: Transitions) => unemploymentRate(steadyState(p));

export interface Swim {
  fish: number;
  /** −1 for a fish that was not there before */
  from: Pond | -1;
  /** −1 for a fish that leaves */
  to: Pond | -1;
  /** When in the month it crosses, from 0 to 1 */
  when: number;
}

/** A small seeded random number generator (mulberry32) */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A wish for one fish: to cross to this pond, or to stay (null). Which fish cross is free, how many is not. */
export interface Wish { fish: number; to: Pond | null }

/** Who is in which pond. The months say how many fish cross, and chance says which. */
export class Shoal {
  /** The pond of every fish, −1 while it is not in the picture */
  readonly home: Int8Array;
  private random: () => number;
  /** The gate's own count in thousands of people, and its rounding */
  private free: { people: Stocks; carry: number[] } | null = null;

  constructor(start: Counts, readonly room: number, seed = 1) {
    this.random = seeded(seed);
    this.home = new Int8Array(room).fill(-1);
    let i = 0;
    start.forEach((n, pond) => { for (let k = 0; k < n; k++) this.home[i++] = pond; });
  }

  counts(): Counts {
    const n: Counts = [0, 0, 0];
    for (const h of this.home) if (h >= 0) n[h]++;
    return n;
  }

  /**
   * One month of the record. With `share` below 1 only that share of the fish
   * that swap places is drawn, for months that go by quickly: the counts are the same.
   */
  month(m: number, share = 1, wish?: Wish): Swim[] {
    this.free = null;
    const { crossings, joined, fish } = record()[m];
    const now = this.counts();
    const before = record()[m - 1]?.fish;
    if (!before || before.some((n, i) => n !== now[i])) return this.towards(fish);
    return this.cross(this.thin(crossings, share), joined, wish);
  }

  /** The fewest crossings that lead to these counts */
  towards(goal: Counts): Swim[] {
    this.free = null;
    const now = this.counts();
    const joined = sum(goal) - sum(now);
    now[2] += joined;
    const n = [0, 0, 0, 0, 0, 0];
    for (const [k, [a, b]] of CROSSINGS.entries()) {
      const go = Math.max(0, Math.min(now[a] - goal[a], goal[b] - now[b]));
      n[k] = go;
      now[a] -= go;
      now[b] += go;
    }
    return this.cross(n, joined);
  }

  /** One month of the chain with these chances, from wherever the ponds stand now */
  chain(p: Transitions, share = 1): Swim[] {
    const now = this.counts();
    this.free ??= { people: { E: now[0] * PER_FISH, U: now[1] * PER_FISH, N: now[2] * PER_FISH }, carry: [0, 0, 0, 0, 0, 0] };
    const { people, carry } = this.free;
    const next = stepFlows(people, p);
    const goal = whole(list(next));
    goal[2] = sum(now) - goal[0] - goal[1];
    const n = inFish(flowsOf(list(people), p), carry, now, goal, 0);
    this.free.people = next;
    return this.cross(this.thin(n, share), 0);
  }

  private thin(n: number[], share: number): number[] {
    if (share >= 1) return n;
    const out = [...n];
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      const [to, back] = [way(a, b), way(b, a)];
      const swaps = Math.min(n[to], n[back]);
      const drop = swaps - Math.floor(swaps * share + this.random());
      out[to] -= Math.max(0, drop);
      out[back] -= Math.max(0, drop);
    }
    return out;
  }

  private cross(n: number[], joined: number, wish?: Wish): Swim[] {
    const swims: Swim[] = [];
    const inside: number[][] = [[], [], []];
    const absent: number[] = [];
    this.home.forEach((h, i) => (h >= 0 ? inside[h] : absent).push(i));
    inside.forEach((ids) => this.shuffle(ids));
    const wished = wish && this.home[wish.fish] >= 0 ? wish : undefined;
    if (wished) {
      // Last out if it is to stay. If it is to cross, it is dealt to that crossing first.
      const ids = inside[this.home[wished.fish]];
      ids.splice(ids.indexOf(wished.fish), 1);
      const k = wished.to === null ? -1 : way(this.home[wished.fish], wished.to);
      if (k >= 0 && n[k] > 0) { n = [...n]; n[k]--; swims.push({ fish: wished.fish, from: CROSSINGS[k][0], to: CROSSINGS[k][1], when: 0.5 }); } else ids.unshift(wished.fish);
    }
    n.forEach((count, k) => {
      const [from, to] = CROSSINGS[k];
      for (let i = 0; i < count; i++) {
        const fish = inside[from].pop();
        if (fish === undefined) break;
        swims.push({ fish, from, to, when: (i + this.random()) / count });
      }
    });
    for (let i = 0; i < joined; i++) {
      const fish = absent.shift();
      if (fish !== undefined) swims.push({ fish, from: -1, to: 2, when: (i + this.random()) / joined });
    }
    // If many leave the picture at once, the third pond may be too small for all of them
    for (let i = 0; i < -joined; i++) {
      const pond = ([2, 0, 1] as const).find((k) => inside[k].length > 0);
      if (pond !== undefined) swims.push({ fish: inside[pond].pop()!, from: pond, to: -1, when: (i + this.random()) / -joined });
    }
    for (const s of swims) this.home[s.fish] = s.to;
    return swims;
  }

  private shuffle(ids: number[]) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }
}
