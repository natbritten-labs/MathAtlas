/** Two ways of sharing: a pot everybody can pay into, and a fishing ground everybody can empty. */
import type { Rng } from '@/lib/codes/random';

/** Income in one round of the pot game: keep what is not given, and share the multiplied pot equally. */
export function potIncome(gifts: readonly number[], endowment: number, multiplier: number): number[] {
  const each = (multiplier * gifts.reduce((s, g) => s + g, 0)) / gifts.length;
  return gifts.map((g) => endowment - g + each);
}

export type Temper = 'free rider' | 'matcher' | 'giver';

/** A simulated player: matchers aim a little below the average of the others last round, as many people do. */
export function gift(temper: Temper, endowment: number, othersLast: number | null, fined: number, own: number | null, rng: Rng): number {
  if (temper === 'giver') return endowment;
  if (temper === 'free rider') return fined > 0 && own !== null ? Math.min(endowment, own + 2 * fined) : 0;
  const aim = othersLast === null ? endowment / 2 : 0.9 * othersLast;
  const raised = fined > 0 && own !== null ? Math.max(aim, own + fined) : aim;
  return Math.max(0, Math.min(endowment, Math.round(raised + (rng() - 0.5) * 2)));
}

/** Punishment points each player receives from the matchers: one for every four tokens given below the average. */
export function fines(gifts: readonly number[], tempers: readonly (Temper | 'you')[]): number[] {
  const mean = gifts.reduce((s, g) => s + g, 0) / gifts.length;
  const fair = tempers.map((t, i) => t === 'matcher' && gifts[i] >= mean - 1e-9);
  return gifts.map((g, i) => fair.reduce((s, f, k) => s + (f && k !== i ? Math.max(0, Math.floor((mean - g) / 4)) : 0), 0));
}

/**
 * Gordon and Schaefer's fishery. The stock grows logistically and each unit of effort catches in proportion
 * to it. Stock as a share of the maximum settles at 1 − effort, where effort 1 would wipe the fish out.
 * `cost` is the cost of effort as a share of the value of fishing in an untouched sea.
 */
export const steadyStock = (effort: number): number => Math.max(0, 1 - effort);
export const steadyCatch = (effort: number): number => effort * steadyStock(effort);
/** Total profit, in units of what the fish are worth. */
export const rent = (effort: number, cost: number): number => steadyCatch(effort) - cost * effort;
export const bestEffort = (cost: number): number => (1 - cost) / 2;
/** Each of n boats chooses its own effort; together they settle here. */
export const selfishEffort = (n: number, cost: number): number => ((1 - cost) * n) / (n + 1);
/** The effort that is best for one boat, given what the others do in total. */
export const bestReplyEffort = (others: number, cost: number): number => Math.max(0, (1 - cost - others) / 2);

/** One year of the stock, in small steps: growth at rate r, catch at rate r × effort × stock. */
export function nextStock(stock: number, effort: number, r = 0.6, steps = 20): number {
  let s = stock;
  for (let i = 0; i < steps; i++) s = Math.max(0, s + (r / steps) * s * (1 - s - effort));
  return s;
}
