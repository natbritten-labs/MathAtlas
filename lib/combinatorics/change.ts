import type { Rng } from './random';
import { bigBelow } from './random';

/** Making change: how many handfuls of coins add up to an amount, when order does not matter. */

/** table[k][a]: ways to make the amount a with the first k kinds of coin. */
export function changeTable(coins: readonly number[], most: number): bigint[][] {
  const table = [Array.from({ length: most + 1 }, (_, a) => BigInt(a === 0 ? 1 : 0))];
  for (const c of coins) {
    const row = [...table[table.length - 1]];
    for (let a = c; a <= most; a++) row[a] += row[a - c];
    table.push(row);
  }
  return table;
}

/** Way number `index` (from 0) of making an amount: how many of each coin. */
export function changeWay(coins: readonly number[], table: readonly (readonly bigint[])[], amount: number, index: bigint): number[] {
  const out = new Array<number>(coins.length).fill(0);
  let [a, i] = [amount, index];
  for (let k = coins.length; k > 0; k--) {
    // First the ways without another coin of kind k, then those with one.
    while (i >= table[k - 1][a]) {
      i -= table[k - 1][a];
      a -= coins[k - 1];
      out[k - 1]++;
    }
  }
  return out;
}

export const randomWay = (coins: readonly number[], table: readonly (readonly bigint[])[], amount: number, rng: Rng): { way: number[]; index: bigint } | null => {
  const total = table[coins.length][amount];
  if (total === BigInt(0)) return null;
  const index = bigBelow(total, rng);
  return { way: changeWay(coins, table, amount, index), index };
};

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** The largest amount that cannot be made: a number, −1 if every amount can, or null if there is no largest. */
export function largestGap(coins: readonly number[]): number | null {
  if (!coins.length || coins.reduce(gcd) !== 1) return null;
  const least = Math.min(...coins);
  if (least === 1) return -1;
  // Once as many amounts in a row as the smallest coin can be made, all later ones can.
  let run = 0;
  const can = [true];
  for (let a = 1; ; a++) {
    can[a] = coins.some((c) => a >= c && can[a - c]);
    run = can[a] ? run + 1 : 0;
    if (run === least) return a - least;
  }
}
