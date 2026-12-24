/**
 * Alpha emitters whose nuclei have even numbers of protons and of neutrons, so that the alpha
 * particle leaves with no angular momentum and the simplest tunnelling model applies.
 *
 * Source: IAEA Nuclear Data Section, LiveChart of Nuclides data API (nds.iaea.org/relnsd/v1/data,
 * ground states), which serves evaluated half-lives from ENSDF and decay energies from the 2020
 * Atomic Mass Evaluation (M. Wang et al., Chinese Physics C 45, 030003, 2021). Retrieved 23 December
 * 2026. The IAEA's terms of use could not be read automatically and have not been
 * checked; the values quoted are measured facts, given with their citation.
 */
export interface AlphaEmitter {
  symbol: string;
  /** Protons and nucleons in the nucleus that decays. */
  Z: number;
  A: number;
  /** Energy set free, MeV. */
  Q: number;
  /** Half-life by all decays, seconds. */
  halfLife: number;
  /** Share of decays that give an alpha particle. */
  alphaShare: number;
}

export const ALPHA_EMITTERS: AlphaEmitter[] = [
  { symbol: 'Nd', Z: 60, A: 144, Q: 1.9013, halfLife: 7.227e+22, alphaShare: 1 },
  { symbol: 'Sm', Z: 62, A: 146, Q: 2.5288, halfLife: 2.146e+15, alphaShare: 1 },
  { symbol: 'Gd', Z: 64, A: 148, Q: 3.2713, halfLife: 2.244e+09, alphaShare: 1 },
  { symbol: 'Po', Z: 84, A: 208, Q: 5.2157, halfLife: 9.145e+07, alphaShare: 0.99996 },
  { symbol: 'Po', Z: 84, A: 210, Q: 5.4075, halfLife: 1.196e+07, alphaShare: 1 },
  { symbol: 'Po', Z: 84, A: 212, Q: 8.9542, halfLife: 2.943e-07, alphaShare: 1 },
  { symbol: 'Po', Z: 84, A: 214, Q: 7.8335, halfLife: 0.0001635, alphaShare: 1 },
  { symbol: 'Po', Z: 84, A: 218, Q: 6.1148, halfLife: 185.8, alphaShare: 0.9998 },
  { symbol: 'Rn', Z: 86, A: 220, Q: 6.4047, halfLife: 55.6, alphaShare: 1 },
  { symbol: 'Rn', Z: 86, A: 222, Q: 5.5904, halfLife: 3.304e+05, alphaShare: 1 },
  { symbol: 'Ra', Z: 88, A: 222, Q: 6.6779, halfLife: 38, alphaShare: 1 },
  { symbol: 'Ra', Z: 88, A: 224, Q: 5.7889, halfLife: 3.138e+05, alphaShare: 1 },
  { symbol: 'Ra', Z: 88, A: 226, Q: 4.8707, halfLife: 5.049e+10, alphaShare: 1 },
  { symbol: 'Th', Z: 90, A: 228, Q: 5.5202, halfLife: 6.032e+07, alphaShare: 1 },
  { symbol: 'Th', Z: 90, A: 230, Q: 4.7700, halfLife: 2.379e+12, alphaShare: 1 },
  { symbol: 'Th', Z: 90, A: 232, Q: 4.0816, halfLife: 4.418e+17, alphaShare: 1 },
  { symbol: 'U', Z: 92, A: 232, Q: 5.4136, halfLife: 2.174e+09, alphaShare: 1 },
  { symbol: 'U', Z: 92, A: 234, Q: 4.8575, halfLife: 7.747e+12, alphaShare: 1 },
  { symbol: 'U', Z: 92, A: 236, Q: 4.5730, halfLife: 7.391e+14, alphaShare: 1 },
  { symbol: 'U', Z: 92, A: 238, Q: 4.2699, halfLife: 1.41e+17, alphaShare: 1 },
  { symbol: 'Pu', Z: 94, A: 238, Q: 5.5933, halfLife: 2.768e+09, alphaShare: 1 },
  { symbol: 'Pu', Z: 94, A: 240, Q: 5.2558, halfLife: 2.07e+11, alphaShare: 1 },
  { symbol: 'Pu', Z: 94, A: 242, Q: 4.9842, halfLife: 1.177e+13, alphaShare: 1 },
  { symbol: 'Pu', Z: 94, A: 244, Q: 4.6656, halfLife: 2.566e+15, alphaShare: 0.99877 },
  { symbol: 'Cm', Z: 96, A: 242, Q: 6.2156, halfLife: 1.407e+07, alphaShare: 1 },
  { symbol: 'Cm', Z: 96, A: 244, Q: 5.9016, halfLife: 5.715e+08, alphaShare: 1 },
  { symbol: 'Cf', Z: 98, A: 250, Q: 6.1285, halfLife: 4.128e+08, alphaShare: 0.99923 },
  { symbol: 'Cf', Z: 98, A: 252, Q: 6.2169, halfLife: 8.353e+07, alphaShare: 0.96898 },
  { symbol: 'Fm', Z: 100, A: 254, Q: 7.3073, halfLife: 1.166e+04, alphaShare: 0.99941 },
];
