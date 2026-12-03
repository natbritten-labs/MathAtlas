import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { STATISTICS_PAGES, getTotalStatisticsDemos } from '@/lib/statistics-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { StatisticsIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Statistics | MathAtlas',
  description:
    'Statistics by simulation. Histograms and outliers, sampling distributions, estimators and maximum likelihood, confidence intervals and the bootstrap, hypothesis tests and p-values, power and p-hacking, chi-squared tests, regression, overfitting and cross-validation, Simpson’s paradox and causation, experimental design, and Bayesian inference.',
  keywords: [
    'statistics',
    'sampling distribution',
    'standard error',
    'maximum likelihood',
    'confidence interval',
    'bootstrap',
    'hypothesis test',
    'p-value',
    'permutation test',
    't-test',
    'statistical power',
    'multiple comparisons',
    'p-hacking',
    'chi-squared test',
    'linear regression',
    'regression to the mean',
    'cross-validation',
    'logistic regression',
    'Simpson’s paradox',
    'randomised controlled trial',
    'Bayesian statistics',
    'MCMC',
  ],
  openGraph: {
    title: 'Statistics - Learning from Data That Could Have Come Out Differently',
    description:
      'Run every experiment a thousand times. Confidence intervals, p-values, power, regression, causation and Bayesian inference, shown by simulation on real data.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Statistics - Learning from Data That Could Have Come Out Differently',
    description: 'What does 95% confident actually promise? Run it a thousand times and see.',
  },
};

export default function StatisticsOverview() {
  const totalDemos = getTotalStatisticsDemos();

  return (
    <ModuleOverviewLayout
      name="Statistics"
      route="/statistics"
      accentColor="teal"
      icon={<StatisticsIcon size={64} />}
      pages={STATISTICS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Any set of data could have come out differently: another sample, another day, another
        shuffle of who got the treatment. Statistics is the craft of saying something reliable
        anyway. This module teaches it the way statisticians convince themselves &mdash; by building
        a world where the truth is known and running the experiment thousands of times. Its{' '}
        <strong>{totalDemos} interactive demonstrations</strong> let you watch a hundred confidence
        intervals try to catch one true value, build a p-value by shuffling labels, and p-hack your
        way to a discovery in pure noise. Pull a regression line about by a single point. Untangle
        the Berkeley admissions paradox, refit the Challenger data, and set a Markov chain loose on
        a posterior. The data, wherever possible, are the real ones.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for distributions and the central limit theorem,{' '}
        <Link href="/machine-learning" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Machine Learning
        </Link>
        {' '}for regression as projection and PCA,{' '}
        <Link href="/information-theory" className="text-amber-600 dark:text-amber-400 hover:underline">
          Information Theory
        </Link>
        {' '}for entropy and KL divergence,{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for least squares, and{' '}
        <Link href="/optimization" className="text-amber-600 dark:text-amber-400 hover:underline">
          Optimization
        </Link>
        {' '}for maximizing a likelihood.
      </p>
    </ModuleOverviewLayout>
  );
}
