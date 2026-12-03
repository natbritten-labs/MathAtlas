import { mulberry32 } from '../supply-and-demand/markets';

/**
 * Diamond and Dybvig’s bank (1983). Depositors each put 1 in at the start.
 * A fraction π turn out to be impatient and need their money at date 1;
 * the rest are patient and are just as happy at date 2. The bank keeps
 * reserves ρ in cash and invests the rest in a project that pays R > 1 per
 * unit at date 2, but only L < 1 per unit if it is cut short at date 1.
 *
 * The deposit contract promises r1 to anyone who withdraws at date 1, paid
 * first come first served, and shares whatever is left at date 2 among
 * those who waited. If only the impatient withdraw, waiting pays more than
 * r1, so patient depositors wait: the good equilibrium. But if a patient
 * depositor expects enough others to withdraw, the bank must sell its
 * project at fire-sale prices and waiting pays less than r1, so withdrawing
 * is the best response: a run, the bad equilibrium.
 */

export interface BankParams {
  /** share of impatient depositors */
  pi: number;
  /** date-2 return per unit invested */
  R: number;
  /** date-1 liquidation value per unit invested */
  L: number;
  /** promised date-1 payment */
  r1: number;
  /** cash reserves per unit of deposits */
  reserves: number;
}

/** Illustrative numbers: a quarter impatient, a 50% long-run return, fire sales at 60 cents on the dollar. */
export const DEFAULT_BANK: BankParams = { pi: 0.25, R: 1.5, L: 0.6, r1: 1.1, reserves: 0.275 };

export type Protection = 'none' | 'insurance' | 'suspension';

export interface BankOutcome {
  /** units of the project liquidated at date 1 */
  liquidated: number;
  /** whether the bank runs out of assets before paying every withdrawer r1 */
  fails: boolean;
  /** expected payment to someone who withdraws at date 1 (r1, or less if the bank fails and you may be late in line) */
  withdraw: number;
  /** payment at date 2 to someone who waits */
  wait: number;
}

/**
 * Payoffs when a fraction f of all depositors try to withdraw at date 1.
 * Deposit insurance guarantees r1 to everyone. Suspension of convertibility
 * stops paying once a fraction π has withdrawn, so waiters are paid as if
 * only the impatient had come.
 */
export function bankOutcome(b: BankParams, f: number, protection: Protection = 'none'): BankOutcome {
  if (protection === 'suspension' && f > b.pi) {
    const served = bankOutcome(b, b.pi);
    // later arrivals are turned away; their expected payment is the share that got served
    return { ...served, withdraw: (b.r1 * b.pi) / f };
  }
  const invested = 1 - b.reserves;
  const owed = f * b.r1;
  let out: BankOutcome;
  if (owed <= b.reserves) {
    out = { liquidated: 0, fails: false, withdraw: b.r1, wait: date2(invested * b.R + b.reserves - owed, f) };
  } else if (owed - b.reserves <= invested * b.L + 1e-12) {
    const liquidated = (owed - b.reserves) / b.L;
    out = { liquidated, fails: false, withdraw: b.r1, wait: date2((invested - liquidated) * b.R, f) };
  } else {
    out = { liquidated: invested, fails: true, withdraw: (b.reserves + invested * b.L) / f, wait: 0 };
  }
  if (protection === 'insurance') out = { ...out, withdraw: b.r1, wait: Math.max(out.wait, b.r1) };
  return out;
}

function date2(assets: number, f: number) {
  return f >= 1 ? 0 : Math.max(0, assets) / (1 - f);
}

/**
 * The break-even fraction f*: if more than this share of depositors
 * withdraw, a patient depositor does better withdrawing too. Returns π if
 * waiting is already worse with no run (the bank is unsound), and 1 if
 * waiting is never worse.
 */
export function breakEven(b: BankParams, protection: Protection = 'none'): number {
  const gain = (f: number) => {
    const o = bankOutcome(b, f, protection);
    return o.wait - o.withdraw;
  };
  if (gain(b.pi) < 0) return b.pi;
  if (gain(1 - 1e-9) >= 0) return 1;
  let lo = b.pi;
  let hi = 1 - 1e-9;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (gain(mid) >= 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Tipping. Patient depositors cannot see each other’s plans, only the
 * crowd so far, and each has a personal nervousness ν: they withdraw if the
 * fraction they expect, the larger of π and what they see, plus the general
 * level of panic plus ν, exceeds f*. With ν spread logistically with scale
 * `spread`, a crowd at fraction f moves next to
 *
 *   G(f) = π + (1 − π) · F((max(π, f) + panic − f*) / spread),
 *
 * where F is the logistic distribution function. Fixed points of G are the
 * equilibria; as panic rises, the calm one vanishes and the crowd tips to
 * a run. Insurance and suspension remove the reason to run (G = π).
 */
export function withdrawalResponse(f: number, panic: number, b: BankParams, spread: number, protection: Protection = 'none'): number {
  if (protection !== 'none') return b.pi;
  const z = (Math.max(b.pi, f) + panic - breakEven(b)) / spread;
  return b.pi + (1 - b.pi) / (1 + Math.exp(-z));
}

/** Equilibria of the tipping map on [π, 1], found by bisection on G(f) − f; `stable` when G crosses from above. */
export function withdrawalEquilibria(panic: number, b: BankParams, spread: number, protection: Protection = 'none') {
  const out: { f: number; stable: boolean }[] = [];
  const h = (f: number) => withdrawalResponse(f, panic, b, spread, protection) - f;
  const steps = 400;
  let prevF = b.pi;
  let prev = h(prevF);
  if (Math.abs(prev) < 1e-12) out.push({ f: prevF, stable: true });
  for (let i = 1; i <= steps; i++) {
    const f = b.pi + ((1 - b.pi) * i) / steps;
    const v = h(f);
    if (prev > 0 !== v > 0 && Math.abs(prev) >= 1e-12) {
      let lo = prevF;
      let hi = f;
      for (let k = 0; k < 50; k++) {
        const mid = (lo + hi) / 2;
        if (h(mid) > 0 === prev > 0) lo = mid;
        else hi = mid;
      }
      out.push({ f: (lo + hi) / 2, stable: prev > 0 });
    }
    prevF = f;
    prev = v;
  }
  return out;
}

/** Iterate G from f0 until it settles; the equilibrium a crowd starting at f0 ends up in. */
export function settle(f0: number, panic: number, b: BankParams, spread: number, protection: Protection = 'none'): number {
  let f = f0;
  for (let i = 0; i < 2000; i++) {
    const next = Math.max(f, withdrawalResponse(f, panic, b, spread, protection));
    if (Math.abs(next - f) < 1e-10) break;
    f = next;
  }
  return f;
}

/**
 * The agent version for the bank-door demo: n depositors, the impatient
 * among them heading for the door over the first few hours, patient ones
 * joining the queue by the tipping rule, and a teller paying r1 to a few
 * people per tick from cash and then by selling the project.
 */
type DepositorState = 'home' | 'queue' | 'paid' | 'refused';

interface Depositor {
  impatient: boolean;
  /** personal nervousness ν */
  nerve: number;
  state: DepositorState;
}

export interface BankRun {
  b: BankParams;
  depositors: Depositor[];
  /** queue order, as indices into depositors */
  queue: number[];
  cash: number;
  invested: number;
  paid: number;
  failed: boolean;
  /** suspension has stopped payments */
  halted: boolean;
  tick: number;
  rng: () => number;
}

export function createBankRun({ n = 60, b = DEFAULT_BANK, spread = 0.02, seed = 1 } = {}): BankRun {
  const rng = mulberry32(seed);
  const impatient = Math.round(b.pi * n);
  // spread the impatient through the crowd at random
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const patient = n - impatient;
  const depositors: Depositor[] = Array.from({ length: n }, () => ({ impatient: false, nerve: 0, state: 'home' as DepositorState }));
  order.forEach((idx, k) => {
    if (k < impatient) depositors[idx].impatient = true;
    else {
      // evenly spaced quantiles of the logistic distribution
      const u = (k - impatient + 0.5) / patient;
      depositors[idx].nerve = spread * Math.log(u / (1 - u));
    }
  });
  return { b, depositors, queue: [], cash: b.reserves * n, invested: (1 - b.reserves) * n, paid: 0, failed: false, halted: false, tick: 0, rng };
}

/** Advance one tick: new arrivals, patient decisions, and up to `serve` payments. */
export function stepBankRun(run: BankRun, { panic = 0, protection = 'none' as Protection, serve = 2 } = {}) {
  const { b, depositors } = run;
  const n = depositors.length;
  run.tick++;
  const fStar = breakEven(b);
  const seen = (run.paid + run.queue.length) / n;
  const calm = protection !== 'none' || run.halted;
  for (let i = 0; i < n; i++) {
    const d = depositors[i];
    if (d.state === 'queue' && !d.impatient && protection === 'insurance') {
      // insured patient depositors have no reason to stand in line
      d.state = 'home';
      run.queue.splice(run.queue.indexOf(i), 1);
    }
    if (d.state !== 'home' || run.failed) continue;
    const joins = d.impatient ? run.rng() < 0.18 : !calm && Math.max(b.pi, seen) + panic + d.nerve > fStar;
    if (joins) {
      d.state = 'queue';
      run.queue.push(i);
    }
  }
  for (let k = 0; k < serve && run.queue.length && !run.failed; k++) {
    if (protection === 'suspension' && run.paid >= b.pi * n - 1e-9) {
      run.halted = true;
      for (const i of run.queue) depositors[i].state = 'refused';
      run.queue = [];
      break;
    }
    const i = run.queue[0];
    if (run.cash >= b.r1) run.cash -= b.r1;
    else {
      const units = (b.r1 - run.cash) / b.L;
      if (units > run.invested + 1e-9) {
        run.failed = true;
        run.cash = 0;
        run.invested = 0;
        for (const j of run.queue) depositors[j].state = 'refused';
        run.queue = [];
        break;
      }
      run.cash = 0;
      run.invested -= units;
    }
    run.queue.shift();
    depositors[i].state = 'paid';
    run.paid++;
  }
}

/** What each patient depositor still at home would get at date 2 if the day ended now. */
export function waitingPayout(run: BankRun): number {
  const waiting = run.depositors.filter((d) => d.state === 'home' && !d.impatient).length;
  if (run.failed || waiting === 0) return 0;
  return (run.cash + run.invested * run.b.R) / waiting;
}
