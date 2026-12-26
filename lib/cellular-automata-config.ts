/**
 * Cellular Automata module configuration.
 *
 * Grids of cells that each follow one small local rule. The library in lib/cellular-automata/ holds the engines (a plain
 * one and Hashlife), circuits made of gliders, sandpiles, lattice gases, reversible rules, smooth automata and a small neural one.
 */
import type { LessonInfo } from './lesson-navigation';

export const CELLULAR_AUTOMATA_PAGES: LessonInfo[] = [
  { slug: 'simple-rules', title: 'Simple Rules', shortTitle: 'Simple Rules', description: 'Write a rule that fits on a postcard and see what it does, work out one generation cell by cell, and grow branching shapes from a single cell', demoCount: 3 },
  { slug: 'the-game-of-life', title: 'The Game of Life', shortTitle: 'Life', description: 'Fly over an endless plane, jump a million generations at a time, stack time into a tower, and run every start that fits in nine cells', demoCount: 3 },
  { slug: 'the-life-zoo', title: 'The Life Zoo', shortTitle: 'Zoo', description: 'Oscillators of every period from 1 to 43 on one wall, a race between spaceships, and a count of what random soups leave behind', demoCount: 3 },
  { slug: 'guns-and-glider-traffic', title: 'Guns and Glider Traffic', shortTitle: 'Guns', description: 'Crash two gliders in every possible way, steer a stream round corners with mirrors, and compare patterns that grow for ever', demoCount: 3 },
  { slug: 'building-a-computer', title: 'Building a Computer', shortTitle: 'Computer', description: 'Turn glider streams into logic, wire a gate and test its truth table, then watch a machine of 850 cells compute row after row', demoCount: 3 },
  { slug: 'how-to-run-forever', title: 'How to Run Forever', shortTitle: 'Hashlife', description: 'Reach generation one trillion, look inside the memory that makes it possible, and race a clever program against a plain one', demoCount: 3 },
  { slug: 'one-row-at-a-time', title: 'One Row at a Time', shortTitle: 'One Row', description: 'Browse rows of three colours, and let a line of cells take a vote that none of them can count', demoCount: 2 },
  { slug: 'order-chaos-and-the-edge', title: 'Order, Chaos and the Edge', shortTitle: 'The Edge', description: 'Turn one dial from frozen to noisy, put all 256 elementary rules on a map, and find one rule hiding inside another', demoCount: 3 },
  { slug: 'rule-30-and-randomness', title: 'Rule 30 and Randomness', shortTitle: 'Rule 30', description: 'Test a column of cells against coin tosses, hide a picture with it, and break the cipher', demoCount: 2 },
  { slug: 'machines-that-copy-themselves', title: 'Machines That Copy Themselves', shortTitle: 'Self-Copying', description: 'Colonies of loops that breed and evolve, a rule that copies any picture, and von Neumann’s reason for reading the tape twice', demoCount: 3 },
  { slug: 'sandpiles', title: 'Sandpiles', shortTitle: 'Sandpiles', description: 'Pour sand and set off avalanches, topple in any order you like, add two piles, and find the pile that changes nothing', demoCount: 4 },
  { slug: 'patterns-in-nature', title: 'Patterns in Nature', shortTitle: 'Nature', description: 'Break a wave and watch it curl into a spiral, paint a shell row by row, and grow and burn a forest', demoCount: 3 },
  { slug: 'traffic-and-crowds', title: 'Traffic and Crowds', shortTitle: 'Traffic', description: 'Jams that come from nowhere on a ring road, how many cars a road can carry, and how fast a room empties', demoCount: 3 },
  { slug: 'fluids-from-bits', title: 'Fluids from Bits', shortTitle: 'Fluids', description: 'A wind tunnel made of ones and zeros that sheds real vortices, its viscosity measured, and why the grid has to have six directions', demoCount: 3 },
  { slug: 'backwards-in-time', title: 'Backwards in Time', shortTitle: 'Backwards', description: 'Let a gas spread out and call it back exactly, compute with colliding balls, and look for the past of a pattern that has none', demoCount: 3 },
  { slug: 'smooth-worlds', title: 'Smooth Worlds', shortTitle: 'Smooth', description: 'Paint in a world without squares, look for something that swims, and map where such creatures can live', demoCount: 3 },
  { slug: 'growing-a-shape', title: 'Growing a Shape', shortTitle: 'Growing', description: 'A picture that grows from one cell and heals when you tear it, what its cells are telling one another, and what it had to be taught', demoCount: 3 },
  { slug: 'what-we-can-never-know', title: 'What We Can Never Know', shortTitle: 'Limits', description: 'Decide in one dimension what nobody can decide in two, follow an ant into the unknown, and see how long a small pattern can surprise', demoCount: 3 },
];
