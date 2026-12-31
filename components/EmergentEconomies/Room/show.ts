import {
  COINS, createTable, dealAgain, nextTrade, openingTrade, OPENING_SHARE, OPENING_TRADES, PEOPLE, send, sendShares, settle, SHARES, standings,
} from '@/lib/emergent-economies/coin-table';
import { CUE } from './words';

/** How many trades have been made by each second of the opening. In between, the pace grows evenly. */
const PACE: [number, number][] = [[9.2, 2], [10.6, 24], [12.7, 900], [15.4, 30_000], [18, 300_000], [20.7, OPENING_TRADES]];
/** Trades a second once a shared economy has settled */
const EASY = 190;
/** At this many coins one person is said to have nearly everything */
const NEARLY_ALL = 2700;

/** What happens at the table, and when */
export function createShow(calm: boolean, distance: (a: number, b: number) => number) {
  const table = createTable();
  const before = new Float64Array(PEOPLE);
  let level = 0;
  let story = true;
  let clock = 0;
  let since = 0;       // s since the share was last changed
  let carry = 0;       // trades that are due but not whole yet
  let flights = 0;     // how many more trades may be shown in the air
  let pace = 0;        // trades a second, as last measured
  let collections = 0;
  let melting = false;
  let full = 0;        // s for which one person has had nearly everything
  let onDeal = () => {};

  const span = (a: number, b: number) => (pace < 400 ? 1.15 : 0.72) + 0.045 * distance(a, b);
  const jitter = (i: number) => ((i * 7919) % 101) / 101;

  const run = (count: number, show: boolean) => {
    const { economy } = table;
    const busy = count > 60;
    for (let k = 0; k < count; k++) {
      const collects = table.share > 0 && economy.sinceTax === PEOPLE - 1 && show && table.pieces.length < 500;
      if (collects) {
        before.set(economy.wealth);
        // The great pile rains on everybody. Later only some of the shares are seen to fly, or they would hide the piles.
        melting = standings(table).richest > 200;
      }
      const done = story ? openingTrade(table) : nextTrade(table);
      if (collects) {
        const slow = pace < 900;
        sendShares(table, before, (to) => jitter(to) * (slow ? 1.4 : 0.25), (a, b) => span(a, b) * (slow ? 1.25 : 1), (to) => melting || (to + collections * 7) % 97 === 0);
        collections++;
      } else if (show && flights > 0 && table.pieces.length < 700 && (!busy || done.amount > 0.25)) {
        flights--;
        send(table, done.from, done.to, done.amount, 0, span(done.from, done.to), 0.05, 30);
      }
    }
  };
  /** The two people of the first picture trade, slowly enough to follow */
  const pair = () => {
    const done = openingTrade(table);
    send(table, done.from, done.to, done.amount, 0.05, 1.0, 0.24);
  };

  if (calm) {
    run(OPENING_TRADES, false);
    level = SHARES.findIndex((s) => s.share === OPENING_SHARE);
    table.share = OPENING_SHARE;
    run(150 * PEOPLE, false);
    table.piles.set(table.economy.wealth);
    story = false;
  }

  return {
    table,
    get level() { return level; },
    get pace() { return pace; },
    get story() { return story; },
    set onDeal(tell: () => void) { onDeal = tell; },
    /** Change how much is shared out */
    choose(to: number) {
      story = false;
      level = to;
      table.share = SHARES[to].share;
      table.economy.sinceTax = 0;
      since = full = 0;
      if (!calm) return;
      run(table.share ? Math.ceil(5 / table.share) * PEOPLE : OPENING_TRADES, false);
      table.piles.set(table.economy.wealth);
    },
    step(dt: number) {
      if (calm) return;
      const last = clock;
      clock += dt;
      since += dt;
      const { economy } = table;
      let count = 0;
      if (story && clock < CUE.share) {
        for (const at of [CUE.first, CUE.second]) if (last < at && clock >= at) pair();
        let i = 0;
        while (i < PACE.length - 2 && clock > PACE[i + 1][0]) i++;
        const [[t0, n0], [t1, n1]] = [PACE[i], PACE[i + 1]];
        const u = Math.min(1, (clock - t0) / (t1 - t0));
        if (u > 0) count = Math.max(0, Math.round(n0 * (n1 / n0) ** u) - economy.trades);
        since = 0;
      } else {
        if (story && last < CUE.share) {
          level = SHARES.findIndex((s) => s.share === OPENING_SHARE);
          table.share = OPENING_SHARE;
          // The first collection comes at once
          economy.sinceTax = PEOPLE - 1;
          since = 0;
        }
        let rate = EASY;
        if (table.share) {
          // Hurry until the spread has settled, after about three and a half times 1/share rounds
          const x = (since - 1.6) / 7.5;
          if (x > 0 && x < 1) rate += ((3.5 / table.share) * PEOPLE / 7.5) * 30 * x * x * (1 - x) * (1 - x);
        } else {
          const { richest } = standings(table);
          rate = EASY * Math.exp(Math.min(8, since * 0.33));
          if (richest > NEARLY_ALL || full) {
            full += dt;
            rate = EASY;
          }
          if (full > 9) {
            before.set(economy.wealth);
            dealAgain(table);
            sendShares(table, before, (to) => jitter(to) * 2.6, (a, b) => span(a, b) * 1.3);
            onDeal();
            full = 0;
            since = -4;
          }
        }
        carry += rate * dt;
        count = Math.floor(carry);
        carry -= count;
      }
      pace += ((dt > 0 ? count / dt : 0) - pace) * Math.min(1, dt * 4);
      flights = Math.min(3, flights + dt * (count / Math.max(dt, 1e-3) > 1500 ? 36 : 2.2));
      run(count, true);
      settle(table, dt, 1 - Math.exp(-dt * 7));
    },
    /** What this much sharing leads to, in words */
    outcome(): string {
      const { share, richest, half } = SHARES[level];
      if (!share) return `Nothing is shared out now. With enough trades, one person ends up with nearly all ${COINS.toLocaleString('en-GB')} coins.`;
      return `With ${Math.round(share * 100)}% shared out after every 300 trades, the richest person usually has about ${richest} coins, and the poorer half about ${half} of the ${COINS.toLocaleString('en-GB')} between them.`;
    },
  };
}
