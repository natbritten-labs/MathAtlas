/**
 * Winning times in the Olympic 100 metres finals, in seconds: men 1900–2024, women 1928–2024.
 *
 * Source: the results in Wikipedia's "Athletics at the … Summer Olympics – Men's/Women's 100 metres"
 * articles, retrieved 2026-12-18. Times to 1964 were officially hand-timed, to a tenth of a second;
 * from 1968 they are electronic. Where an article lists both, the official hand time is used, as in the
 * study below (women 1952: 11.5; women 1960: 11.0, confirmed by World Athletics). The women's 2000
 * title was vacated after Marion Jones admitted doping; her 10.75 is kept only because the study had it.
 *
 * Study: A. J. Tatem, C. A. Guerra, P. M. Atkinson and S. I. Hay, "Momentous sprint at the 2156
 * Olympics?", Nature 431 (2004), p. 525, which fitted straight lines to the winners up to 2004.
 */
export const MEN_100M: readonly (readonly [number, number])[] = [
  [1900, 11.0], [1904, 11.0], [1908, 10.8], [1912, 10.8], [1920, 10.8], [1924, 10.6], [1928, 10.8], [1932, 10.3],
  [1936, 10.3], [1948, 10.3], [1952, 10.4], [1956, 10.5], [1960, 10.2], [1964, 10.0], [1968, 9.95], [1972, 10.14],
  [1976, 10.06], [1980, 10.25], [1984, 9.99], [1988, 9.92], [1992, 9.96], [1996, 9.84], [2000, 9.87], [2004, 9.85],
  [2008, 9.69], [2012, 9.63], [2016, 9.81], [2020, 9.8], [2024, 9.784],
];

export const WOMEN_100M: readonly (readonly [number, number])[] = [
  [1928, 12.2], [1932, 11.9], [1936, 11.5], [1948, 11.9], [1952, 11.5], [1956, 11.5], [1960, 11.0], [1964, 11.4],
  [1968, 11.08], [1972, 11.07], [1976, 11.08], [1980, 11.06], [1984, 10.97], [1988, 10.54], [1992, 10.82],
  [1996, 10.94], [2000, 10.75], [2004, 10.93], [2008, 10.78], [2012, 10.75], [2016, 10.71], [2020, 10.61], [2024, 10.72],
];
