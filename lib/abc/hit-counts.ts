/**
 * How many abc hits there are below each power of ten, from the complete enumeration up to 10^18.
 *
 * Source: Reken mee met ABC / ABC@Home, “Synthese resultaten” (rekenmeemetabc.nl, ?item=h_stats),
 * as tabulated in the Wikipedia article “abc conjecture”, section “Computational results”
 * (retrieved 8 December 2026). All 17 rows were checked on 8 December 2026 against the primary
 * table in the Internet Archive copy of 11 March 2016:
 * http://web.archive.org/web/20160311110515/http://rekenmeemetabc.nl/?item=h_stats. Bart de Smit’s page on the project confirms the totals: the
 * volunteer network finished the complete list of all 14,482,065 triples with c < 10^18 in 2011,
 * and the 418 triples with c < 10^5 (Willem Jan Palenstijn’s Leiden PhD thesis, chapter 7,
 * describes the algorithm). Counts are mathematical facts.
 *
 * Row k counts the coprime triples a + b = c with c < 10^k and quality above each threshold.
 * __tests__/abc/hits.test.ts recomputes the rows for 10^2, 10^3, 10^4 and 10^5 from scratch.
 */

export const QUALITY_THRESHOLDS = [1, 1.05, 1.1, 1.2, 1.3, 1.4] as const;

export interface HitCountRow {
  /** Counts the triples with c < 10^exponent. */
  exponent: number;
  /** One count per entry of QUALITY_THRESHOLDS. */
  counts: readonly [number, number, number, number, number, number];
}

export const HIT_COUNTS: readonly HitCountRow[] = [
  { exponent: 2, counts: [6, 4, 4, 2, 0, 0] },
  { exponent: 3, counts: [31, 17, 14, 8, 3, 1] },
  { exponent: 4, counts: [120, 74, 50, 22, 8, 3] },
  { exponent: 5, counts: [418, 240, 152, 51, 13, 6] },
  { exponent: 6, counts: [1268, 667, 379, 102, 29, 11] },
  { exponent: 7, counts: [3499, 1669, 856, 210, 60, 17] },
  { exponent: 8, counts: [8987, 3869, 1801, 384, 98, 25] },
  { exponent: 9, counts: [22316, 8742, 3693, 706, 144, 34] },
  { exponent: 10, counts: [51677, 18233, 7035, 1159, 218, 51] },
  { exponent: 11, counts: [116978, 37612, 13266, 1947, 327, 64] },
  { exponent: 12, counts: [252856, 73714, 23773, 3028, 455, 74] },
  { exponent: 13, counts: [528275, 139762, 41438, 4519, 599, 84] },
  { exponent: 14, counts: [1075319, 258168, 70047, 6665, 769, 98] },
  { exponent: 15, counts: [2131671, 463446, 115041, 9497, 998, 112] },
  { exponent: 16, counts: [4119410, 812499, 184727, 13118, 1232, 126] },
  { exponent: 17, counts: [7801334, 1396909, 290965, 17890, 1530, 143] },
  { exponent: 18, counts: [14482065, 2352105, 449194, 24013, 1843, 160] },
];

