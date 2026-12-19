/**
 * Work functions of metals in electronvolts: the least energy needed to pull an electron out of
 * the surface. From the table in the Wikipedia article "Work function" (retrieved 2026-12-18, text
 * available under CC BY-SA 4.0), which cites the CRC Handbook of Chemistry and Physics (2008),
 * p. 12-124. Real surfaces vary with crystal face and cleanliness; where the table gives a range
 * we use its lower end. Sodium is the exception: that table's 2.75 eV disagrees with the handbook's own
 * 2.36 eV, as quoted by HyperPhysics ("Work Functions for Photoelectric Effect"), and the handbook's
 * value is used here.
 */

export interface WorkFunction {
  metal: string;
  /** eV */
  phi: number;
}

export const WORK_FUNCTIONS: readonly WorkFunction[] = [
  { metal: 'Caesium', phi: 1.95 },
  { metal: 'Potassium', phi: 2.29 },
  { metal: 'Sodium', phi: 2.36 },
  { metal: 'Zinc', phi: 3.63 },
  { metal: 'Silver', phi: 4.26 },
  { metal: 'Copper', phi: 4.53 },
  { metal: 'Platinum', phi: 5.12 },
];
