/**
 * Length of day, sunrise to sunset, in 2026 for four cities: the 1st and 15th of every month and the
 * two solstices. The US Naval Observatory computes rise and set times to the minute; each entry here is
 * the difference of the two, so it can be a minute out either way.
 *
 * Source: USNO Astronomical Applications Department, https://aa.usno.navy.mil/api/rstt/oneday
 *   (date, coords and standard-time offset as parameters). Retrieved 2026-12-18. A work of the US
 * federal government, in the public domain.
 */
export interface DaylightSeries {
  id: string;
  name: string;
  /** Degrees, north positive. */
  latitude: number;
  /** [day of the year, minutes of daylight]. */
  minutes: readonly (readonly [number, number])[];
}

export const DAYLIGHT_2026: readonly DaylightSeries[] = [
  {
    id: 'boston',
    name: 'Boston, Massachusetts',
    latitude: 42.36,
    minutes: [
      [1, 549], [15, 566], [32, 600], [46, 636], [60, 675], [74, 715], [91, 763], [105, 803], [121, 845],
      [135, 876], [152, 905], [166, 916], [172, 917], [182, 914], [196, 898], [213, 867], [227, 833], [244, 788],
      [258, 750], [274, 705], [288, 665], [305, 619], [319, 587], [335, 559], [349, 546], [355, 545],
    ],
  },
  {
    id: 'quito',
    name: 'Quito, Ecuador',
    latitude: -0.18,
    minutes: [
      [1, 729], [15, 728], [32, 727], [46, 728], [60, 727], [74, 727], [91, 727], [105, 726], [121, 726],
      [135, 726], [152, 727], [166, 727], [172, 727], [182, 727], [196, 726], [213, 726], [227, 727], [244, 726],
      [258, 726], [274, 727], [288, 727], [305, 727], [319, 727], [335, 728], [349, 728], [355, 728],
    ],
  },
  {
    id: 'anchorage',
    name: 'Anchorage, Alaska',
    latitude: 61.22,
    minutes: [
      [1, 339], [15, 386], [32, 469], [46, 546], [60, 626], [74, 706], [91, 804], [105, 885], [121, 975],
      [135, 1050], [152, 1126], [166, 1159], [172, 1163], [182, 1151], [196, 1106], [213, 1024], [227, 948], [244, 853],
      [258, 774], [274, 683], [288, 604], [305, 509], [319, 435], [335, 365], [349, 331], [355, 327],
    ],
  },
  {
    id: 'punta-arenas',
    name: 'Punta Arenas, Chile',
    latitude: -53.16,
    minutes: [
      [1, 1010], [15, 981], [32, 925], [46, 870], [60, 811], [74, 752], [91, 680], [105, 623], [121, 562],
      [135, 515], [152, 471], [166, 454], [172, 451], [182, 457], [196, 481], [213, 529], [227, 577], [244, 644],
      [258, 701], [274, 767], [288, 826], [305, 895], [319, 947], [335, 994], [349, 1016], [355, 1018],
    ],
  },
];
