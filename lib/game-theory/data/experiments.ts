/** Published measurements that the demos set beside what the theory says. */

/**
 * Penalty kicks. P.-A. Chiappori, S. Levitt and T. Groseclose, "Testing Mixed-Strategy Equilibria When Players
 * Are Heterogeneous: The Case of Penalty Kicks in Soccer", American Economic Review 92 (2002), 1138–1151,
 * Tables 3 and 4: all 459 kicks in the French first league 1997–1999 and the Italian first league 1997–2000.
 * "Natural" is the side a kicker finds easier; the kicks of left-footed players are mirrored.
 * Rows: the kicker's choice; columns: the goalkeeper's.
 */
export const KICKS_459 = {
  sides: ['natural side', 'middle', 'other side'],
  taken: [[117, 4, 85], [48, 3, 28], [95, 4, 75]],
  /** Percentage scored. */
  scored: [[63.2, 100, 94.1], [81.2, 0, 89.3], [89.5, 100, 44.0]],
} as const;

/**
 * 9,017 penalty kicks, September 1995 to June 2012, in Spain, Italy, England and elsewhere. I. Palacios-Huerta,
 * "Strictly competitive strategic situations", Economía Industrial 403 (2017), 21, the data set of his book
 * Beautiful Game Theory (2014), extending the 1,417 kicks of "Professionals Play Minimax", Review of Economic
 * Studies 70 (2003), 395–415. Percentage scored; the first row and column are the side that is not the kicker's natural one.
 */
export const KICKS_9017 = {
  scored: [[59.11, 94.1], [93.1, 71.22]],
  /** Share of kicks, and of the goalkeepers' dives, to the side that is not natural: observed, and the equilibrium the paper gives. */
  observed: { kicker: 0.3897, keeper: 0.4117 },
  equilibrium: { kicker: 0.3847, keeper: 0.4023 },
} as const;

/**
 * The centipede game. R. McKelvey and T. Palfrey, "An Experimental Study of the Centipede Game", Econometrica
 * 60 (1992), 803–836, Table II: share of games that ended at each point; the last entry is games in which nobody
 * ever took. 281 games of each length, played by students for the dollar amounts shown.
 */
export const CENTIPEDE = {
  4: { games: 281, ended: [0.071, 0.356, 0.37, 0.153, 0.049] },
  6: { games: 281, ended: [0.007, 0.064, 0.199, 0.384, 0.253, 0.078, 0.014] },
} as const;

/** Large and small pile at the first node, in dollars; both double at every pass. */
export const CENTIPEDE_PILES = [0.4, 0.1] as const;

/**
 * Side-blotched lizards, orange, blue and yellow throats. D. Friedman, J. Magnani, D. Paranjpe and B. Sinervo,
 * "Evolutionary games, climate and the generation of diversity", PLOS ONE 12 (2017), e0184052, Fig 2(b), CC BY 4.0.
 * Entry [i][j]: relative fitness of type i in a population of type j, at average density and temperature.
 */
export const LIZARDS = {
  payoffs: [[0.0052, 0.2583, 0.0273], [0.0578, 0.0401, 0.3304], [0.0634, 0.2174, 0]],
  /** The balance the paper reports for this table. */
  balance: [0.38, 0.4, 0.22],
} as const;
