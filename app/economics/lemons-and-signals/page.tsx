import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Lemons and Signals | Economics Atlas',
  description:
    'Interactive information economics: Akerlof’s market for lemons, Spence signaling, screening, moral hazard and cheap talk.',
};

export default function LemonsAndSignalsOverview() {
  return (
    <EconomicsModuleOverview moduleId="lemons-and-signals">
      <p className="text-lg text-foreground/80">
        What happens to a market when the seller knows the car is a lemon and the buyer doesn’t? Explore hidden information and hidden actions through{' '}
        <strong>{totalDemos(getEconomicsModule('lemons-and-signals'))} interactive demonstrations</strong>, from markets that unravel to signals worth paying for.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/economics/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for how markets work when everyone knows the same things, and{' '}
        <Link href="/information-theory" className="text-module hover:underline">
          Information Theory
        </Link>{' '}
        for another way to measure what a signal tells you.
      </p>
    </EconomicsModuleOverview>
  );
}
