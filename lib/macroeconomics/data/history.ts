/*
 * Hand-entered historical tables, each copied from a cited publication.
 */

/**
 * US business cycle peaks and troughs since 1920, from the NBER Business
 * Cycle Dating Committee (https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions,
 * last updated 14 March 2023, retrieved 2026-12-05; "permission to copy is
 * granted, provided attribution of source is given"). Months are
 * 'YYYY-MM'; quarters are the NBER's own quarterly turning points. A
 * recession runs from the month after the peak to the trough.
 */
export const NBER_RECESSIONS = [
  { peak: '1920-01', trough: '1921-07', peakQ: '1920-Q1', troughQ: '1921-Q3' },
  { peak: '1923-05', trough: '1924-07', peakQ: '1923-Q2', troughQ: '1924-Q3' },
  { peak: '1926-10', trough: '1927-11', peakQ: '1926-Q3', troughQ: '1927-Q4' },
  { peak: '1929-08', trough: '1933-03', peakQ: '1929-Q3', troughQ: '1933-Q1' },
  { peak: '1937-05', trough: '1938-06', peakQ: '1937-Q2', troughQ: '1938-Q2' },
  { peak: '1945-02', trough: '1945-10', peakQ: '1945-Q1', troughQ: '1945-Q4' },
  { peak: '1948-11', trough: '1949-10', peakQ: '1948-Q4', troughQ: '1949-Q4' },
  { peak: '1953-07', trough: '1954-05', peakQ: '1953-Q2', troughQ: '1954-Q2' },
  { peak: '1957-08', trough: '1958-04', peakQ: '1957-Q3', troughQ: '1958-Q2' },
  { peak: '1960-04', trough: '1961-02', peakQ: '1960-Q2', troughQ: '1961-Q1' },
  { peak: '1969-12', trough: '1970-11', peakQ: '1969-Q4', troughQ: '1970-Q4' },
  { peak: '1973-11', trough: '1975-03', peakQ: '1973-Q4', troughQ: '1975-Q1' },
  { peak: '1980-01', trough: '1980-07', peakQ: '1980-Q1', troughQ: '1980-Q3' },
  { peak: '1981-07', trough: '1982-11', peakQ: '1981-Q3', troughQ: '1982-Q4' },
  { peak: '1990-07', trough: '1991-03', peakQ: '1990-Q3', troughQ: '1991-Q1' },
  { peak: '2001-03', trough: '2001-11', peakQ: '2001-Q1', troughQ: '2001-Q4' },
  { peak: '2007-12', trough: '2009-06', peakQ: '2007-Q4', troughQ: '2009-Q2' },
  { peak: '2020-02', trough: '2020-04', peakQ: '2019-Q4', troughQ: '2020-Q2' },
] as const;

/**
 * US unemployment rate, percent of the civilian labour force, 1929–1940:
 * Stanley Lebergott's annual estimates (Manpower in Economic Growth, 1964),
 * which count workers on emergency relief jobs as unemployed, and Michael
 * Darby's revision ("Three-and-a-Half Million U.S. Employees Have Been
 * Mislaid", Journal of Political Economy, 1976), which counts them as
 * employed. Both as tabulated in Robert A. Margo, "Employment and
 * Unemployment in the 1930s", Journal of Economic Perspectives 7(2), 1993,
 * Table 1.
 */
export const DEPRESSION_UNEMPLOYMENT = {
  firstYear: 1929,
  lebergott: [3.2, 8.7, 15.9, 23.6, 24.9, 21.7, 20.1, 16.9, 14.3, 19.0, 17.2, 14.6],
  darby: [3.2, 8.7, 15.3, 22.9, 20.6, 16.0, 14.2, 9.9, 9.1, 12.5, 11.3, 9.5],
} as const;

/**
 * Peak months of some of history's worst hyperinflations, from Steve H.
 * Hanke and Nicholas Krus, "World Hyperinflations", Cato Working Paper
 * No. 8 (August 2012), published in the Routledge Handbook of Major Events
 * in Economic History (2013), Table 1. Monthly and daily rates are the
 * highest month's; the price index is the one the authors used.
 */
export const HYPERINFLATIONS = [
  { country: 'Hungary', start: 'Aug 1945', end: 'Jul 1946', peak: 'Jul 1946', peakMonthlyPercent: 4.19e16, dailyPercent: 207, doubling: '15.0 hours', currency: 'pengő', index: 'consumer prices' },
  { country: 'Zimbabwe', start: 'Mar 2007', end: 'mid-Nov 2008', peak: 'mid-Nov 2008', peakMonthlyPercent: 7.96e10, dailyPercent: 98.0, doubling: '24.7 hours', currency: 'dollar', index: 'implied exchange rate' },
  { country: 'Yugoslavia', start: 'Apr 1992', end: 'Jan 1994', peak: 'Jan 1994', peakMonthlyPercent: 3.13e8, dailyPercent: 64.6, doubling: '1.41 days', currency: 'dinar', index: 'consumer prices' },
  { country: 'Germany', start: 'Aug 1922', end: 'Dec 1923', peak: 'Oct 1923', peakMonthlyPercent: 29500, dailyPercent: 20.9, doubling: '3.70 days', currency: 'papiermark', index: 'wholesale prices' },
  { country: 'Greece', start: 'May 1941', end: 'Dec 1945', peak: 'Oct 1944', peakMonthlyPercent: 13800, dailyPercent: 17.9, doubling: '4.27 days', currency: 'drachma', index: 'exchange rate (gold sovereign)' },
  { country: 'China', start: 'Oct 1947', end: 'mid-May 1949', peak: 'Apr 1949', peakMonthlyPercent: 5070, dailyPercent: 14.1, doubling: '5.34 days', currency: 'yuan', index: 'wholesale prices, Shanghai' },
  { country: 'Poland', start: 'Jan 1923', end: 'Jan 1924', peak: 'Oct 1923', peakMonthlyPercent: 275, dailyPercent: 4.5, doubling: '16.0 days', currency: 'marka', index: 'wholesale prices' },
  { country: 'Bolivia', start: 'Apr 1984', end: 'Sep 1985', peak: 'Feb 1985', peakMonthlyPercent: 183, dailyPercent: 3.53, doubling: '20.3 days', currency: 'boliviano', index: 'consumer prices' },
  { country: 'Austria', start: 'Oct 1921', end: 'Sep 1922', peak: 'Aug 1922', peakMonthlyPercent: 129, dailyPercent: 2.8, doubling: '25.5 days', currency: 'crown', index: 'consumer prices' },
] as const;
