/**
 * The plates of a dilution refrigerator, from the top down, at typical round temperatures.
 * The names and measured values (35 K, 2.85 K, 0.88 K, 0.08 K and 0.006 K in one empty machine) are in Krinner et al., EPJ Quantum Technology 6, 2 (2019), table 1.
 */
export interface Plate {
  name: string;
  /** Typical temperature, in degrees above absolute zero */
  kelvin: number;
  purpose: string;
}

export const PLATES: Plate[] = [
  { name: 'first plate', kelvin: 50, purpose: 'It stops most of the heat that comes down from the room.' },
  { name: 'second plate', kelvin: 4, purpose: 'The first two plates are cooled by a machine that squeezes helium gas and lets it expand.' },
  { name: 'third plate', kelvin: 1, purpose: 'Here one kind of helium, helium-3, is boiled off and pumped away, to go round again.' },
  { name: 'fourth plate', kelvin: 0.1, purpose: 'It catches the last of the heat that comes down the cables, just above the coldest plate.' },
  { name: 'fifth plate', kelvin: 0.01, purpose: 'Two kinds of helium mix in the gold can on top, and the mixing takes up heat. The chip hangs from here.' },
];

/** The faint glow left over from the Big Bang keeps empty space at this temperature */
export const SPACE_KELVIN = 2.7;
/** 0 °C */
export const ICE_KELVIN = 273.15;
