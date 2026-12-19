/**
 * Resident population of the United States at each census, 1790–2020.
 *
 * Source: US Census Bureau. 1910–2020 match the Bureau's table "Change in Resident Population of the
 * 50 States, the District of Columbia, and Puerto Rico: 1910 to 2020" to within a few dozen people
 * (that table carries later corrections to 1910–1940); 1790–1900 are the census totals as listed in
 * Wikipedia's "Demographic history of the United States". Both retrieved 2026-12-18. The early
 * censuses left out most Native Americans and counted enslaved people; the 1870 count is known to be low.
 */
export const US_CENSUS: readonly (readonly [number, number])[] = [
  [1790, 3929214], [1800, 5308483], [1810, 7239881], [1820, 9638453], [1830, 12866020], [1840, 17069453],
  [1850, 23191876], [1860, 31443321], [1870, 38558371], [1880, 50189209], [1890, 62979766], [1900, 76212168],
  [1910, 92228496], [1920, 106021537], [1930, 123202624], [1940, 132164569], [1950, 151325798], [1960, 179323175],
  [1970, 203211926], [1980, 226545805], [1990, 248709873], [2000, 281421906], [2010, 308745538], [2020, 331449281],
];
