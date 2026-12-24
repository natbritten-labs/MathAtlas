/**
 * Game Theory Module Configuration
 *
 * What to do when the best move depends on what someone else does, and they are thinking the same about
 * you. The module runs from payoff tables and equilibrium through mixing, zero-sum games, coordination,
 * game trees and poker to repeated and evolving games, shared resources, bargaining, coalitions, the design
 * of rules, and the games of pure strategy that turn out to be numbers.
 */
import type { LessonInfo } from './lesson-navigation';

export const GAME_THEORY_PAGES: LessonInfo[] = [
  { slug: 'payoff-matrices', title: 'Payoffs and Dominance', shortTitle: 'Payoffs', description: 'Two players, a table of payoffs you can type, and the prisoner’s dilemma. Strike out choices that are worse whatever happens, and drag through a map of every small symmetric game', demoCount: 3 },
  { slug: 'nash-equilibrium', title: 'Nash Equilibrium', shortTitle: 'Nash Equilibrium', description: 'Follow the best replies until nobody wants to move, watch two curves cross, and find every equilibrium of a table you type, in exact fractions', demoCount: 3 },
  { slug: 'mixing-it-up', title: 'Mixing It Up', shortTitle: 'Mixing It Up', description: 'Play rock, paper, scissors against a program that hunts for habits, and see why the right amount of randomness is set by the other player’s payoffs', demoCount: 3 },
  { slug: 'zero-sum-games', title: 'One Side’s Gain Is the Other’s Loss', shortTitle: 'Zero-Sum Games', description: 'Two lines meet at the value of a game. Solve bigger games by linear programming, and test the theory on thousands of real penalty kicks', demoCount: 4 },
  { slug: 'focal-points-and-coordination', title: 'Meeting Without Talking', shortTitle: 'Coordination', description: 'Pick the same tile as a partner you cannot speak to, find the tipping point between trust and safety, and set a traffic light that both drivers want to obey', demoCount: 3 },
  { slug: 'games-that-unfold', title: 'Games That Unfold', shortTitle: 'Games That Unfold', description: 'Work backwards through a tree of moves, sort real threats from empty ones, gain by burning a bridge, and see where real players leave the theory behind', demoCount: 3 },
  { slug: 'bluffing', title: 'Bluffing Is Arithmetic', shortTitle: 'Bluffing', description: 'Three cards and one bet are enough to make bluffing necessary. Set the bluffs yourself, play the exact solution, and see how the size of a bet fixes how often it should be false', demoCount: 3 },
  { slug: 'how-machines-learned-poker', title: 'How Machines Learned Poker', shortTitle: 'Machines and Poker', description: 'Train a poker player from nothing in your browser, measure how much a perfect opponent could win from it, play against it, and find a game in which learning goes round in circles', demoCount: 4 },
  { slug: 'repeated-games', title: 'Playing Again Tomorrow', shortTitle: 'Repeated Games', description: 'Run a tournament of the prisoner’s dilemma, count who wins across thousands of fields, design a strategy that extorts, and map what patience makes possible', demoCount: 4 },
  { slug: 'evolutionary', title: 'Games Without Thinking', shortTitle: 'Evolution', description: 'Hawks and doves, lizards that play rock, paper, scissors, cooperators who survive in clusters, and small populations where luck decides', demoCount: 4 },
  { slug: 'sharing-a-resource', title: 'Sharing a Resource', shortTitle: 'Sharing', description: 'Pay into a common pot, fish a shared sea, and open a road that makes every trip longer. What selfish choice costs, and what stops it', demoCount: 4 },
  { slug: 'bargaining', title: 'Bargaining', shortTitle: 'Bargaining', description: 'Where should two people settle when both must agree? Nash’s rule, offers that take turns while the pie shrinks, and the insulting offers people turn down', demoCount: 3 },
  { slug: 'coalitions-and-fair-shares', title: 'Coalitions and Fair Shares', shortTitle: 'Fair Shares', description: 'Divide what a group makes by averaging over every order of arrival, look for a division nobody would leave, and measure voting power in the European Union', demoCount: 3 },
  { slug: 'designing-the-rules', title: 'Designing the Rules', shortTitle: 'Designing Rules', description: 'Try to cheat three ways of paying for a bridge, let a rule do the bluffing for you, and divide a cake among people whose tastes you draw', demoCount: 3 },
  { slug: 'combinatorial-games', title: 'Nim and Its Relatives', shortTitle: 'Nim', description: 'Play Nim against a perfect opponent, find the hidden number behind any taking game, and add different games together', demoCount: 3 },
  { slug: 'games-as-numbers', title: 'Games as Numbers', shortTitle: 'Games as Numbers', description: 'Cut coloured stalks worth exactly half a move, watch numbers being born day by day, and win at Chomp and Hex, where a win is known to exist long before anyone knows the move', demoCount: 5 },
];
