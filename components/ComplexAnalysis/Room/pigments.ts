/** The inks, as linear light. */
type Ink = [number, number, number];
const VERMILION: Ink = [0.62, 0.05, 0.014];
const MADDER: Ink = [0.20, 0.006, 0.016];
const OCHRE: Ink = [0.58, 0.235, 0.03];
const IVORY: Ink = [0.80, 0.66, 0.44];
const INDIGO: Ink = [0.008, 0.018, 0.10];
const LAPIS: Ink = [0.010, 0.050, 0.23];
const GREEN: Ink = [0.006, 0.085, 0.055];
const CELADON: Ink = [0.10, 0.30, 0.25];
const WATER = null;

/**
 * One period of rings, from the middle outwards: how thick each is, then its ink in the four kinds of period.
 * The first two kinds lie inside the pale line, where |f| < 1, and the other two outside it.
 */
const RINGS: [number, ...(Ink | null)[]][] = [
  [0.30, VERMILION, MADDER, LAPIS, GREEN],
  [0.035, IVORY, IVORY, IVORY, IVORY],
  [0.10, MADDER, VERMILION, INDIGO, CELADON],
  [0.03, OCHRE, IVORY, CELADON, IVORY],
  [0.34, WATER, WATER, WATER, WATER],
  [0.03, IVORY, OCHRE, CELADON, IVORY],
  [0.09, WATER, WATER, WATER, WATER],
  [0.03, OCHRE, IVORY, IVORY, CELADON],
  [0.24, OCHRE, VERMILION, GREEN, LAPIS],
  [0.03, MADDER, IVORY, IVORY, INDIGO],
  [0.12, VERMILION, OCHRE, CELADON, IVORY],
  [0.04, IVORY, MADDER, INDIGO, LAPIS],
  [0.40, MADDER, INDIGO, INDIGO, LAPIS],
  [0.035, IVORY, IVORY, IVORY, CELADON],
  [0.30, WATER, WATER, WATER, WATER],
  [0.025, OCHRE, IVORY, IVORY, IVORY],
  [0.06, WATER, WATER, WATER, WATER],
  [0.025, OCHRE, IVORY, CELADON, IVORY],
  [0.42, WATER, WATER, WATER, WATER],
  [0.03, IVORY, OCHRE, IVORY, CELADON],
  [0.26, INDIGO, MADDER, GREEN, LAPIS],
  [0.05, OCHRE, IVORY, CELADON, OCHRE],
];
/** The small drops, from the middle outwards. The first two kinds fall outside the pale line, to stand out there. */
const DROPS: Ink[][] = [
  [OCHRE, MADDER, IVORY, MADDER, VERMILION, IVORY, MADDER, IVORY, VERMILION],
  [VERMILION, IVORY, OCHRE, MADDER, VERMILION, IVORY, VERMILION, OCHRE, MADDER],
  [OCHRE, INDIGO, IVORY, INDIGO, LAPIS, IVORY, LAPIS, IVORY, INDIGO],
  [VERMILION, IVORY, CELADON, IVORY, GREEN, CELADON, GREEN, IVORY, GREEN],
];

export const PIGMENTS = {
  wide: RINGS.map(([wide]) => wide),
  period: RINGS.reduce((sum, [wide]) => sum + wide, 0),
  /** Kind by kind, with alpha 0 for water */
  rings: [1, 2, 3, 4].flatMap((k) => RINGS.map((ring) => { const ink = ring[k] as Ink | null; return ink ? [...ink, 1] : [0, 0, 0, 0]; })),
  drops: DROPS.flatMap((kind) => kind.map((ink) => [...ink, 1])),
};
