import { describe, expect, it } from 'vitest';
import {
  COINS, coinsInSight, createTable, dealAgain, nextTrade, OPENING_SHARE, OPENING_TRADES, openingTrade, PEOPLE, placeOf, send, sendShares, settle, SHARES,
  standings, START, type CoinTable,
} from '@/lib/emergent-economies/coin-table';
import { slotsOf, reachOf, KINDS } from '@/components/EmergentEconomies/Room/piles';
import { OPENING_WORDS } from '@/components/EmergentEconomies/Room/words';
import { gini } from '@/lib/emergent-economies/stats';
import { totalWealth } from '@/lib/emergent-economies/yard-sale';

const run = (t: CoinTable, trades: number) => { for (let i = 0; i < trades; i++) nextTrade(t); };
const below = (t: CoinTable, coins: number) => t.economy.wealth.filter((w) => w < coins).length;

describe('the opening of the room', () => {
  it('starts with trades of a fifth of the poorer pile, as the first line says', () => {
    const t = createTable();
    const first = openingTrade(t);
    expect([first.from, first.to].sort()).toEqual([0, 1]);
    expect(first.amount).toBeCloseTo(0.2 * START, 12);
    const second = openingTrade(t);
    // One has 12 and the other 8 now
    expect(second.amount).toBeCloseTo(0.2 * 8, 12);
  });

  it('makes one fortune of 2,807 coins in two million trades, and leaves most people with less than one', () => {
    const t = createTable();
    for (let i = 0; i < 60_000; i++) openingTrade(t);
    expect(below(t, 1)).toBeGreaterThan(PEOPLE / 2);
    const early = gini(t.economy.wealth);
    for (let i = 60_000; i < OPENING_TRADES; i++) openingTrade(t);
    const { richest, who } = standings(t);
    expect(Math.round(richest)).toBe(2807);
    expect(OPENING_WORDS.some(([, line]) => line.includes('two million trades, one person has 2,807 of the 3,000'))).toBe(true);
    expect(who).toBe(84);
    expect(placeOf(t, who)).toBe(1);
    expect(gini(t.economy.wealth)).toBeGreaterThan(early);
    expect(gini(t.economy.wealth)).toBeGreaterThan(0.98);
    // Won and lost tosses: nobody is better at it, not even the richest
    const played = t.won[who] + t.lost[who];
    expect(Math.abs(t.won[who] - played / 2)).toBeLessThan(4 * Math.sqrt(played / 4));

    // Then the sharing melts it down, and the spread holds
    t.share = OPENING_SHARE;
    run(t, 300 * PEOPLE);
    const a = [];
    for (let i = 0; i < 40; i++) { run(t, 5 * PEOPLE); a.push(gini(t.economy.wealth)); }
    expect(Math.min(...a)).toBeGreaterThan(0.38);
    expect(Math.max(...a)).toBeLessThan(0.58);
    expect(totalWealth(t.economy)).toBeCloseTo(COINS, 5);
  });
});

describe('the trades', () => {
  it('are fair: whoever is asked gains nothing on average, rich or poor', () => {
    const t = createTable(5);
    let sum = 0;
    let squares = 0;
    const n = 100_000;
    for (let i = 0; i < n; i++) {
      t.economy.wealth[0] = 3;
      t.economy.wealth[1] = 90;
      nextTrade(t, 0, 1);
      const gain = t.economy.wealth[0] - 3;
      expect(Math.abs(gain)).toBeCloseTo(0.6, 9);
      sum += gain;
      squares += gain * gain;
    }
    expect(Math.abs(sum / n)).toBeLessThan(4 * Math.sqrt(squares) / n);
  });
});

describe('what the room says each share leads to', () => {
  it.each(SHARES.filter((s) => s.share > 0))('about $richest and $half coins with $share', ({ share, richest, half }) => {
    let top = 0;
    let low = 0;
    const samples = 700;
    for (const seed of [11, 12]) {
      const t = createTable(seed);
      t.share = share;
      run(t, Math.ceil(6 / share) * PEOPLE);
      for (let i = 0; i < samples / 2; i++) {
        run(t, 3 * PEOPLE);
        const s = standings(t);
        top += s.richest / samples;
        low += s.half / samples;
      }
    }
    expect(Math.abs(top / richest - 1)).toBeLessThan(0.12);
    expect(Math.abs(low / half - 1)).toBeLessThan(0.05);
  });

  it('without sharing, inequality only grows', () => {
    const t = createTable(3);
    let before = 0;
    for (const trades of [3_000, 27_000, 270_000]) {
      run(t, trades);
      const now = gini(t.economy.wealth);
      expect(now).toBeGreaterThan(before + 0.1);
      before = now;
    }
  });
});

describe('the coins on the table', () => {
  it('always add up to 3,000, with those in the air, and no pile is ever below nothing', () => {
    const t = createTable(9);
    const before = new Float64Array(PEOPLE);
    for (let frame = 0; frame < 6000; frame++) {
      // Slow at first, then far faster than coins can fly, then with sharing, then dealt out again
      const trades = frame < 1500 ? 3 : 400;
      if (frame === 3500) t.share = 0.05;
      if (frame === 5000) { before.set(t.economy.wealth); dealAgain(t); sendShares(t, before, () => 0.4, () => 1); }
      for (let k = 0; k < trades; k++) {
        const collects = t.share > 0 && t.economy.sinceTax === PEOPLE - 1 && t.pieces.length < 300;
        if (collects) before.set(t.economy.wealth);
        const done = nextTrade(t);
        if (collects) sendShares(t, before, (to) => (to % 7) / 7, () => 0.9, (to) => to % 2 === 0);
        else if (t.pieces.length < 200) send(t, done.from, done.to, done.amount, 0, 0.8, 0.05, 30);
      }
      settle(t, 1 / 60, 0.11);
      if (Math.abs(coinsInSight(t) - COINS) > 1e-6) throw new Error(`frame ${frame}: ${coinsInSight(t)}`);
      for (const c of t.piles) if (c < -1e-9) throw new Error(`frame ${frame}: a pile of ${c}`);
      for (const p of t.pieces) if (p.amount < 0 || p.amount > 1 + 1e-9) throw new Error(`frame ${frame}: a piece of ${p.amount}`);
    }
  });

  it('come to rest exactly where the model has them', () => {
    const t = createTable(4);
    for (let k = 0; k < 200; k++) { const d = nextTrade(t); send(t, d.from, d.to, d.amount, 0.1, 0.8, 0.05); }
    for (let i = 0; i < 400; i++) settle(t, 1 / 60, 0.11);
    expect(t.pieces).toHaveLength(0);
    for (let i = 0; i < PEOPLE; i++) expect(t.piles[i]).toBeCloseTo(t.economy.wealth[i], 8);
  });

  it('each have a place of their own in a pile, resting on the coin below', () => {
    for (let kind = 0; kind < KINDS; kind++) {
      const slots = slotsOf(kind);
      expect(slots.length).toBeGreaterThan(COINS);
      const columns: { x: number; z: number; coins: number }[] = [];
      for (const s of slots) {
        let column = columns.find((c) => Math.hypot(c.x - s.x, c.z - s.z) < 0.5);
        if (!column) columns.push(column = { x: s.x, z: s.z, coins: 0 });
        expect(s.level).toBe(column.coins++);
      }
    }
    expect(reachOf(10)).toBeCloseTo(0.52, 6);
    expect(reachOf(2807)).toBeGreaterThan(reachOf(300));
  });
});
