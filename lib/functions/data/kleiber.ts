/**
 * Max Kleiber's 1932 table of basal metabolism: mean body weight in kilograms and heat produced per
 * day in Calories (kcal) for 13 groups of animals.
 *
 * Source: M. Kleiber, "Body size and metabolism", Hilgardia 6(11), January 1932, pp. 315–353, Table 1
 * (doi:10.3733/hilg.v06n11p315), read from a scan on 2026-12-18. His table also lists heat per unit of
 * W^0.74, kept in the last column so that a test can check every row against the original's arithmetic.
 */
export interface KleiberRow {
  animal: string;
  kg: number;
  kcalPerDay: number;
  /** Kleiber's own column: Calories per day divided by W^0.74. */
  perW074: number;
}

export const KLEIBER_1932: readonly KleiberRow[] = [
  { animal: 'Steer (heavier)', kg: 679, kcalPerDay: 8274, perW074: 66.3 },
  { animal: 'Steer (lighter)', kg: 342, kcalPerDay: 6255, perW074: 83.5 },
  { animal: 'Cow', kg: 388, kcalPerDay: 6421, perW074: 77.9 },
  { animal: 'Man', kg: 64.1, kcalPerDay: 1632, perW074: 75.1 },
  { animal: 'Woman', kg: 56.5, kcalPerDay: 1349, perW074: 68.2 },
  { animal: 'Sheep', kg: 45.6, kcalPerDay: 1219.9, perW074: 72.1 },
  { animal: 'Male dog', kg: 15.5, kcalPerDay: 525, perW074: 69.1 },
  { animal: 'Female dog', kg: 11.6, kcalPerDay: 443, perW074: 72.2 },
  { animal: 'Hen', kg: 1.96, kcalPerDay: 106, perW074: 64.2 },
  { animal: 'Pigeon', kg: 0.3, kcalPerDay: 30.8, perW074: 75.0 },
  { animal: 'Male rat', kg: 0.226, kcalPerDay: 25.5, perW074: 76.6 },
  { animal: 'Female rat', kg: 0.173, kcalPerDay: 20.2, perW074: 74.0 },
  { animal: 'Ring dove', kg: 0.15, kcalPerDay: 19.5, perW074: 79.4 },
];
