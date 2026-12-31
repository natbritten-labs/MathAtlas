/** When each part of the opening begins, in seconds */
export const TIMES = { marks: 7, hasty: 14.5, lemma: 21.5, untie: 26.5, bound: 36.5, cut: 40, count: 43, over: 50 };

export const INVITE = 'Tap or draw on clear ice to add marks, or drag the bird to push its marks aside. The route mends itself.';

/** For each drawing: its marks, the digits of the number of routes, and how much longer than the shortest its route can be. All three are checked in the tests. */
export const FACTS = {
  soaring: { marks: 10695, digits: 38446, percent: 0.8 },
  banking: { marks: 5999, digits: 20058, percent: 0.7 },
};

export const opening = ({ marks, digits, percent }: { marks: number; digits: number; percent: number }): [number, string][] => [
  [0.8, 'A skater cuts a line in the ice of a lake. It runs through small marks, one after another.'],
  [TIMES.marks, `There are ${marks.toLocaleString('en-GB')} marks. The task is to visit each of them once, come back to the start, and go no further than necessary.`],
  [TIMES.hasty, 'A hasty route always goes to the nearest mark not yet visited. It leaves some behind, and long detours have to fetch them.'],
  [TIMES.lemma, 'Where two stretches cross, they can be swapped for two that do not. That always makes the route shorter.'],
  [TIMES.bound, `This route is at most ${percent}% longer than the shortest one possible. That can be proved without knowing the shortest.`],
  [TIMES.count, `There are so many routes that their number has ${digits.toLocaleString('en-GB')} digits. No fast method is known that always finds the shortest.`],
  [TIMES.over, INVITE],
];

/** Said when a button is pressed */
export const SAID = {
  hasty: 'Always to the nearest mark not yet visited. This is quick to work out, and full of crossings.',
  tidied: 'Every crossing is undone, then every small change that helps is made. After that it keeps looking for a shorter way.',
  /** With reduced motion nothing goes on by itself */
  tidiedOnce: 'Every crossing is undone, then every small change that helps is made, until none is left.',
  best: 'The best route found for this bird, after more than a million tries. Marks you added are worked into it.',
  again: 'The bird is as it was. Tap or draw on clear ice to add marks.',
  added: 'The route opens at the cheapest place, takes in the new mark, and tidies itself.',
  drawn: 'Your marks are on the route now, each visited once.',
  pushed: 'The marks have moved, and the old route no longer suits them. It looks for a shorter one.',
  taken: 'There is a mark at that place already.',
  full: 'There is no room for more marks. Start again to clear them.',
  keys: 'Arrow keys move the ring over the ice. Enter adds a mark there.',
};
