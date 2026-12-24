/**
 * Populations the Council of the European Union uses when it votes by qualified majority.
 *  - 2026: Council Decision (EU, Euratom) 2025/2427 of 17 November 2025, applying from 1 January 2026.
 *  - 2027: Council Decision (EU, Euratom) 2026/2607 of 23 November 2026, applying from 1 January 2027.
 * Source: EUR-Lex and Council document ST 14916/26, retrieved 23 December 2026. © European Union; reuse is
 * authorised with acknowledgement of the source (Commission Decision 2011/833/EU).
 */
export const COUNCIL: readonly (readonly [country: string, in2026: number, in2027: number])[] = [
  ['Germany', 83502300, 83415684],
  ['France', 68635943, 69112309],
  ['Italy', 59635202, 59762989],
  ['Spain', 49093546, 49596376],
  ['Poland', 37475594, 37289701],
  ['Romania', 19036031, 19041322],
  ['Netherlands', 18191086, 18277969],
  ['Belgium', 11900123, 11955308],
  ['Czechia', 10921096, 10931023],
  ['Portugal', 10749635, 11424031],
  ['Sweden', 10583000, 10586000],
  ['Greece', 10409547, 10366586],
  ['Hungary', 9539502, 9488428],
  ['Austria', 9180000, 9197500],
  ['Bulgaria', 6437360, 6423207],
  ['Denmark', 5985790, 6016030],
  ['Finland', 5626971, 5632881],
  ['Slovakia', 5456246, 5441257],
  ['Ireland', 5440278, 5511056],
  ['Croatia', 3874350, 3876002],
  ['Lithuania', 2890664, 2887592],
  ['Slovenia', 2130850, 2135107],
  ['Latvia', 1860565, 1845096],
  ['Estonia', 1369995, 1360745],
  ['Cyprus', 982966, 997361],
  ['Luxembourg', 680084, 689189],
  ['Malta', 574250, 588254],
];

/** Totals printed in the two decisions, to check the table against. */
export const COUNCIL_TOTALS = { 2026: 452162974, 2027: 453849003 } as const;
