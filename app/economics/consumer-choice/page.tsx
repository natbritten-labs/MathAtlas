import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Consumer Choice | Economics Atlas',
  description:
    'Interactive consumer theory: budget constraints, indifference curves, the optimal bundle, income and substitution effects, and deriving demand.',
};

export default function ConsumerChoiceOverview() {
  return (
    <EconomicsModuleOverview moduleId="consumer-choice">
      <p className="text-lg text-foreground/80">
        You have a budget and more wants than it can cover. Explore how economists model that choice through{' '}
        <strong>{totalDemos(getEconomicsModule('consumer-choice'))} interactive demonstrations</strong>, and watch a
        demand curve fall out of it.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/economics/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for what market demand does once it exists, and{' '}
        <Link href="/optimization" className="text-module hover:underline">
          Optimization
        </Link>{' '}
        for the mathematics of maximizing under a constraint.
      </p>
    </EconomicsModuleOverview>
  );
}
