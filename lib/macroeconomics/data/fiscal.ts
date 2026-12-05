/*
 * US federal deficits and debt.
 *
 * Source: US Office of Management and Budget, Historical Tables (as compiled by FRED). Fiscal years end
 * in June to 1976 and in September from 1977.
 * Retrieved 2026-12-05 through FRED (Federal Reserve Bank of St. Louis), using only series
 * that the agencies named below originate. Works of the US federal government are in the
 * public domain. Values are rounded for size; missing observations are null.
 *
 * Generated from the CSV endpoints https://fred.stlouisfed.org/graph/fredgraph.csv?id=<SERIES>.
 */
import type { Series } from '../series';

/** Federal surplus (+) or deficit (−) as a percent of GDP, fiscal years (Office of Management and Budget, Historical Tables, Table 1.2; FRED FYFSGDA188S). */
export const FEDERAL_SURPLUS_PCT_GDP_A: Series = { start: '1929', freq: 1, values: [0.7, 0.8, -0.6, -4.59, -4.55, -5.37, -3.78, -5.07, -2.36, -0.1, -3.05, -2.84, -3.82, -12.35, -26.86, -21.19, -20.86, -7, 1.61, 4.3, 0.21, -1.04, 1.76, -0.41, -1.67, -0.3, -0.7, 0.88, 0.72, -0.58, -2.46, 0.06, -0.59, -1.18, -0.75, -0.86, -0.19, -0.45, -1.01, -2.67, 0.32, -0.26, -1.98, -1.83, -1.05, -0.4, -3.16, -3.94, -2.58, -2.52, -1.55, -2.58, -2.46, -3.83, -5.72, -4.59, -4.89, -4.83, -3.08, -2.96, -2.71, -3.71, -4.37, -4.45, -3.72, -2.79, -2.15, -1.33, -0.26, 0.76, 1.3, 2.3, 1.21, -1.44, -3.3, -3.38, -2.44, -1.8, -1.11, -3.1, -9.76, -8.6, -8.33, -6.62, -4.03, -2.75, -2.4, -3.12, -3.39, -3.77, -4.57, -14.65, -11.67, -5.28, -6.09, -6.24, -5.75] };

/** Gross federal debt held by the public as a percent of GDP, fiscal years (Office of Management and Budget, Historical Tables, Table 7.1; FRED FYPUGDA188S). */
export const DEBT_HELD_BY_PUBLIC_PCT_GDP_A: Series = { start: '1939', freq: 1, values: [44.31, 41.59, 37.28, 40.86, 62.93, 82.34, 103.15, 106.31, 89.86, 78.81, 78.65, 73.04, 61.77, 58.47, 56.11, 57.48, 53.26, 49.45, 46.26, 47.03, 44.99, 43.66, 42.4, 41.06, 39.85, 37.52, 35.13, 32.42, 31, 30.78, 27.33, 26.39, 26.01, 25.21, 23.92, 22.24, 23.43, 25.48, 26.38, 25.82, 24.37, 24.92, 24.61, 27.65, 31.3, 32.37, 34.74, 38.01, 38.92, 39.18, 38.83, 40.44, 43.67, 46.01, 47.36, 47.11, 47.18, 46.25, 43.98, 41.06, 37.72, 33.26, 31.37, 32.39, 34.16, 35.16, 35.22, 34.95, 34.79, 39.29, 52.11, 59.93, 64.93, 69.41, 70.98, 72.58, 71.7, 75.34, 74.78, 76.25, 78, 98.32, 93.84, 93.07, 94.28, 95.96, 97.75] };

