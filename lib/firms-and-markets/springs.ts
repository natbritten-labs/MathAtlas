import { cournotBestResponse, cournotEquilibrium, firmProfit, marketPrice, monopolyQuantity, OLIGOPOLY_EXAMPLE, type OligopolyMarket } from './oligopoly';

/**
 * Cournot's mineral springs: owners who sell the same water, each choosing
 * how many barrels a day to pump.
 *
 * Everybody here answers in turn: one owner at a time moves to the best
 * amount against what the others pump at that moment. That always settles,
 * however many owners there are, because each answer climbs the same hill
 * (see `commonHill`). If all of them answered at once it would not: with
 * three owners the amounts swing for ever, and with four or more the swings grow.
 */
export const MOST_SPRINGS = 24;
export const SPRING_MARKET: OligopolyMarket = OLIGOPOLY_EXAMPLE;

export const sum = (amounts: readonly number[]) => amounts.reduce((a, b) => a + b, 0);

/** The best amount for owner i, given what the others pump */
export function bestAnswer(m: OligopolyMarket, amounts: readonly number[], i: number): number {
  return cournotBestResponse(m, sum(amounts) - amounts[i]);
}

export function profitOf(m: OligopolyMarket, amounts: readonly number[], i: number): number {
  return firmProfit(m, amounts[i], sum(amounts) - amounts[i]);
}

/**
 * Everyone's gain and loss in one number: when an owner changes the amount, this changes by exactly as much
 * as that owner's profit (while the price is above zero). It has a single top, so answering in turn climbs to it.
 */
export function commonHill(m: OligopolyMarket, amounts: readonly number[]): number {
  const total = sum(amounts);
  const squares = sum(amounts.map((q) => q * q));
  return (m.a - m.c) * total - (m.b / 2) * (total * total + squares);
}

/** Whose turn it is next, and what that owner answers. `held` is an owner who keeps to one amount, if anybody does. */
export function nextAnswer(m: OligopolyMarket, amounts: readonly number[], after: number, held = -1, near = 0.004): { owner: number; amount: number } | null {
  for (let step = 1; step <= amounts.length; step++) {
    const owner = (after + step) % amounts.length;
    if (owner === held) continue;
    const amount = bestAnswer(m, amounts, owner);
    if (Math.abs(amount - amounts[owner]) > near) return { owner, amount };
  }
  return null;
}

/** What the picture of the opening shows at each moment: an owner, and the amount that owner changes to */
export interface Turn { at: number; owner: number; amount: number }

/** Two owners: the second opens at `from` with the best answer to the first, and they take turns, `gap` seconds apart */
export function duel(m: OligopolyMarket, from: number, gap: number, turns: number): Turn[] {
  const amounts = [monopolyQuantity(m), 0];
  return Array.from({ length: turns }, (_, k) => {
    const owner = (k + 1) % 2;
    amounts[owner] = bestAnswer(m, amounts, owner);
    return { at: from + k * gap, owner, amount: amounts[owner] };
  });
}

/**
 * Springs open one after another until there are `many`. Each newcomer starts with the best answer to those already
 * there, and then everybody answers once, in turn, before the next one opens. At the end they go on until they have settled.
 */
export function crowd(m: OligopolyMarket, already: readonly number[], many: number, from: number, until: number): Turn[] {
  const amounts = [...already];
  const turns: Turn[] = [];
  const each = (until - from) / (many - already.length);
  for (let n = already.length; n < many; n++) {
    const at = from + (n - already.length) * each;
    amounts.push(0);
    amounts[n] = bestAnswer(m, amounts, n);
    turns.push({ at, owner: n, amount: amounts[n] });
    for (let i = 0; i < n; i++) {
      amounts[i] = bestAnswer(m, amounts, i);
      turns.push({ at: at + (each * (i + 1)) / (n + 1), owner: i, amount: amounts[i] });
    }
  }
  let last = many - 1;
  for (let k = 0; ; k++) {
    const next = nextAnswer(m, amounts, last);
    if (!next) return turns;
    last = next.owner;
    amounts[last] = next.amount;
    turns.push({ at: until + k * 0.015, ...next });
  }
}

/** The share of the competitive amount that n equal owners sell between them, n/(n + 1) */
export function shareOfCompetition(m: OligopolyMarket, n: number): number {
  const competitive = (m.a - m.c) / m.b;
  return cournotEquilibrium(m, n).total / competitive;
}

/**
 * How the amounts are drawn. All of these are exact, and straight lines.
 *
 * An amount is a rate, so many barrels a day, and so is the height of its jet. The basin holds a volume, but it drains as
 * it fills, so its steady level also stands for a rate: everything that is pumped in a day. Water runs over the brim once the
 * total passes `BRIM`. The price hangs on the level as a pointer hangs on a float: one sinks as the other rises.
 */
const JET = 0.24; // metres of jet to a barrel a day
const LEVEL = 0.02; // metres of water to a barrel a day
export const BRIM = 70; // barrels a day
const BALL = 10; // dollars of profit a day to a golden ball

export const jetHeight = (amount: number) => JET * amount;
/** How high the water stands over the floor of the basin */
export const basinLevel = (total: number) => LEVEL * total;
export const totalAtLevel = (level: number) => level / LEVEL;
/** How much runs over the brim, in barrels a day */
export const overflow = (total: number) => Math.max(0, total - BRIM);
/** The price that the gauge shows when the water stands at this level */
export const priceAtLevel = (m: OligopolyMarket, level: number) => marketPrice(m, totalAtLevel(level));
/** How many golden balls float round a spring. The last one may be a part of a ball, and is drawn smaller. */
export const goldenBalls = (profit: number) => Math.max(0, profit) / BALL;
