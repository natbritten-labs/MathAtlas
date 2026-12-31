/** What the opening says, and when. The numbers are checked in __tests__/algorithms/garden-maze.test.ts. */
export const HINT = 'Tap anywhere in the maze to send a search there from the last place it reached. Drag to turn the garden.';
export const OPENING_WORDS: [number, string][] = [
  [0.8, 'A lantern stands at a fork in a hedge maze. Somewhere in the middle there is a pavilion. Which way?'],
  [5.8, 'The search tries every way at once. It lights the lanterns one step away, then two steps, then three.'],
  [12, 'Lanterns light in order of distance, so the first route to reach the pavilion is as short as any.'],
  [17, 'That route is 29 steps long. Now some of the paths flood, and wading takes five times as long as walking.'],
  [22.6, 'Dijkstra’s algorithm lights whichever lantern can be reached soonest, so the search slows down in the water.'],
  [29.2, 'The quickest way in is now a different one: 44 steps, and all of them dry.'],
  [34, HINT],
];
