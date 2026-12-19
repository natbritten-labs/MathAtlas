/**
 * Probability Module Configuration
 *
 * From what a probability is to the laws of large numbers and the central limit theorem, with
 * the classic traps along the way. Every answer is computed exactly by lib/probability/ and set
 * beside a live simulation, so the reader watches frequencies converge on the computed value.
 */
import type { LessonInfo } from './lesson-navigation';

export const PROBABILITY_PAGES: LessonInfo[] = [
  {
    slug: 'what-is-probability',
    title: 'What Is Probability?',
    shortTitle: 'What Is Probability?',
    description:
      'Long-run frequency or degree of belief? Roll coins and dice until the frequencies settle, build events from the 36 outcomes of two dice, and see what goes wrong when outcomes are not equally likely',
    demoCount: 3,
  },
  {
    slug: 'counting',
    title: 'Counting',
    shortTitle: 'Counting',
    description:
      'Arrangements and selections with and without repeats, the birthday problem with its surprising 23 checked against simulated rooms, and every poker hand counted and dealt',
    demoCount: 3,
  },
  {
    slug: 'conditional-probability',
    title: 'Conditional Probability',
    shortTitle: 'Conditional',
    description:
      'Conditioning shrinks the sample space. Play Monty Hall against four different hosts, and see why the two-children puzzle has three answers depending on how you found out',
    demoCount: 3,
  },
  {
    slug: 'independence',
    title: 'Independence',
    shortTitle: 'Independence',
    description:
      'Real random sequences against made-up ones, the gambler’s fallacy and the streak bias Miller and Sanjurjo found, and events independent in pairs but not all together',
    demoCount: 3,
  },
  {
    slug: 'bayes-theorem',
    title: 'Bayes’ Theorem',
    shortTitle: 'Bayes',
    description:
      'Base rates as natural frequencies for a medical test, the prosecutor’s fallacy in the Sally Clark case, and a belief about a coin updated one flip at a time',
    demoCount: 3,
  },
  {
    slug: 'random-variables-and-expectation',
    title: 'Random Variables and Expectation',
    shortTitle: 'Expectation',
    description:
      'Expectation as the long-run average of a game, linearity of expectation in the hat-check and coupon-collector problems, and the St Petersburg game that is worth infinitely much on paper',
    demoCount: 4,
  },
  {
    slug: 'variance-and-spread',
    title: 'Variance and Spread',
    shortTitle: 'Variance',
    description:
      'Draw a distribution and read its variance, test Chebyshev’s inequality against exact tails, and watch variances add when independent quantities are summed',
    demoCount: 3,
  },
  {
    slug: 'distributions',
    title: 'Distributions',
    shortTitle: 'Distributions',
    description:
      'Seven families with their probability functions, distribution functions and live samples, and how binomials turn into Poisson and normal distributions in the limit',
    demoCount: 3,
  },
  {
    slug: 'law-of-large-numbers',
    title: 'The Law of Large Numbers',
    shortTitle: 'Large Numbers',
    description:
      'Many running averages squeezing into a band, the weak law measured exactly, single paths that settle for ever, and the Cauchy distribution whose averages never do',
    demoCount: 3,
  },
  {
    slug: 'central-limit',
    title: 'The Central Limit Theorem',
    shortTitle: 'CLT',
    description:
      'Sample means from four shapes turning bell-shaped, raw and standardized, a live Galton board, exact sums of any die you design, and heavy tails where the bell curve fails',
    demoCount: 4,
  },
  {
    slug: 'poisson-processes',
    title: 'Poisson Processes',
    shortTitle: 'Poisson',
    description:
      'Random arrivals in time with exponential gaps that forget the past, the bus paradox that doubles your wait, and Bortkiewicz’s Prussian horse-kick deaths against the Poisson law',
    demoCount: 3,
  },
  {
    slug: 'random-walks',
    title: 'Random Walks',
    shortTitle: 'Random Walks',
    description:
      'Gambler’s ruin exactly and simulated, Pólya’s theorem that a walk returns home in one and two dimensions but not three, and the arcsine law of who stays ahead',
    demoCount: 3,
  },
  {
    slug: 'markov-chains',
    title: 'Markov Chains',
    shortTitle: 'Markov',
    description:
      'A weather chain you edit converging to its stationary distribution, Markov’s 1913 count of vowels in Eugene Onegin, the expected length of a board game, and PageRank',
    demoCount: 4,
  },
  {
    slug: 'monte-carlo',
    title: 'Monte Carlo Methods',
    shortTitle: 'Monte Carlo',
    description:
      'Estimate π with darts and with Buffon’s needle, watch the error shrink like 1/√n, and integrate a sharp peak with importance sampling',
    demoCount: 3,
  },
  {
    slug: 'paradoxes-and-pitfalls',
    title: 'Paradoxes and Pitfalls',
    shortTitle: 'Paradoxes',
    description:
      'Simpson’s paradox in the 1973 Berkeley admissions, regression to the mean, Bertrand’s three answers to one question, and the two envelopes',
    demoCount: 4,
  },
  {
    slug: 'what-probability-is-made-of',
    title: 'What Probability Is Made Of',
    shortTitle: 'Foundations',
    description:
      'From Pascal and Fermat’s problem of points in 1654 to Kolmogorov’s axioms of 1933: build a probability space, and see why covering every rational number takes almost no length',
    demoCount: 3,
  },
];
