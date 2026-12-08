import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ConsumerChoiceIcon } from '@/components/shared/ModuleIcons';
import { CONSUMER_CHOICE_PAGES } from '@/lib/consumer-choice-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Consumer Choice | MathAtlas',
  description:
    'Interactive consumer theory: budget constraints, indifference curves, the optimal bundle, income and substitution effects, and deriving demand.',
  ...moduleShareMetadata('consumer-choice'),
};

export default function ConsumerChoiceOverview() {
  return (
    <ModuleOverviewLayout
      name="Consumer Choice"
      route="/consumer-choice"
      accentColor="violet"
      icon={<ConsumerChoiceIcon size={64} />}
      pages={CONSUMER_CHOICE_PAGES}
    >
      <p className="text-lg text-foreground/80">
        You have a budget and more wants than it can cover. Explore how economists model that choice through{' '}
        <strong>{demoCount(getModule('consumer-choice'))} interactive demonstrations</strong>, and watch a
        demand curve fall out of it.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for what market demand does once it exists, and{' '}
        <Link href="/optimization" className="text-module hover:underline">
          Optimization
        </Link>{' '}
        for the mathematics of maximizing under a constraint.
      </p>
    </ModuleOverviewLayout>
  );
}
