/** Number formats shared by the Finance demos, with true minus signs. */
import { fmt } from '@/components/Macroeconomics/shared/chart';

export { fmt };

/** 0.0525 → "5.25%". */
export const pct = (v: number, digits = 1) => `${fmt(v * 100, digits)}%`;

/** A dollar amount with separators: −$1,234. Very large amounts switch to words. */
export function money(v: number, digits = 0): string {
  if (!Number.isFinite(v)) return 'no finite value';
  const a = Math.abs(v);
  const sign = v < 0 && Number(a.toFixed(digits)) !== 0 ? '−' : '';
  if (a >= 1e15) {
    const [digitsPart, power] = (a / 1e12).toExponential(1).split('e+');
    const raised = [...power].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('');
    return `${sign}$${digitsPart} × 10${raised} trillion`;
  }
  if (a >= 1e12) return `${sign}$${(a / 1e12).toFixed(a >= 1e13 ? 0 : 1)} trillion`;
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(a >= 1e10 ? 0 : 1)} billion`;
  if (a >= 1e7) return `${sign}$${(a / 1e6).toFixed(1)} million`;
  return `${sign}$${a.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** Short dollar amounts for axes: $250k, $1.2M. */
export function moneyTick(v: number): string {
  const a = Math.abs(v);
  const s = v < 0 ? '−' : '';
  const n = (x: number) => String(+x.toPrecision(3));
  if (a >= 1e12) return `${s}$${n(a / 1e12)}tn`;
  if (a >= 1e9) return `${s}$${n(a / 1e9)}bn`;
  if (a >= 1e6) return `${s}$${n(a / 1e6)}M`;
  if (a >= 1e4) return `${s}$${n(a / 1e3)}k`;
  return `${s}$${n(a)}`;
}

/** Percent axis ticks from decimals. */
export const pctTick = (v: number) => `${fmt(+(v * 100).toPrecision(3), Number.isInteger(+(v * 100).toFixed(6)) ? 0 : 1)}%`;

/** "1 year", "12 years". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Years and months from a number of months. */
export function yearsMonths(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? plural(y, 'year') : '', m || !y ? plural(m, 'month') : ''].filter(Boolean).join(' ');
}
