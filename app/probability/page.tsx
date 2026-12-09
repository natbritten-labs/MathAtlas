import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  PROBABILITY_PAGES,
  getTotalProbabilityDemos,
} from '@/lib/probability-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ProbabilityIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Probability & Stochastic Processes | MathAtlas',
  description:
    'Interactive exploration of Probability - random walks, the Central Limit Theorem, Monte Carlo methods, Markov chains, and Bayesian inference. Learn through stunning visualizations.',
  keywords: [
    'probability',
    'stochastic processes',
    'random walk',
    'central limit theorem',
    'Monte Carlo',
    'Markov chain',
    'Bayesian inference',
    'distributions',
    'mathematics education',
  ],
  ...moduleShareMetadata('probability'),
};

export default function ProbabilityOverview() {
  const totalDemos = getTotalProbabilityDemos();

  return (
    <ModuleOverviewLayout
      name="Probability & Stochastic Processes"
      route="/probability"
      accentColor="amber"
      icon={<ProbabilityIcon size={64} />}
      pages={PROBABILITY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Discover the mathematics of randomness through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Watch random
        walks converge to Brownian motion, see the Central Limit Theorem in
        action, and explore Markov chains as flowing particle systems.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/measure-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Measure Theory
        </Link>
        {' '}for the formal foundations of probability spaces,{' '}
        <Link href="/combinatorics" className="text-orange-600 dark:text-orange-400 hover:underline">
          Combinatorics
        </Link>
        {' '}for counting outcomes in finite probability, and{' '}
        <ModuleLink href="/information-theory">
          Information Theory
        </ModuleLink>
        {' '}for entropy as a measure of uncertainty.
      </p>
    </ModuleOverviewLayout>
  );
}
