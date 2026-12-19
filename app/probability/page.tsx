import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ProbabilityIcon } from '@/components/shared/ModuleIcons';
import { PROBABILITY_PAGES } from '@/lib/probability-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Probability | MathAtlas',
  description:
    'What a probability is, counting and the birthday problem, conditional probability and Monty Hall, independence and the gambler’s fallacy, Bayes’ theorem and base rates, expectation, variance, the laws of large numbers and the central limit theorem, Poisson processes, random walks, Markov chains, Monte Carlo and the classic paradoxes. Every answer computed exactly and simulated live.',
  keywords: [
    'probability',
    'sample space',
    'birthday problem',
    'conditional probability',
    'Monty Hall problem',
    'boy or girl paradox',
    'independence',
    'gambler’s fallacy',
    'hot hand',
    'Bayes’ theorem',
    'base rate fallacy',
    'prosecutor’s fallacy',
    'expected value',
    'coupon collector',
    'St Petersburg paradox',
    'variance',
    'Chebyshev’s inequality',
    'binomial distribution',
    'Poisson distribution',
    'normal distribution',
    'law of large numbers',
    'central limit theorem',
    'Galton board',
    'Poisson process',
    'inspection paradox',
    'random walk',
    'gambler’s ruin',
    'Pólya’s theorem',
    'arcsine law',
    'Markov chain',
    'PageRank',
    'Monte Carlo',
    'Buffon’s needle',
    'Simpson’s paradox',
    'regression to the mean',
    'Bertrand’s paradox',
    'two envelopes problem',
    'Kolmogorov axioms',
  ],
  ...moduleShareMetadata('probability'),
};

export default function ProbabilityOverview() {
  return (
    <ModuleOverviewLayout name="Probability" route="/probability" accentColor="amber" icon={<ProbabilityIcon size={64} />} pages={PROBABILITY_PAGES}>
      <p className="text-lg text-foreground/80">
        Chance is everywhere and our intuitions about it are poor. A room of 23 people probably shares a birthday, switching doors wins Monty Hall two times in three,
        a positive result from a good test can still mean you are probably healthy, and a coin that has landed heads five times in a row is no more due a tail than
        before. Here every answer is computed exactly and set beside a live simulation, so you watch the frequencies converge on the computed probability, across{' '}
        <strong>{demoCount(getModule('probability'))} interactive demonstrations</strong>: dice and sample spaces, counting, conditioning, independence and streaks,
        Bayes’ theorem, expectation and variance, the named distributions, the laws of large numbers and the central limit theorem, Poisson processes, random walks,
        Markov chains, Monte Carlo methods, the classic paradoxes, and the axioms underneath it all.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/statistics">Statistics</ModuleLink> for learning from data,{' '}
        <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for counting outcomes,{' '}
        <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for the formal foundations,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the matrices behind Markov chains,{' '}
        <ModuleLink href="/random-matrix">Random Matrices</ModuleLink> for what happens when the entries are random,{' '}
        <ModuleLink href="/information-theory">Information Theory</ModuleLink> for entropy as a measure of uncertainty,{' '}
        <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> for probability put to work, and{' '}
        <ModuleLink href="/collatz-conjecture">The Collatz Conjecture</ModuleLink> for a probabilistic heuristic about a problem with no randomness in it.
      </p>
    </ModuleOverviewLayout>
  );
}
