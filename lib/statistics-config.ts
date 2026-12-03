/**
 * Statistics Module Configuration
 * Defines the structure and navigation for the Statistics pages
 *
 * Statistics is the craft of learning from data that could have come out
 * differently. Every idea here is shown the same way: build a world where the
 * truth is known, draw data from it thousands of times, and watch what the
 * method does. Confidence, significance and power stop being definitions and
 * become things the reader has seen happen.
 */

interface StatisticsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const STATISTICS_PAGES: StatisticsPageInfo[] = [
  {
    slug: 'looking-at-data',
    title: 'Looking at Data',
    shortTitle: 'Looking at Data',
    description:
      'Before any formula, look. Histograms that change their story with the bin width, averages dragged about by one outlier, and four datasets with identical summaries that could not be more different',
    demoCount: 3,
  },
  {
    slug: 'samples-and-populations',
    title: 'Samples and Populations',
    shortTitle: 'Sampling',
    description:
      'A few thousand people can speak for a hundred million — if chance picks them. Sampling distributions, the square-root law, and the 1936 poll of 2.4 million that got it wrong',
    demoCount: 3,
  },
  {
    slug: 'estimation',
    title: 'Estimators and Likelihood',
    shortTitle: 'Estimation',
    description:
      'An estimator is a recipe for guessing, and some recipes are better. Bias against variance, counting tanks from serial numbers, and Fisher’s idea of choosing the parameter that makes the data most likely',
    demoCount: 3,
  },
  {
    slug: 'confidence-intervals',
    title: 'Confidence Intervals',
    shortTitle: 'Intervals',
    description:
      'What “95% confident” promises and what it does not. Watch a hundred intervals try to catch the truth, see why small samples need Student’s t, and pull yourself up by the bootstrap',
    demoCount: 3,
  },
  {
    slug: 'hypothesis-tests',
    title: 'Hypothesis Tests',
    shortTitle: 'Testing',
    description:
      'Could chance alone have done this? Shuffle the labels and see. The lady tasting tea, permutation tests, the t-test on Student’s own data, and what a p-value is the probability of',
    demoCount: 3,
  },
  {
    slug: 'when-tests-mislead',
    title: 'When Tests Mislead',
    shortTitle: 'Power and p-hacking',
    description:
      'Power, false alarms, and twenty jelly beans. How testing many things, peeking early, or publishing only the hits turns noise into findings — and how to stop it',
    demoCount: 3,
  },
  {
    slug: 'counts-and-chi-squared',
    title: 'Counts and Chi-Squared',
    shortTitle: 'Chi-Squared',
    description:
      'When the data are counts in boxes. Pearson’s statistic built from dice, tables that test independence, and Mendel’s peas, which fit his theory a little too well',
    demoCount: 3,
  },
  {
    slug: 'regression',
    title: 'Regression',
    shortTitle: 'Regression',
    description:
      'The line that minimises squared error, why tall parents have shorter children, and how a single point with leverage can swing the whole fit',
    demoCount: 3,
  },
  {
    slug: 'models-and-overfitting',
    title: 'Models and Overfitting',
    shortTitle: 'Overfitting',
    description:
      'A model flexible enough to fit anything predicts nothing. Polynomial wiggles, cross-validation, logistic regression, and the cold morning the Challenger launched',
    demoCount: 3,
  },
  {
    slug: 'correlation-and-causation',
    title: 'Correlation and Causation',
    shortTitle: 'Causation',
    description:
      'Admissions that favour men overall and women in every department. Confounders, colliders, Simpson’s paradox, and why a coin flip is the best tool science has',
    demoCount: 3,
  },
  {
    slug: 'designing-experiments',
    title: 'Designing Experiments',
    shortTitle: 'Experiments',
    description:
      'Randomise, block, and decide the sample size before you look. The Salk vaccine trial, A/B tests, and why checking the results every day manufactures false wins',
    demoCount: 3,
  },
  {
    slug: 'bayesian-statistics',
    title: 'Bayesian Statistics',
    shortTitle: 'Bayesian',
    description:
      'Start with a belief, update it with data. Priors and posteriors, a Markov chain exploring a posterior live, and why pulling every estimate toward the average beats treating each alone',
    demoCount: 3,
  },
];

export function getStatisticsPageInfo(slug: string): StatisticsPageInfo | undefined {
  return STATISTICS_PAGES.find((p) => p.slug === slug);
}

function getStatisticsPageIndex(slug: string): number {
  return STATISTICS_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousStatisticsPage(slug: string): StatisticsPageInfo | null {
  const index = getStatisticsPageIndex(slug);
  return index > 0 ? STATISTICS_PAGES[index - 1] : null;
}

export function getNextStatisticsPage(slug: string): StatisticsPageInfo | null {
  const index = getStatisticsPageIndex(slug);
  return index >= 0 && index < STATISTICS_PAGES.length - 1 ? STATISTICS_PAGES[index + 1] : null;
}

export function getTotalStatisticsDemos(): number {
  return STATISTICS_PAGES.reduce((sum, p) => sum + p.demoCount, 0);
}
