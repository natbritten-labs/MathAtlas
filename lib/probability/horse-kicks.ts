/**
 * Deaths from horse kicks in the Prussian army, 1875–1894, by army corps and year.
 *
 * Source: Ladislaus von Bortkiewicz, Das Gesetz der kleinen Zahlen (Leipzig: Teubner, 1898),
 * compiled from the Preussische Statistik. Transcribed from the table on Peter M. Lee's history
 * of statistics pages, University of York (www.york.ac.uk/depts/maths/histstat/bortkiewicz.htm),
 * retrieved 18 December 2026. Nineteenth-century official statistics, in the public domain.
 *
 * Bortkiewicz compared the counts with a Poisson distribution twice: for all 14 corps
 * (280 corps-years) and for the 10 corps left after removing the Guard and corps I, VI and XI,
 * which were organised differently (200 corps-years). The tests recompute both of his tables.
 */
export const HORSE_KICK_YEARS = Array.from({ length: 20 }, (_, i) => 1875 + i);

export const HORSE_KICKS: readonly { corps: string; deaths: readonly number[] }[] = [
  { corps: 'G', deaths: [0, 2, 2, 1, 0, 0, 1, 1, 0, 3, 0, 2, 1, 0, 0, 1, 0, 1, 0, 1] },
  { corps: 'I', deaths: [0, 0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 1, 1, 1, 0, 2, 0, 3, 1, 0] },
  { corps: 'II', deaths: [0, 0, 0, 2, 0, 2, 0, 0, 1, 1, 0, 0, 2, 1, 1, 0, 0, 2, 0, 0] },
  { corps: 'III', deaths: [0, 0, 0, 1, 1, 1, 2, 0, 2, 0, 0, 0, 1, 0, 1, 2, 1, 0, 0, 0] },
  { corps: 'IV', deaths: [0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0] },
  { corps: 'V', deaths: [0, 0, 0, 0, 2, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0] },
  { corps: 'VI', deaths: [0, 0, 1, 0, 2, 0, 0, 1, 2, 0, 1, 1, 3, 1, 1, 1, 0, 3, 0, 0] },
  { corps: 'VII', deaths: [1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 2, 0, 0, 2, 1, 0, 2, 0] },
  { corps: 'VIII', deaths: [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1] },
  { corps: 'IX', deaths: [0, 0, 0, 0, 0, 2, 1, 1, 1, 0, 2, 1, 1, 0, 1, 2, 0, 1, 0, 0] },
  { corps: 'X', deaths: [0, 0, 1, 1, 0, 1, 0, 2, 0, 2, 0, 0, 0, 0, 2, 1, 3, 0, 1, 1] },
  { corps: 'XI', deaths: [0, 0, 0, 0, 2, 4, 0, 1, 3, 0, 1, 1, 1, 1, 2, 1, 3, 1, 3, 1] },
  { corps: 'XIV', deaths: [1, 1, 2, 1, 1, 3, 0, 4, 0, 1, 0, 3, 2, 1, 0, 2, 1, 1, 0, 0] },
  { corps: 'XV', deaths: [0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 2, 2, 0, 0, 0, 0] },
];

/** The corps Bortkiewicz left out of his second comparison. */
export const EXCLUDED_CORPS: readonly string[] = ['G', 'I', 'VI', 'XI'];

/** His printed tables: corps-years with 0, 1, 2, 3, 4 deaths. */
export const BORTKIEWICZ_ALL = [144, 91, 32, 11, 2] as const;
export const BORTKIEWICZ_TEN = [109, 65, 22, 3, 1] as const;
