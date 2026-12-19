/**
 * Number of earthquakes of at least each magnitude, worldwide, from 1 January 2000 to 1 January 2025.
 *
 * Source: US Geological Survey earthquake catalogue (ANSS ComCat), count queries of the form
 *   https://earthquake.usgs.gov/fdsnws/event/1/count?starttime=2000-01-01&endtime=2025-01-01
 *     &minmagnitude=5&eventtype=earthquake
 * Retrieved 2026-12-18. Public domain. The catalogue is revised from time to time, so a later query
 * may differ by a few events.
 */
export const EARTHQUAKE_YEARS = 25;

/** [magnitude M, events of magnitude M or more]. */
export const EARTHQUAKE_COUNTS: readonly (readonly [number, number])[] = [
  [5, 44332], [5.5, 12332], [6, 3729], [6.5, 1141], [7, 371], [7.5, 132], [8, 27], [8.5, 5], [9, 2],
];
