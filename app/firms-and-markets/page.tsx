import { FirmsAndMarketsRoom } from '@/components/FirmsAndMarkets/Room/FirmsAndMarketsRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FirmsAndMarketsIcon } from '@/components/shared/ModuleIcons';
import { FIRMS_AND_MARKETS_PAGES } from '@/lib/firms-and-markets-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('firms-and-markets'),
  description:
    'Change production costs and compare how competitive firms and monopolies choose output. Explore how market structure shapes prices and profits.',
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
      room={<FirmsAndMarketsRoom />}
    >
      <p className="text-lg text-foreground/80">
        Every firm asks how much to make and what to charge. Explore how the answer depends on costs and on rivals
        through <strong>{demoCount(getModule('firms-and-markets'))} interactive demonstrations</strong>, from
        a workshop hiring its first worker to a cartel deciding whether to cheat.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/supply-and-demand">
          Supply and Demand
        </ModuleLink>{' '}
        for the market a competitive firm sells into, and{' '}
        <ModuleLink href="/game-theory">
          Game Theory
        </ModuleLink>{' '}
        for the strategy behind oligopoly.
      </p>
    </ModuleOverviewLayout>
  );
}
