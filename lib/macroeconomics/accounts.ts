/**
 * National accounts: GDP measured three ways, value added along a supply
 * chain, and the circular flow of income and spending.
 */

import {
  COMPENSATION_A,
  CONSUMPTION_A,
  GDI_A,
  GDP_A,
  GOVERNMENT_A,
  INVESTMENT_A,
  NET_EXPORTS_A,
  NET_OPERATING_SURPLUS_A,
  NIPA_YEARS,
  POPULATION_A,
  REAL_GDP_A,
} from './data/national-accounts';
import { valueAt, type Series } from './series';

export interface ThreeWays {
  year: number;
  gdp: number;
  spending: { consumption: number; investment: number; government: number; netExports: number };
  income: { compensation: number; operatingSurplus: number; other: number };
  gdi: number;
  /** GDP − GDI: BEA's statistical discrepancy. */
  discrepancy: number;
  realGdpPerPerson: number;
}

function at(s: Series, year: number): number {
  return valueAt(s, year) ?? NaN;
}

/**
 * GDP for a year by spending (C + I + G + NX) and by income. The income side
 * splits gross domestic income into compensation of employees, private net
 * operating surplus (profits, interest, rent and proprietors' income), and
 * everything else: depreciation, taxes on production less subsidies, and
 * government enterprises' surplus.
 */
export function gdpThreeWays(year: number): ThreeWays {
  const y = Math.min(NIPA_YEARS.last, Math.max(NIPA_YEARS.first, Math.round(year)));
  const gdp = at(GDP_A, y);
  const gdi = at(GDI_A, y);
  const compensation = at(COMPENSATION_A, y);
  const operatingSurplus = at(NET_OPERATING_SURPLUS_A, y);
  return {
    year: y,
    gdp,
    spending: {
      consumption: at(CONSUMPTION_A, y),
      investment: at(INVESTMENT_A, y),
      government: at(GOVERNMENT_A, y),
      netExports: at(NET_EXPORTS_A, y),
    },
    income: { compensation, operatingSurplus, other: gdi - compensation - operatingSurplus },
    gdi,
    discrepancy: gdp - gdi,
    realGdpPerPerson: (at(REAL_GDP_A, y) * 1e9) / (at(POPULATION_A, y) * 1e3),
  };
}

/** Shares of GDP for each spending component, in percent. */
export function spendingShares(t: ThreeWays) {
  const s = t.spending;
  return {
    consumption: (100 * s.consumption) / t.gdp,
    investment: (100 * s.investment) / t.gdp,
    government: (100 * s.government) / t.gdp,
    netExports: (100 * s.netExports) / t.gdp,
  };
}

export interface ValueAddedStage {
  name: string;
  /** Price the stage sells its output for. */
  sale: number;
  /** What it paid the stage before for inputs. */
  inputs: number;
  valueAdded: number;
}

/**
 * Value added along a single supply chain. Each stage buys the previous
 * stage's output and sells its own; value added is the difference. A stage
 * that sells for less than it paid adds negative value. The sum of value
 * added equals the final sale, while the sum of all sales double counts.
 */
export function valueAddedChain(names: readonly string[], sales: readonly number[]) {
  const stages: ValueAddedStage[] = sales.map((sale, i) => {
    const inputs = i > 0 ? sales[i - 1] : 0;
    return { name: names[i] ?? `Stage ${i + 1}`, sale, inputs, valueAdded: sale - inputs };
  });
  const totalValueAdded = stages.reduce((s, x) => s + x.valueAdded, 0);
  const totalSales = sales.reduce((s, x) => s + x, 0);
  return { stages, totalValueAdded, finalSale: sales[sales.length - 1] ?? 0, totalSales };
}

export interface FlowSettings {
  /** Share of after-tax income households save. */
  saving: number;
  /** Tax rate on income. */
  tax: number;
  /** Share of consumption spent on imports. */
  imports: number;
  /** Injections, in $ per round: business investment, government purchases, exports. */
  investment: number;
  government: number;
  exports: number;
}

export interface FlowState {
  income: number;
  consumption: number;
  saving: number;
  taxes: number;
  imports: number;
  /** Spending on domestic output: domestic consumption plus injections. */
  spending: number;
  leakages: number;
  injections: number;
}

/** One round of the circular flow: this round's income is last round's spending on domestic output. */
export function flowRound(income: number, s: FlowSettings): FlowState {
  const taxes = s.tax * income;
  const disposable = income - taxes;
  const saving = s.saving * disposable;
  const consumptionAll = disposable - saving;
  const imports = s.imports * consumptionAll;
  const consumption = consumptionAll - imports;
  const injections = s.investment + s.government + s.exports;
  return {
    income,
    consumption,
    saving,
    taxes,
    imports,
    spending: consumption + injections,
    leakages: saving + taxes + imports,
    injections,
  };
}

/**
 * The income at which the flow stops changing: leakages (saving, taxes,
 * imports) equal injections (investment, government, exports).
 */
export function flowEquilibrium(s: FlowSettings): number {
  const leak = 1 - (1 - s.tax) * (1 - s.saving) * (1 - s.imports);
  const injections = s.investment + s.government + s.exports;
  return leak > 1e-9 ? injections / leak : Infinity;
}

/** Iterate the flow from a starting income for `rounds` rounds. */
export function flowPath(start: number, s: FlowSettings, rounds: number): FlowState[] {
  const out: FlowState[] = [];
  let income = start;
  for (let k = 0; k < rounds; k++) {
    const st = flowRound(income, s);
    out.push(st);
    income = st.spending;
  }
  return out;
}
