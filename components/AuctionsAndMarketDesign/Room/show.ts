import { drawLots, judge, LOTS, openingLot, planOf, sell, sellBed, type Clock, type Verdict } from '@/lib/auctions-and-market-design/flower-hall';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { CUE } from './words';

export const CLOCKS: readonly Clock[] = ['falling', 'rising'];
/** How far the price moves in a second */
const SPEED = 0.075;
/** Seconds for a lot to roll in, and for a sold one to be looked at */
const ROLL = 2.8;
const LOOK = 6.5;
const READ = 11;
/** After this many flowers in a row without a press, the visitor is taken to have stopped bidding */
const PATIENCE = 2;
/** The visitor is only offered flowers worth at least this much to them. What the others think is drawn as ever, so the best place to stop is the same. */
const WORTHWHILE = 0.35;

export interface Lot {
  clock: Clock;
  /** What it is worth to each bidder. When the visitor bids, theirs comes first. */
  values: number[];
  yours: boolean;
  /** The price at which the visitor pressed */
  press: number | null;
  price: number;
  winner: number;
}

/** One flower of a bed */
interface Sale { values: number[]; price: number }

export function createShow(calm: boolean) {
  const rand = mulberry32(calm ? 11 : (Date.now() & 0xffffff) + 1);
  // The opening always sells the same flowers, so that its words are true. After it, everything is drawn anew.
  const first = mulberry32(2026);
  let lots = CLOCKS.map(() => drawLots(first));
  const opening = openingLot();
  let n = opening.length;
  let sales: Sale[][] = [];
  const reckon = () => {
    sales = CLOCKS.map((clock, b) => {
      const prices = sellBed(clock, lots[b], n);
      return lots[b].map((values, i) => ({ values: values.slice(0, n), price: prices[i] }));
    });
  };
  reckon();
  const sums = [0, 0];
  const counts = [0, 0];
  // Single sales made since the great one, which count towards the averages too
  const later = [{ sum: 0, count: 0 }, { sum: 0, count: 0 }];
  const restart = () => {
    counts[0] = counts[1] = sums[0] = sums[1] = 0;
    for (const l of later) l.sum = l.count = 0;
  };
  const count = (to: number) => {
    for (const b of [0, 1]) {
      while (counts[b] < Math.min(to, LOTS)) sums[b] += sales[b][counts[b]++].price;
    }
  };

  let story = !calm;
  let clock = 0;
  let selling = calm ? 1e3 : -1;   // s since the great sale began
  let kind: Clock = 'falling';
  let bidding = false;
  let idle = 0;
  let phase: 'roll' | 'run' | 'sold' = 'roll';
  let since = 0;
  let price = 1;
  let turnTo = 1;   // where the hand goes between sales
  let verdict: Verdict | null = null;
  const spots = [0, 0];
  let onSold = (_lot: Lot, _verdict: Verdict | null) => {};
  let onLot = (_lot: Lot) => {};

  const settle = (yours: boolean, values: number[]): Lot => {
    const { price: p, winner } = sell(kind, values);
    return { clock: kind, values, yours, press: null, price: p, winner };
  };
  let lot: Lot = { ...settle(false, opening) };

  const draw = () => {
    if (bidding && ++idle > PATIENCE) bidding = false;
    const values = Array.from({ length: n }, rand);
    if (bidding) values[0] = WORTHWHILE + (1 - WORTHWHILE) * values[0];
    lot = settle(bidding, values);
    phase = 'roll';
    since = 0;
    verdict = null;
    turnTo = kind === 'falling' ? 1 : 0;
    onLot(lot);
  };
  const close = () => {
    phase = 'sold';
    since = 0;
    if (lot.yours) {
      const [mine, ...others] = lot.values;
      verdict = judge(lot.clock, mine, lot.press, others);
      lot.price = verdict.price;
      lot.winner = verdict.won ? 0 : 1 + others.indexOf(verdict.rival);
    }
    price = lot.price;
    onSold(lot, verdict);
  };
  /** The sold flower takes the place of an older one near the front of its bed */
  const plant = (near: number[][]) => {
    const bed = CLOCKS.indexOf(lot.clock);
    const slot = near[bed][spots[bed]++ % near[bed].length];
    sales[bed][slot] = { values: [...lot.values], price: lot.price };
    // The visitor may bid as they like, so their sales are left out of the averages
    if (!lot.yours) {
      later[bed].sum += lot.price;
      later[bed].count++;
    }
    return { bed, slot };
  };

  /** How many flowers have been sold by now in the great sale */
  const pace = () => {
    const t = selling;
    if (t < 0) return 0;
    // One at a time at first, then faster than can be counted, and slower again at the end
    const u = Math.min(1, t / 7.5);
    return Math.round(LOTS * Math.min(1, 0.004 * t + (u * u * (3 - 2 * u)) ** 1.6));
  };

  if (calm) {
    count(LOTS);
    phase = 'sold';
    price = lot.price;
  }

  return {
    get lot() { return lot; },
    get price() { return price; },
    get phase() { return phase; },
    get since() { return since; },
    get story() { return story; },
    get bidders() { return n; },
    get kind() { return kind; },
    get bidding() { return bidding; },
    get sales() { return sales; },
    get verdict() { return verdict; },
    get selling() { return selling; },
    set onSold(tell: typeof onSold) { onSold = tell; },
    set onLot(tell: typeof onLot) { onLot = tell; },
    plant,
    averages: () => sums.map((s, b) => (s + later[b].sum) / Math.max(1, counts[b] + later[b].count)),
    sold: (bed: number) => counts[bed],
    /** Out of the opening, with every flower sold */
    skip() {
      if (!story) return;
      story = false;
      if (selling < 7.5) selling = Math.max(selling, 4);
    },
    begin() {
      idle = 0;
      bidding = true;
      draw();
    },
    /** What the visitor does when they press. Returns false when there is nothing to stop. */
    press(): boolean {
      if (phase !== 'run' || !lot.yours || lot.press !== null) return false;
      idle = 0;
      lot.press = price;
      const [mine, ...others] = lot.values;
      if (lot.clock === 'falling') close();
      // The others go on without the visitor
      else lot.price = judge('rising', mine, price, others).price;
      return true;
    },
    /** In the still picture a sale happens at once, with the visitor pressing at the sensible place */
    instant() {
      idle = 0;
      bidding = true;
      draw();
      lot.press = planOf(kind, lot.values[0], n);
      close();
    },
    choose(to: Clock) {
      kind = to;
      idle = 0;
      if (!calm) draw();
    },
    invite(to: number) {
      if (to === n) return;
      n = to;
      reckon();
      const had = Math.max(...counts);
      restart();
      count(had);
      // The visitor watches the beds change, and bids again when they next tap
      bidding = false;
      if (!calm) draw();
    },
    again() {
      lots = CLOCKS.map(() => drawLots(rand));
      reckon();
      restart();
      if (calm) count(LOTS); else selling = 0;
    },
    step(dt: number) {
      if (calm) return;
      clock += dt;
      since += dt;
      if (story) {
        if (clock > CUE.beds && selling < 0) selling = 0;
        if (clock < CUE.start) price = 1;
        else if (phase !== 'sold') {
          phase = 'run';
          price -= dt * SPEED;
          if (price <= lot.price) close();
        }
        if (clock > CUE.over) { story = false; draw(); }
      } else {
        if (phase === 'roll') {
          price += (turnTo - price) * (1 - Math.exp(-dt * 5));
          if (since > ROLL) { phase = 'run'; price = turnTo; since = 0; }
        } else if (phase === 'run') {
          const down = lot.clock === 'falling';
          price += (down ? -1 : 1) * dt * SPEED;
          const others = lot.yours ? lot.values.slice(1) : lot.values;
          // While the visitor is still in, only the others can end it
          const end = !lot.yours || lot.press !== null ? lot.price : planOf(lot.clock, Math.max(...others), lot.values.length);
          if (down ? price <= end : price >= end) close();
        } else if (since > (lot.yours ? READ : LOOK)) draw();
      }
      if (selling >= 0) {
        const before = selling;
        selling += dt;
        if (before < 10) count(pace());
      }
    },
  };
}
