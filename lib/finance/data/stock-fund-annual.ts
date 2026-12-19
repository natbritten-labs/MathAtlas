/*
 * Total return by calendar year of the C Fund of the Thrift Savings Plan, a US government fund that
 * holds the large companies of the S&P 500, in percent, after its very small costs.
 *
 * Source: Federal Retirement Thrift Investment Board. 1989–2003 from its published history of fund
 * returns (tsp.gov, kept by the National Archives' 2004 web harvest at webharvest.gov); 2004–2022
 * computed from its daily share prices (stock-fund-daily.ts). Public domain. The figures for
 * 2023–2025 are from the Board's fund fact sheet as printed in the US Postal Service's Postal
 * Bulletin 22712 (2026), which also matches this table for 2016–2022. Retrieved 2026-12-18.
 */
export const STOCK_FUND_ANNUAL: readonly (readonly [number, number])[] = [
  [1989, 31.03], [1990, -3.15], [1991, 30.77], [1992, 7.7], [1993, 10.13], [1994, 1.33], [1995, 37.41], [1996, 22.85],
  [1997, 33.17], [1998, 28.44], [1999, 20.95], [2000, -9.14], [2001, -11.94], [2002, -22.05], [2003, 28.54], [2004, 10.82],
  [2005, 4.96], [2006, 15.79], [2007, 5.54], [2008, -36.99], [2009, 26.68], [2010, 15.06], [2011, 2.11], [2012, 16.07],
  [2013, 32.45], [2014, 13.78], [2015, 1.46], [2016, 12.01], [2017, 21.82], [2018, -4.41], [2019, 31.45], [2020, 18.31],
  [2021, 28.68], [2022, -18.13], [2023, 26.25], [2024, 24.96], [2025, 17.85],
];
