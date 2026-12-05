/**
 * Regularly spaced economic time series. A series records the date of its
 * first observation ('1947-Q1', '1913-01' or '1929'), its frequency per year
 * and its values, with null for observations that were never published.
 *
 * Dates are handled as decimal years at the start of each period, so 1947 Q2
 * is 1947.25 and March 1990 is 1990 + 2/12. Charts plot at these positions.
 */

export interface Series {
  start: string;
  freq: 1 | 4 | 12;
  values: readonly (number | null)[];
}

export interface Point {
  t: number;
  v: number;
}

/** Decimal year of the first observation. */
export function startYear(s: Pick<Series, 'start' | 'freq'>): number {
  const year = parseInt(s.start.slice(0, 4), 10);
  if (s.freq === 1) return year;
  if (s.freq === 4) return year + (parseInt(s.start.slice(6), 10) - 1) / 4;
  return year + (parseInt(s.start.slice(5, 7), 10) - 1) / 12;
}

/** Decimal year of observation i. */
export function timeAt(s: Series, i: number): number {
  return startYear(s) + i / s.freq;
}

/** Index of the observation covering decimal year t (may be out of range). */
export function indexAt(s: Series, t: number): number {
  return Math.floor((t - startYear(s)) * s.freq + 1e-6);
}

/** Value at decimal year t, or null if missing or out of range. */
export function valueAt(s: Series, t: number): number | null {
  const i = indexAt(s, t);
  return i >= 0 && i < s.values.length ? s.values[i] : null;
}

/** Decimal year just after the last observation. */
export function endYear(s: Series): number {
  return timeAt(s, s.values.length);
}

/** The observed (non-null) points, optionally restricted to [from, to). */
export function points(s: Series, from = -Infinity, to = Infinity): Point[] {
  const out: Point[] = [];
  s.values.forEach((v, i) => {
    const t = timeAt(s, i);
    if (v !== null && Number.isFinite(v) && t >= from - 1e-9 && t < to - 1e-9) out.push({ t, v });
  });
  return out;
}

/** Map each value, keeping nulls. */
export function mapSeries(s: Series, f: (v: number, i: number) => number | null): Series {
  return { ...s, values: s.values.map((v, i) => (v === null ? null : f(v, i))) };
}

/** Percent change over `lag` observations, e.g. lag 12 on monthly data gives the 12-month rate. */
export function percentChange(s: Series, lag: number): Series {
  return {
    ...s,
    values: s.values.map((v, i) => {
      const prev = i >= lag ? s.values[i - lag] : null;
      return v === null || prev === null || prev === 0 ? null : (v / prev - 1) * 100;
    }),
  };
}

/** Period-on-period growth at an annual rate, in percent (compounded). */
export function annualizedGrowth(s: Series): Series {
  return {
    ...s,
    values: s.values.map((v, i) => {
      const prev = i > 0 ? s.values[i - 1] : null;
      return v === null || prev === null || prev <= 0 || v <= 0 ? null : (Math.pow(v / prev, s.freq) - 1) * 100;
    }),
  };
}

/** Calendar-year averages of a sub-annual series; a year needs `minObs` observations. */
export function annualAverage(s: Series, minObs = s.freq === 12 ? 11 : s.freq): Series {
  if (s.freq === 1) return s;
  const first = Math.ceil(startYear(s) - 1e-9);
  const last = Math.floor(endYear(s) + 1e-9) - 1;
  const values: (number | null)[] = [];
  for (let y = first; y <= last; y++) {
    let sum = 0;
    let n = 0;
    for (let k = 0; k < s.freq; k++) {
      const v = valueAt(s, y + k / s.freq);
      if (v !== null) {
        sum += v;
        n++;
      }
    }
    values.push(n >= minObs ? sum / n : null);
  }
  return { start: String(first), freq: 1, values };
}

/** Quarterly averages of a monthly series (full quarters only, tolerating one missing month). */
export function quarterlyAverage(s: Series): Series {
  if (s.freq !== 12) return s;
  const t0 = Math.ceil(startYear(s) * 4 - 1e-6) / 4;
  const values: (number | null)[] = [];
  for (let t = t0; t + 0.25 <= endYear(s) + 1e-9; t += 0.25) {
    let sum = 0;
    let n = 0;
    for (let k = 0; k < 3; k++) {
      const v = valueAt(s, t + k / 12);
      if (v !== null) {
        sum += v;
        n++;
      }
    }
    values.push(n >= 2 ? sum / n : null);
  }
  const year = Math.floor(t0 + 1e-9);
  return { start: `${year}-Q${Math.round((t0 - year) * 4) + 1}`, freq: 4, values };
}

/**
 * Combine two series of the same frequency observation by observation, over
 * the dates both cover. Missing values on either side give null.
 */
export function combine(a: Series, b: Series, f: (x: number, y: number) => number | null): Series {
  if (a.freq !== b.freq) throw new Error('combine: frequencies differ');
  const t0 = Math.max(startYear(a), startYear(b));
  const t1 = Math.min(endYear(a), endYear(b));
  const n = Math.max(0, Math.round((t1 - t0) * a.freq));
  const values: (number | null)[] = [];
  for (let i = 0; i < n; i++) {
    const t = t0 + i / a.freq;
    const x = valueAt(a, t);
    const y = valueAt(b, t);
    values.push(x === null || y === null ? null : f(x, y));
  }
  return { start: labelFor(t0, a.freq), freq: a.freq, values };
}

/** The start label for decimal year t at a frequency. */
export function labelFor(t: number, freq: 1 | 4 | 12): string {
  const year = Math.floor(t + 1e-9);
  const k = Math.round((t - year) * freq);
  if (freq === 1) return String(year);
  if (freq === 4) return `${year}-Q${k + 1}`;
  return `${year}-${String(k + 1).padStart(2, '0')}`;
}

/** Human date for decimal year t: '2008', '2008 Q3' or 'Sep 2008'. */
export function formatDate(t: number, freq: 1 | 4 | 12): string {
  const year = Math.floor(t + 1e-6);
  const k = Math.round((t - year) * freq);
  if (freq === 1) return String(year);
  if (freq === 4) return `${year} Q${k + 1}`;
  return `${MONTHS[k] ?? 'Jan'} ${year}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Mean of the finite values in an array (NaN for none). */
export function mean(values: readonly (number | null)[]): number {
  let sum = 0;
  let n = 0;
  for (const v of values) {
    if (v !== null && Number.isFinite(v)) {
      sum += v;
      n++;
    }
  }
  return n ? sum / n : NaN;
}

export interface Fit {
  slope: number;
  intercept: number;
  r2: number;
  n: number;
}

/** Ordinary least squares of y on x. */
export function ols(xs: readonly number[], ys: readonly number[]): Fit {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return { slope: 0, intercept: n ? ys[0] : 0, r2: 0, n };
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
    syy += (ys[i] - my) ** 2;
  }
  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = my - slope * mx;
  const r2 = sxx > 0 && syy > 0 ? (sxy * sxy) / (sxx * syy) : 0;
  return { slope, intercept, r2, n };
}

/**
 * Multiple regression by least squares: solve (XᵀX)β = Xᵀy with Gaussian
 * elimination. Each row of `X` is one observation's regressors (include a 1
 * for an intercept). Returns the coefficients and the residuals.
 */
export function leastSquares(X: readonly (readonly number[])[], y: readonly number[]): { beta: number[]; residuals: number[] } {
  const k = X[0]?.length ?? 0;
  const A = Array.from({ length: k }, () => new Array<number>(k + 1).fill(0));
  for (let r = 0; r < X.length; r++) {
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) A[i][j] += X[r][i] * X[r][j];
      A[i][k] += X[r][i] * y[r];
    }
  }
  for (let c = 0; c < k; c++) {
    let p = c;
    for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    const d = A[c][c] || 1e-12;
    for (let r = 0; r < k; r++) {
      if (r === c) continue;
      const f = A[r][c] / d;
      for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j];
    }
  }
  const beta = A.map((row, i) => row[k] / (row[i] || 1e-12));
  const residuals = X.map((row, r) => y[r] - row.reduce((s, x, i) => s + x * beta[i], 0));
  return { beta, residuals };
}
