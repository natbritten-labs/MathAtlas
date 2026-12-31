import { cascade, randomNetwork, type BalanceSheet, type Network } from './contagion';

/**
 * The banking system behind the glass sculpture that opens the module: the
 * contagion lesson’s random networks and cascades, for one fixed system that
 * can be given more loans or a thicker cushion, and shocked again and again.
 */

export const BANKS = 120;
/** The system’s seed, and the bank that fails in the opening */
export const SEED = 15;
export const FIRST = 23;
/** Average numbers of loans per bank that the system can be given */
export const LINKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
/** Capital buffers as a share of assets; 4% is the lesson’s baseline */
export const CUSHIONS = [0.03, 0.04, 0.05] as const;

export const sheet = (cushion: number): BalanceSheet => ({ interbank: 0.2, capital: cushion });

/**
 * The same banks with more and more loans. One seed makes the same draw for
 * each pair of banks whatever the average, so every loan of one network is
 * also in the next.
 */
export const systems = (): Network[] => LINKS.map((z) => randomNetwork(BANKS, z, SEED));

/** The rounds of failure after `bank` is knocked out of a system where the banks in `fallen` have already gone */
export function failuresAfter(net: Network, fallen: readonly number[], bank: number, s: BalanceSheet): number[][] {
  return [[bank], ...cascade(net, [...fallen, bank], s).slice(1)];
}

/** What is left of each bank’s capital once the banks in `fallen` have repaid nothing; below 0 it cannot go on */
export function cushionsLeft(net: Network, fallen: ReadonlySet<number>, s: BalanceSheet): number[] {
  return net.lends.map((loans) => s.capital - (loans.length ? (s.interbank * loans.filter((j) => fallen.has(j)).length) / loans.length : 0));
}

/** Height of the surface, from −1 to 1, of a liquid that fills this share of the volume of a globe of radius 1 */
export function liquidHeight(share: number): number {
  // The filled share is (2 + 3y − y³)/4, and y = 2 cos θ turns that into cos 3θ = 1 − 2 · share
  return 2 * Math.cos((Math.acos(1 - 2 * Math.min(1, Math.max(0, share))) + 4 * Math.PI) / 3);
}

/**
 * Knock one random bank out of each of 1,000 random systems (`contagionPoint`
 * with seed 7). For each cushion and each number of loans: how many of the
 * 1,000 lost more than 5% of their banks, and the average percentage of banks
 * lost in those. Worked out in advance because it takes seconds; the test
 * works it out again.
 */
export const RISK: Record<(typeof CUSHIONS)[number], readonly (readonly [spread: number, lost: number])[]> = {
  0.03: [[286, 19], [793, 79], [924, 94], [944, 98], [942, 99], [903, 100], [823, 100], [680, 100], [485, 100], [296, 100]],
  0.04: [[269, 19], [707, 78], [790, 94], [730, 98], [557, 99], [345, 98], [179, 96], [64, 97], [9, 100], [6, 84]],
  0.05: [[237, 17], [516, 75], [508, 91], [323, 90], [146, 87], [33, 66], [12, 61], [2, 8], [0, 0], [0, 0]],
};
