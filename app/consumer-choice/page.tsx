import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ConsumerChoiceRoom } from '@/components/ConsumerChoice/Room/ConsumerChoiceRoom';
import { ConsumerChoiceIcon } from '@/components/shared/ModuleIcons';
import { CONSUMER_CHOICE_PAGES } from '@/lib/consumer-choice-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('consumer-choice'),
  description:
    'Move a budget line and find the best affordable bundle. Change a price to separate the income and substitution effects on demand.',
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
      room={<ConsumerChoiceRoom />}
    >
      <p className="text-lg text-foreground/80">
        You have a budget and more wants than it can cover. Explore how economists model that choice through{' '}
        <strong>{demoCount(getModule('consumer-choice'))} interactive demonstrations</strong>, and watch a
        demand curve fall out of it.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/supply-and-demand">
          Supply and Demand
        </ModuleLink>{' '}
        for what market demand does once it exists, and{' '}
        <ModuleLink href="/optimization">
          Optimization
        </ModuleLink>{' '}
        for the mathematics of maximizing under a constraint.
      </p>
    </ModuleOverviewLayout>
  );
}
