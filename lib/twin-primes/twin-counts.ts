/**
 * Published twin prime counts π₂(10ⁿ): the number of pairs (p, p + 2) of primes with p < 10ⁿ.
 *
 * Source: OEIS A007508, “Number of twin prime pairs below 10^n”, retrieved 8 December 2026
 * (https://oeis.org/A007508; OEIS content is licensed CC BY-SA 4.0). The entry credits Richard
 * Brent (1975), Jörg Richstein and Thomas R. Nicely (to 10^14, 1995–2001), Xavier Gourdon and Pascal
 * Sebah, and Tomás Oliveira e Silva’s tables of π₂(x). The term for 10^19 was corrected in the
 * entry in 2026. Every count up to 10^8 is recomputed by the sieve in the tests.
 * All fit exactly in a JavaScript number (the largest is below 2^53).
 */
export interface TwinCount {
  exponent: number;
  count: number;
}

export const TWIN_COUNTS: readonly TwinCount[] = [
  2, 8, 35, 205, 1224, 8169, 58980, 440312, 3424506, 27412679, 224376048, 1870585220, 15834664872,
  135780321665, 1177209242304, 10304195697298, 90948839353159, 808675888577436, 7237518093734545,
].map((count, i) => ({ exponent: i + 1, count }));

/** The largest power of 10 whose count the browser recomputes (10^8 takes a few seconds). */
export const RECOMPUTABLE_EXPONENT = 8;
