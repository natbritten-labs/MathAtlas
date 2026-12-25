/**
 * Group Theory Module Configuration
 *
 * What symmetry is once the object is taken away. The module runs from turns of solids and shuffles of cards
 * through diagrams, tables, subgroups, conjugacy, quotients and homomorphisms to groups acting on things,
 * a cube puzzle, groups written as rules, and the pieces that finite groups are built from.
 *
 * Products are read from left to right throughout: ab means do a, then b.
 */
import type { LessonInfo } from './lesson-navigation';

export const GROUP_THEORY_PAGES: LessonInfo[] = [
  { slug: 'symmetry-and-shape', title: 'Symmetry and Shape', shortTitle: 'Symmetry', description: 'Take hold of a solid and turn it until it fills its own outline. Count the ways, set two mirrors at an angle, and see any two turns become a single turn', demoCount: 3 },
  { slug: 'what-makes-a-group', title: 'What Makes a Group', shortTitle: 'Axioms', description: 'Four rules, each of which you can break. Choose a set and see what escapes, mend a table, and light up every triple whose brackets matter', demoCount: 3 },
  { slug: 'permutations-and-shuffles', title: 'Permutations and Shuffles', shortTitle: 'Permutations', description: 'Drag strings into a permutation and read its cycles, shuffle a deck perfectly until it comes back, and find out why half of all sliding puzzles cannot be solved', demoCount: 3 },
  { slug: 'cayley-diagrams', title: 'Cayley Diagrams', shortTitle: 'Cayley Diagrams', description: 'Choose the moves and a group becomes a shape in space. Pull it about, walk along it by spelling words, and grow diagrams that never end', demoCount: 3 },
  { slug: 'multiplication-tables', title: 'Multiplication Tables', shortTitle: 'Tables', description: 'Fill in a table and see how few choices there are, reorder one until its blocks appear, and measure how often two elements commute', demoCount: 3 },
  { slug: 'remarkable-tables', title: 'Remarkable Tables', shortTitle: 'Remarkable Tables', description: 'A belt that needs two full turns to come undone, five groups of order eight told apart by asking questions, and large tables seen as pictures', demoCount: 3 },
  { slug: 'subgroups-and-cosets', title: 'Subgroups and Cosets', shortTitle: 'Subgroups', description: 'Every subgroup of a group in one lattice, left cosets beside right cosets, and Lagrange’s theorem put to the test on sets that are not subgroups', demoCount: 3 },
  { slug: 'conjugacy', title: 'Conjugacy', shortTitle: 'Conjugacy', description: 'The same move seen from somewhere else. Carry an axis to a new place, relabel a permutation, and sort a whole group into classes', demoCount: 3 },
  { slug: 'products-and-quotients', title: 'Products and Quotients', shortTitle: 'Quotients', description: 'Multiply two groups, with a twist if you like, then drag cosets together and watch a table collapse to a smaller group or break', demoCount: 3 },
  { slug: 'homomorphisms', title: 'Homomorphisms', shortTitle: 'Homomorphisms', description: 'Decide where the generators go and see whether the rest can follow. Watch the shadows a turning cube casts, and match two groups element by element', demoCount: 3 },
  { slug: 'groups-in-action', title: 'Groups in Action', shortTitle: 'Actions', description: 'Paint a necklace or a solid and count the different ones with Burnside’s lemma, then drag one point and let a group build a solid from it', demoCount: 3 },
  { slug: 'the-cube-puzzle', title: 'The Cube Puzzle', shortTitle: 'The Cube Puzzle', description: 'Turn a cube puzzle by dragging its faces and have it solved. Find moves that disturb only three pieces, and compute the size of any group of turns', demoCount: 4 },
  { slug: 'groups-from-rules', title: 'Groups from Rules', shortTitle: 'Groups from Rules', description: 'Write a few rules and see which group they force, step by step. Spell loops on a surface with two holes, and tile a sphere, a plane or a hyperbolic disc with mirrors', demoCount: 3 },
  { slug: 'the-group-zoo', title: 'The Group Zoo', shortTitle: 'The Group Zoo', description: 'All the groups of any order up to sixty-three, built while you wait, how many there are of each order, and a full report on any group you type', demoCount: 3 },
  { slug: 'sylow-theorems', title: 'Sylow Theorems', shortTitle: 'Sylow Theorems', description: 'Subgroups that must exist, and how many. Follow the count that proves it, see them as axes of an icosahedron, and cross out orders no simple group can have', demoCount: 3 },
  { slug: 'building-blocks', title: 'Building Blocks', shortTitle: 'Building Blocks', description: 'Take groups apart until nothing comes off, find the same pieces whichever way you go, and see from five numbers why one group of sixty cannot be broken', demoCount: 3 },
];
