import { gini } from './stats';
import { createEconomy, FAIR_YARD_SALE, trade, type Economy, type Trade } from './yard-sale';

/**
 * The yard-sale economy laid out as coins on a table. The trading is the
 * module's own model. What is added here is a ledger for the picture: coins
 * that change hands spend a moment in the air, and piles follow the model with
 * a short lag, but the coins on the table and in the air always add up to the
 * same total.
 */

export const PEOPLE = 300;
/** Coins each person starts with */
export const START = 10;
export const COINS = PEOPLE * START;
/** The opening follows one economy, picked because a single fortune forms in it within two million trades */
const SEED = 1077;
export const OPENING_TRADES = 2_000_000;
/** The share given back in each round after that */
export const OPENING_SHARE = 0.02;

/**
 * How much of everybody's wealth goes back in each round of 300 trades, and what that
 * leads to in the long run: the coins of the richest person and of the poorer half together
 */
export const SHARES = [
  { share: 0, richest: COINS, half: 0 },
  { share: 0.01, richest: 80, half: 360 },
  { share: 0.02, richest: 60, half: 530 },
  { share: 0.05, richest: 40, half: 780 },
  { share: 0.1, richest: 30, half: 960 },
] as const;

/** A coin, or a part of one, on its way from one pile to another */
interface Piece {
  from: number;
  to: number;
  /** In coins, at most 1 */
  amount: number;
  /** Seconds until it leaves, and once it has left, seconds since then */
  wait: number;
  age: number;
  /** How long the flight takes, s */
  span: number;
}

export interface CoinTable {
  economy: Economy;
  share: number;
  won: Uint32Array;
  lost: Uint32Array;
  /** The piles as they stand on the table */
  piles: Float64Array;
  pieces: Piece[];
  /** Coins promised to each person that have not landed yet */
  due: Float64Array;
  /** Coins each person has given away that have not left yet */
  owed: Float64Array;
}

export function createTable(seed = SEED): CoinTable {
  const economy = createEconomy(PEOPLE, seed, START);
  const column = () => new Float64Array(PEOPLE);
  return { economy, share: 0, won: new Uint32Array(PEOPLE), lost: new Uint32Array(PEOPLE), piles: economy.wealth.slice(), pieces: [], due: column(), owed: column() };
}

/** The next trade, between two people at random unless they are given */
export function nextTrade(t: CoinTable, i = -1, j = -1): Trade {
  const done = trade(t.economy, t.share ? { ...FAIR_YARD_SALE, tax: t.share } : FAIR_YARD_SALE, i, j);
  t.won[done.to]++;
  t.lost[done.from]++;
  return done;
}

/** In the opening, two people trade three times before the other 298 join in */
export function openingTrade(t: CoinTable): Trade {
  return t.economy.trades < 3 ? nextTrade(t, 0, 1) : nextTrade(t);
}

/** Everybody gets the same again */
export function dealAgain(t: CoinTable) {
  t.economy.wealth.fill(START);
  t.economy.sinceTax = 0;
  t.won.fill(0);
  t.lost.fill(0);
}

/** Send coins through the air for something that has already happened in the model */
export function send(t: CoinTable, from: number, to: number, amount: number, wait: number, span: number, apart: number, most = Infinity) {
  for (let left = amount, k = 0; left > 1e-9 && k < most; k++) {
    // Whole coins go first, then the part of one
    const a = left > 1 + 1e-9 ? 1 : left;
    t.pieces.push({ from, to, amount: a, wait: Math.max(1e-6, wait + k * apart), age: 0, span });
    t.due[to] += a;
    t.owed[from] += a;
    left -= a;
  }
}

/**
 * Send coins from everybody who has just lost wealth to everybody who has gained it.
 * `before` is the wealth before the sharing, and `shown` picks those whose coins are seen to fly. Returns how many pieces were sent.
 */
export function sendShares(t: CoinTable, before: Float64Array, wait: (to: number) => number, span: (from: number, to: number) => number, shown: (to: number) => boolean = () => true): number {
  const { wealth } = t.economy;
  const start = t.pieces.length;
  let payer = 0;
  let has = 0;
  for (let to = 0; to < PEOPLE; to++) {
    let needs = wealth[to] - before[to];
    while (needs > 1e-6) {
      while (has < 1e-9 && payer < PEOPLE) has = Math.max(0, before[payer] - wealth[payer++]);
      if (has < 1e-9) break;
      const a = Math.min(needs, has, 1);
      if (shown(to)) send(t, payer - 1, to, a, wait(to), span(payer - 1, to), 0);
      needs -= a;
      has -= a;
    }
  }
  return t.pieces.length - start;
}

/** Let the pieces fly for dt seconds and the piles follow the model, `follow` of the way (0 to 1) */
export function settle(t: CoinTable, dt: number, follow: number) {
  const { piles, due, owed, pieces } = t;
  const { wealth } = t.economy;
  let kept = 0;
  for (const p of pieces) {
    if (p.wait > 0) {
      p.wait -= dt;
      if (p.wait <= 0) {
        // It leaves now. A pile that has shrunk meanwhile can only give what is there.
        const a = Math.min(p.amount, piles[p.from]);
        owed[p.from] -= p.amount;
        due[p.to] -= p.amount - a;
        p.amount = a;
        piles[p.from] -= a;
      }
    } else p.age += dt;
    if (p.wait <= 0 && p.age >= p.span) {
      piles[p.to] += p.amount;
      due[p.to] -= p.amount;
    } else if (p.wait > 0 || p.amount > 0) pieces[kept++] = p;
  }
  pieces.length = kept;

  const aim = (i: number) => wealth[i] - due[i] + owed[i];
  // Whoever has already lost what is still in the air to them gets no more than they have left
  for (const p of pieces) {
    const over = -aim(p.to);
    if (over <= 0) continue;
    const a = Math.min(over, p.amount);
    p.amount -= a;
    due[p.to] -= a;
    if (p.wait > 0) owed[p.from] -= a;
    else piles[p.to] += a;
  }
  for (let i = 0; i < PEOPLE; i++) piles[i] += (aim(i) - piles[i]) * follow;
}

/** Coins on the table and in the air */
export function coinsInSight(t: CoinTable): number {
  let sum = 0;
  for (const c of t.piles) sum += c;
  for (const p of t.pieces) if (p.wait <= 0) sum += p.amount;
  return sum;
}

/** The richest person, and what the poorer half have together */
export function standings(t: CoinTable) {
  const { wealth } = t.economy;
  const order = Array.from(wealth).sort((a, b) => a - b);
  let half = 0;
  for (let i = 0; i < PEOPLE / 2; i++) half += order[i];
  const richest = order[PEOPLE - 1];
  return { richest, who: wealth.indexOf(richest), half, gini: gini(wealth) };
}

/** 1 for the richest */
export function placeOf(t: CoinTable, person: number): number {
  const { wealth } = t.economy;
  let place = 1;
  for (const w of wealth) if (w > wealth[person]) place++;
  return place;
}
