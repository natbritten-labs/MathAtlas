import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LemonsAndSignalsIcon } from '@/components/shared/ModuleIcons';
import { LEMONS_AND_SIGNALS_PAGES } from '@/lib/lemons-and-signals-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Lemons and Signals | MathAtlas',
  description:
    'Interactive information economics: Akerlof’s market for lemons, Spence signaling, screening, moral hazard and cheap talk.',
  ...moduleShareMetadata('lemons-and-signals'),
};

export default function LemonsAndSignalsOverview() {
  return (
    <ModuleOverviewLayout
      name="Lemons and Signals"
      route="/lemons-and-signals"
      accentColor="orange"
      icon={<LemonsAndSignalsIcon size={64} />}
      pages={LEMONS_AND_SIGNALS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        What happens to a market when the seller knows the car is a lemon and the buyer doesn’t? Explore hidden information and hidden actions through{' '}
        <strong>{demoCount(getModule('lemons-and-signals'))} interactive demonstrations</strong>, from markets that unravel to signals worth paying for.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for how markets work when everyone knows the same things, and{' '}
        <Link href="/information-theory" className="text-module hover:underline">
          Information Theory
        </Link>{' '}
        for another way to measure what a signal tells you.
      </p>
    </ModuleOverviewLayout>
  );
}
