/** Three-player games shared by the demos on dividing what a group makes. Worth of A, B, AB, C, AC, BC, ABC. */
export interface Trio { name: string; who: readonly [string, string, string]; worth: readonly number[]; story: string }

export const TRIOS = {
  band: { name: 'A band', who: ['singer', 'pianist', 'drummer'], worth: [0, 10, 30, 80, 0, 50, 65, 100], story: 'What each group could earn for an evening.' },
  gloves: { name: 'Gloves', who: ['has a left glove', 'has a right glove', 'has a right glove too'], worth: [0, 0, 0, 100, 0, 100, 0, 100], story: 'Only a pair can be sold.' },
  majority: { name: 'Any two decide', who: ['first', 'second', 'third'], worth: [0, 0, 0, 100, 0, 100, 100, 100], story: 'Any two of the three can take the whole prize.' },
} as const satisfies Record<string, Trio>;
export type TrioName = keyof typeof TRIOS;
export const LETTERS = ['A', 'B', 'C'];
export const groupName = (s: number): string => LETTERS.filter((_, k) => (s >> k) & 1).join(' and ');
