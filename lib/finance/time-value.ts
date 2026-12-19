/**
 * The time value of money: compounding, discounting, annuities and loans. Rates are decimals a
 * year (0.05 is 5%) and times are in years unless a name says otherwise.
 */

/** Compounding periods a year; Infinity is continuous compounding. */
export type Frequency = number;

/** What 1 grows to after `years` at a nominal annual rate compounded m times a year. */
export function growthFactor(rate: number, years: number, m: Frequency = 1): number {
  if (m === Infinity) return Math.exp(rate * years);
  return Math.pow(1 + rate / m, m * years);
}

/** Simple interest: only the original sum earns. */
export function simpleFactor(rate: number, years: number): number {
  return 1 + rate * years;
}

/** The once-a-year rate that matches a nominal rate compounded m times a year. */
export function effectiveRate(rate: number, m: Frequency): number {
  return m === Infinity ? Math.expm1(rate) : growthFactor(rate, 1, m) - 1;
}

/** Balance after each year, starting with `principal` and adding `yearly` at the end of every year. */
export function savingsPath(principal: number, rate: number, years: number, yearly = 0): number[] {
  const out = [principal];
  for (let t = 1; t <= years; t++) out.push(out[t - 1] * (1 + rate) + yearly);
  return out;
}

/** Years to double at a rate compounded once a year. */
export function doublingTime(rate: number): number {
  return Math.LN2 / Math.log1p(rate);
}

/** The rule's estimate of the doubling time: `numerator` divided by the rate in percent. */
export function ruleOfThumb(rate: number, numerator = 72): number {
  return numerator / (rate * 100);
}

/** The numerator that would make the rule exact at this rate. */
export function exactNumerator(rate: number): number {
  return rate * 100 * doublingTime(rate);
}

/** Value now of 1 received after `years`. */
export function discountFactor(rate: number, years: number): number {
  return Math.pow(1 + rate, -years);
}

/** Net present value of cash flows at times 0, 1, 2, …. */
export function npv(rate: number, flows: readonly number[]): number {
  let total = 0;
  for (let t = flows.length - 1; t >= 0; t--) total = total / (1 + rate) + flows[t];
  return total;
}

/**
 * Every internal rate of return in (lo, hi): rates where the net present value is zero. Cash flows
 * that change sign more than once can have several, or none. Found by scanning for sign changes
 * and bisecting.
 */
export function internalRates(flows: readonly number[], lo = -0.95, hi = 3, steps = 4000): number[] {
  const roots: number[] = [];
  if (!flows.some((f) => f !== 0)) return roots;
  let a = lo;
  let fa = npv(a, flows);
  for (let i = 1; i <= steps; i++) {
    const b = lo + ((hi - lo) * i) / steps;
    const fb = npv(b, flows);
    if (fb === 0) {
      roots.push(b);
    } else if (fa !== 0 && fa < 0 !== fb < 0) {
      let x0 = a;
      let x1 = b;
      for (let k = 0; k < 60; k++) {
        const mid = (x0 + x1) / 2;
        if (npv(mid, flows) < 0 === fa < 0) x0 = mid;
        else x1 = mid;
      }
      roots.push((x0 + x1) / 2);
    }
    a = b;
    fa = fb;
  }
  return roots;
}

/** Present value of n payments of 1 at the end of each period. */
export function annuityFactor(ratePerPeriod: number, n: number): number {
  if (Math.abs(ratePerPeriod) < 1e-12) return n;
  return -Math.expm1(-n * Math.log1p(ratePerPeriod)) / ratePerPeriod;
}

/** Present value of 1 a year for ever, the first payment a year away. */
export function perpetuityFactor(rate: number): number {
  return rate > 0 ? 1 / rate : Infinity;
}

/** The level payment a month that repays `principal` over `months` at a nominal annual rate. */
export function monthlyPayment(principal: number, annualRate: number, months: number): number {
  return principal / annuityFactor(annualRate / 12, months);
}

export interface LoanMonth {
  interest: number;
  principal: number;
  /** Balance after the payment. */
  balance: number;
}

/** Longest loan the schedule will run to, in months. */
export const MAX_MONTHS = 600;

/**
 * Month by month: interest on what is owed, the rest of the payment off the balance. `extra` is
 * paid on top every month, and `lump` once, with payment number `lumpMonth` (from 1).
 */
export function amortise(
  principal: number,
  annualRate: number,
  months: number,
  { extra = 0, lump = 0, lumpMonth = 1 }: { extra?: number; lump?: number; lumpMonth?: number } = {}
): LoanMonth[] {
  const payment = monthlyPayment(principal, annualRate, months);
  const out: LoanMonth[] = [];
  let balance = principal;
  for (let k = 1; k <= Math.min(months, MAX_MONTHS) && balance > 0; k++) {
    const interest = (balance * annualRate) / 12;
    // The last scheduled payment clears whatever rounding has left.
    const due = payment - interest + extra + (k === lumpMonth ? lump : 0);
    const paid = k === months ? balance : Math.min(balance, due);
    balance = Math.max(0, balance - paid);
    if (balance < principal * 1e-10) balance = 0;
    out.push({ interest, principal: paid, balance });
  }
  return out;
}

export function totalInterest(schedule: readonly LoanMonth[]): number {
  return schedule.reduce((s, m) => s + m.interest, 0);
}

/** Balance after k payments, by formula: what is owed is the present value of the payments left. */
export function balanceAfter(principal: number, annualRate: number, months: number, k: number): number {
  return monthlyPayment(principal, annualRate, months) * annuityFactor(annualRate / 12, months - k);
}

/** The first payment in which more goes to principal than to interest (1 if it always does). */
export function crossoverMonth(schedule: readonly LoanMonth[]): number {
  const i = schedule.findIndex((m) => m.principal > m.interest);
  return i < 0 ? schedule.length : i + 1;
}

/**
 * The yearly rate, compounded monthly, at which the payments on a loan are worth what the borrower
 * actually received after an upfront fee: the idea behind an annual percentage rate.
 */
export function rateWithFee(principal: number, annualRate: number, months: number, fee: number): number {
  const payment = monthlyPayment(principal, annualRate, months);
  const received = principal - fee;
  if (received <= 0) return Infinity;
  let lo = 0;
  let hi = 5;
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (payment * annuityFactor(mid / 12, months) > received) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
