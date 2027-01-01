import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LemonsAndSignalsRoom } from '@/components/LemonsAndSignals/Room/LemonsAndSignalsRoom';
import { LemonsAndSignalsIcon } from '@/components/shared/ModuleIcons';
import { LEMONS_AND_SIGNALS_PAGES } from '@/lib/lemons-and-signals-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('lemons-and-signals'),
  description:
    'Change what buyers know about used cars and see which sellers stay in the market. Explore adverse selection, signaling and moral hazard.',
  ...moduleShareMetadata('lemons-and-signals'),
};

export default function LemonsAndSignalsOverview() {
  return (
    <ModuleOverviewLayout
      name="Lemons and Signals"
      route="/lemons-and-signals"
      accentColor="orange"
      icon={<LemonsAndSignalsIcon size={64} />}
      room={<LemonsAndSignalsRoom />}
      pages={LEMONS_AND_SIGNALS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        What happens to a market when the seller knows the car is a lemon and the buyer doesn’t? Explore hidden information and hidden actions through{' '}
        <strong>{demoCount(getModule('lemons-and-signals'))} interactive demonstrations</strong>, from markets that unravel to signals worth paying for.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/supply-and-demand">
          Supply and Demand
        </ModuleLink>{' '}
        for how markets work when everyone knows the same things, and{' '}
        <ModuleLink href="/information-theory">
          Information Theory
        </ModuleLink>{' '}
        for another way to measure what a signal tells you.
      </p>
    </ModuleOverviewLayout>
  );
}
