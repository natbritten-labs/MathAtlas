import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FirmsAndMarketsIcon } from '@/components/shared/ModuleIcons';
import { FIRMS_AND_MARKETS_PAGES } from '@/lib/firms-and-markets-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Firms and Markets | MathAtlas',
  description:
    'Interactive theory of the firm: production, cost curves, perfect competition, monopoly, oligopoly and monopolistic competition.',
  ...moduleShareMetadata('firms-and-markets'),
};

export default function FirmsAndMarketsOverview() {
  return (
    <ModuleOverviewLayout
      name="Firms and Markets"
      route="/firms-and-markets"
      accentColor="emerald"
      icon={<FirmsAndMarketsIcon size={64} />}
      pages={FIRMS_AND_MARKETS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Every firm asks how much to make and what to charge. Explore how the answer depends on costs and on rivals
        through <strong>{demoCount(getModule('firms-and-markets'))} interactive demonstrations</strong>, from
        a workshop hiring its first worker to a cartel deciding whether to cheat.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for the market a competitive firm sells into, and{' '}
        <Link href="/game-theory" className="text-module hover:underline">
          Game Theory
        </Link>{' '}
        for the strategy behind oligopoly.
      </p>
    </ModuleOverviewLayout>
  );
}
