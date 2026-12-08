/**
 * Narrow admissible tuples: published data.
 *
 * H(k) is the smallest diameter (largest minus smallest element) of an admissible k-tuple.
 * Source: OEIS A008407, b-file for k = 1..342, retrieved 8 December 2026 (https://oeis.org/A008407;
 * CC BY-SA 4.0). The values were computed by Thomas J. Engelsma (“k-tuple permissible patterns”)
 * and are proved minimal for k ≤ 342; Polymath8b cites Clark and Jarvis for H(50) = 246.
 */
export const NARROWEST_WIDTHS: readonly number[] = [
  0, 2, 6, 8, 12, 16, 20, 26, 30, 32, 36, 42, 48, 50, 56, 60, 66, 70, 76, 80,
  84, 90, 94, 100, 110, 114, 120, 126, 130, 136, 140, 146, 152, 156, 158, 162, 168, 176, 182, 186,
  188, 196, 200, 210, 212, 216, 226, 236, 240, 246, 252, 254, 264, 270, 272, 278, 282, 288, 300, 304,
  310, 320, 324, 330, 336, 342, 350, 356, 366, 370, 378, 384, 390, 392, 398, 410, 420, 422, 426, 432,
  438, 446, 450, 452, 462, 470, 476, 482, 486, 494, 504, 506, 512, 516, 518, 530, 536, 546, 552, 558,
  572, 576, 578, 590, 600, 602, 606, 612, 616, 628, 634, 640, 646, 654, 656, 662, 672, 680, 686, 692,
  702, 708, 714, 722, 732, 740, 746, 750, 760, 768, 774, 780, 784, 794, 804, 808, 812, 816, 818, 828,
  840, 842, 848, 856, 864, 872, 878, 882, 892, 902, 908, 912, 926, 930, 934, 946, 952, 960, 970, 974,
  986, 990, 998, 1002, 1012, 1022, 1026, 1032, 1036, 1044, 1050, 1058, 1066, 1070, 1074, 1082, 1086, 1104, 1110, 1120,
  1124, 1130, 1142, 1146, 1150, 1162, 1168, 1176, 1182, 1188, 1194, 1200, 1204, 1210, 1218, 1230, 1238, 1258, 1262, 1266,
  1274, 1280, 1290, 1302, 1308, 1316, 1320, 1328, 1332, 1338, 1344, 1350, 1352, 1358, 1364, 1370, 1374, 1380, 1386, 1392,
  1404, 1412, 1416, 1432, 1440, 1448, 1456, 1462, 1470, 1476, 1482, 1486, 1494, 1508, 1512, 1522, 1530, 1536, 1552, 1560,
  1564, 1570, 1580, 1590, 1596, 1604, 1610, 1620, 1630, 1636, 1644, 1650, 1656, 1666, 1672, 1680, 1686, 1692, 1700, 1706,
  1716, 1720, 1728, 1736, 1746, 1752, 1760, 1764, 1772, 1782, 1790, 1796, 1802, 1812, 1822, 1826, 1836, 1842, 1848, 1854,
  1862, 1870, 1876, 1882, 1890, 1894, 1900, 1914, 1920, 1926, 1932, 1940, 1944, 1962, 1966, 1980, 1986, 1992, 2000, 2010,
  2016, 2022, 2026, 2034, 2046, 2050, 2060, 2064, 2072, 2076, 2086, 2100, 2102, 2108, 2124, 2132, 2136, 2144, 2148, 2154,
  2166, 2174, 2178, 2190, 2200, 2204, 2210, 2220, 2226, 2230, 2244, 2252, 2256, 2262, 2266, 2270, 2286, 2298, 2300, 2310,
  2322, 2328,
];

/** H(k), the narrowest width of an admissible k-tuple, for 1 ≤ k ≤ 342. */
export function narrowestWidth(k: number): number | undefined {
  return Number.isInteger(k) && k >= 1 ? NARROWEST_WIDTHS[k - 1] : undefined;
}

export interface NamedTuple {
  id: string;
  label: string;
  /** The tuple, starting at 0. */
  tuple: readonly number[];
  source: string;
}

/**
 * Tuples printed in the papers. Each is re-checked for admissibility in the tests.
 *  - Polymath8b, “Variants of the Selberg sieve, and bounded intervals containing many primes”,
 *    Research in the Mathematical Sciences 1 (2014), Figure 1 (arXiv 1407.4897, read 8 December 2026).
 *  - J. Stadlmann’s 240 uses an admissible 49-tuple (arXiv 2608.31126, 31 August 2026); the paper’s
 *    tuple is not reproduced here.
 *  - Charton, Hong, Lau, Ono, Remy, Siu, Swaminathan, Thorner and Xie, “A new bound for small gaps
 *    between primes”, preliminary draft of 3 September 2026, Section 12 (primegaps.axiommath.ai/bgp212.pdf).
 *  - OpenAI, “Improved short gaps between primes”, dated 30 August 2026, equation (1.3)
 *    (cdn.openai.com/pdf/51126fac-1b68-4128-9666-c908bcc16033/short_gaps.pdf).
 */
export const NAMED_TUPLES: readonly NamedTuple[] = [
  {
    id: 'polymath-246',
    label: 'Polymath8b, k = 50, width 246',
    tuple: [
      0, 4, 6, 16, 30, 34, 36, 46, 48, 58, 60, 64, 70, 78, 84, 88, 90, 94, 100, 106, 108, 114, 118, 126, 130, 136,
      144, 148, 150, 156, 160, 168, 174, 178, 184, 190, 196, 198, 204, 210, 214, 216, 220, 226, 228, 234, 238, 240,
      244, 246,
    ],
    source: 'Polymath8b (2014), Figure 1',
  },
  {
    id: 'axiom-212',
    label: 'Charton et al., k = 45, width 212 (claimed, 2026)',
    tuple: [
      0, 2, 12, 14, 24, 26, 30, 36, 44, 50, 54, 56, 60, 66, 72, 74, 80, 84, 92, 96, 102, 110, 114, 116, 122, 126, 134,
      140, 144, 150, 156, 162, 164, 170, 176, 180, 182, 186, 192, 194, 200, 204, 206, 210, 212,
    ],
    source: 'Charton et al., draft of 3 September 2026, Lemma 12.1',
  },
  {
    id: 'openai-186',
    label: 'OpenAI, k = 40, width 186 (claimed, 2026)',
    tuple: [
      0, 2, 6, 12, 20, 26, 30, 32, 36, 42, 48, 50, 56, 60, 68, 72, 78, 86, 90, 92, 98, 102, 110, 116, 120, 126, 132,
      138, 140, 146, 152, 156, 158, 162, 168, 170, 176, 180, 182, 186,
    ],
    source: 'OpenAI, paper dated 30 August 2026, (1.3)',
  },
];
