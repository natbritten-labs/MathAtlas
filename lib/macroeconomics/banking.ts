/**
 * Money and banks: double-entry balance sheets in which a loan creates a
 * deposit, the textbook money multiplier, and a model of bank lending
 * limited by capital and by borrowers rather than by reserves.
 */

import { M2_M, MONETARY_BASE_M } from './data/money';
import { combine, type Series } from './series';

export interface BankSheet {
  name: string;
  /** Assets */
  reserves: number;
  loans: number;
  bonds: number;
  interbankLending: number;
  /** Liabilities */
  deposits: number;
  interbankBorrowing: number;
  /** Equity (capital) */
  equity: number;
}

export interface BankingSystem {
  banks: [BankSheet, BankSheet];
  /** Physical cash held by the public. */
  cash: number;
  /** Central bank: bonds it holds, and the reserves and cash it has issued. */
  centralBank: { bonds: number };
  log: string[];
}

export function totalAssets(b: BankSheet): number {
  return b.reserves + b.loans + b.bonds + b.interbankLending;
}

export function totalLiabilitiesAndEquity(b: BankSheet): number {
  return b.deposits + b.interbankBorrowing + b.equity;
}

/** Broad money in the model: deposits plus cash held by the public. */
export function broadMoney(s: BankingSystem): number {
  return s.banks[0].deposits + s.banks[1].deposits + s.cash;
}

/** The monetary base: reserves plus cash. */
export function baseMoney(s: BankingSystem): number {
  return s.banks[0].reserves + s.banks[1].reserves + s.cash;
}

export function initialSystem(): BankingSystem {
  return {
    banks: [
      { name: 'Bank A', reserves: 10, loans: 80, bonds: 20, interbankLending: 0, deposits: 100, interbankBorrowing: 0, equity: 10 },
      { name: 'Bank B', reserves: 10, loans: 80, bonds: 20, interbankLending: 0, deposits: 100, interbankBorrowing: 0, equity: 10 },
    ],
    cash: 20,
    centralBank: { bonds: 40 },
    log: [],
  };
}

const clone = (s: BankingSystem): BankingSystem => ({
  banks: [{ ...s.banks[0] }, { ...s.banks[1] }],
  cash: s.cash,
  centralBank: { ...s.centralBank },
  log: [...s.log],
});

/** Bank i lends `amount` to a customer by crediting the customer's account: a new loan and a new deposit. */
export function makeLoan(s: BankingSystem, i: 0 | 1, amount: number): BankingSystem {
  const n = clone(s);
  n.banks[i].loans += amount;
  n.banks[i].deposits += amount;
  n.log.push(`${n.banks[i].name} lends ${amount}: a loan and a deposit of ${amount} appear from nothing.`);
  return n;
}

/**
 * A customer of bank `from` pays `amount` to a customer of the other bank.
 * Deposits move, and the paying bank settles in reserves; if it lacks them
 * it borrows the shortfall from the other bank overnight.
 */
export function payAcross(s: BankingSystem, from: 0 | 1, amount: number): BankingSystem {
  const n = clone(s);
  const a = n.banks[from];
  const b = n.banks[from === 0 ? 1 : 0];
  const pay = Math.min(amount, a.deposits);
  a.deposits -= pay;
  b.deposits += pay;
  const fromReserves = Math.min(pay, a.reserves);
  const shortfall = pay - fromReserves;
  a.reserves -= fromReserves;
  b.reserves += fromReserves;
  if (shortfall > 0) {
    a.interbankBorrowing += shortfall;
    b.interbankLending += shortfall;
  }
  n.log.push(
    shortfall > 0
      ? `${a.name} pays ${pay} to ${b.name}: it runs out of reserves and borrows ${shortfall} overnight from ${b.name}.`
      : `${a.name} pays ${pay} to ${b.name}, settling in reserves. The money supply is unchanged.`
  );
  return n;
}

/** A borrower repays `amount` of their loan from their deposit: both shrink, and money is destroyed. */
export function repayLoan(s: BankingSystem, i: 0 | 1, amount: number): BankingSystem {
  const n = clone(s);
  const bank = n.banks[i];
  const r = Math.min(amount, bank.loans, bank.deposits);
  bank.loans -= r;
  bank.deposits -= r;
  n.log.push(`A borrower repays ${r} to ${bank.name}: the loan and the deposit both vanish.`);
  return n;
}

/** Quantitative easing: the central bank buys bonds from bank i, paying with newly created reserves. */
export function centralBankBuys(s: BankingSystem, i: 0 | 1, amount: number): BankingSystem {
  const n = clone(s);
  const bank = n.banks[i];
  const q = Math.min(amount, bank.bonds);
  bank.bonds -= q;
  bank.reserves += q;
  n.centralBank.bonds += q;
  n.log.push(`The central bank buys ${q} of bonds from ${bank.name} with new reserves. Reserves rise; deposits do not.`);
  return n;
}

/** Interbank loans are repaid from reserves where possible. */
export function settleInterbank(s: BankingSystem): BankingSystem {
  const n = clone(s);
  for (const [i, j] of [[0, 1], [1, 0]] as const) {
    const debtor = n.banks[i];
    const creditor = n.banks[j];
    const r = Math.min(debtor.interbankBorrowing, debtor.reserves, creditor.interbankLending);
    if (r > 0) {
      debtor.interbankBorrowing -= r;
      debtor.reserves -= r;
      creditor.interbankLending -= r;
      creditor.reserves += r;
      n.log.push(`${debtor.name} repays ${r} of overnight borrowing.`);
    }
  }
  return n;
}

/** A depositor at bank i withdraws cash: reserves turn into cash; broad money is unchanged. */
export function withdrawCash(s: BankingSystem, i: 0 | 1, amount: number): BankingSystem {
  const n = clone(s);
  const bank = n.banks[i];
  const w = Math.min(amount, bank.deposits, bank.reserves);
  bank.deposits -= w;
  bank.reserves -= w;
  n.cash += w;
  n.log.push(`A customer withdraws ${w} in cash from ${bank.name}.`);
  return n;
}

/** Capital ratio: equity over loans (a simple risk-weighted assets proxy). */
export function capitalRatio(b: BankSheet): number {
  return b.loans > 0 ? b.equity / b.loans : Infinity;
}

/**
 * The textbook multiplier story: an initial deposit is lent out, redeposited
 * and lent again, keeping a fraction `rr` as reserves and a fraction `cash`
 * of each loan leaking into cash. Returns the cumulative deposits after
 * each round and the limit 1/(rr + cash − rr·cash)·initial.
 */
export function multiplierRounds(initial: number, rr: number, cash: number, rounds: number) {
  const out: number[] = [];
  let deposit = initial;
  let total = 0;
  for (let k = 0; k < rounds; k++) {
    total += deposit;
    out.push(total);
    deposit = deposit * (1 - rr) * (1 - cash);
  }
  const leak = 1 - (1 - rr) * (1 - cash);
  return { cumulative: out, limit: leak > 0 ? initial / leak : Infinity };
}

/** The ratio of M2 to the monetary base: what the "money multiplier" actually did. */
export function observedMultiplier(): Series {
  return combine(M2_M, MONETARY_BASE_M, (m, b) => (b > 0 ? m / b : null));
}

export interface LendingSettings {
  /** The central bank's policy rate, percent. */
  policyRate: number;
  /** The bank's lending spread over the policy rate, percent. */
  spread: number;
  /** Demand for loans at a zero lending rate, $bn. */
  demandAtZero: number;
  /** Loans lost per point of lending rate, $bn. */
  demandSlope: number;
  /** Bank equity, $bn. */
  equity: number;
  /** Minimum capital ratio, as a fraction of loans. */
  capitalRequirement: number;
  /** Reserves the bank holds, $bn, and the reserve requirement (0 since March 2020). */
  reserves: number;
  reserveRequirement: number;
  /** Does the central bank lend reserves on demand at the policy rate (as every modern one does)? */
  reservesOnDemand: boolean;
}

/**
 * How much a bank lends: the most borrowers want at its lending rate, capped
 * by its capital and, only if reserves are not available on demand, by its
 * reserves. Reports which limit binds.
 */
export function lendingOutcome(s: LendingSettings) {
  const rate = Math.max(0, s.policyRate + s.spread);
  const demand = Math.max(0, s.demandAtZero - s.demandSlope * rate);
  const capitalCap = s.capitalRequirement > 0 ? s.equity / s.capitalRequirement : Infinity;
  const reserveCap = !s.reservesOnDemand && s.reserveRequirement > 0 ? s.reserves / s.reserveRequirement : Infinity;
  const loans = Math.min(demand, capitalCap, reserveCap);
  const binding: 'demand' | 'capital' | 'reserves' =
    loans === demand ? 'demand' : loans === capitalCap ? 'capital' : 'reserves';
  return { rate, demand, capitalCap, reserveCap, loans, deposits: loans, binding };
}
