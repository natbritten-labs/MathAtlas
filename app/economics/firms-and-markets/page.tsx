import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Firms and Markets | Economics Atlas',
  description:
    'Interactive theory of the firm: production, cost curves, perfect competition, monopoly, oligopoly and monopolistic competition.',
};

export default function FirmsAndMarketsOverview() {
  return (
    <EconomicsModuleOverview moduleId="firms-and-markets">
      <p className="text-lg text-foreground/80">
        Every firm asks how much to make and what to charge. Explore how the answer depends on costs and on rivals
        through <strong>{totalDemos(getEconomicsModule('firms-and-markets'))} interactive demonstrations</strong>, from
        a workshop hiring its first worker to a cartel deciding whether to cheat.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/economics/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for the market a competitive firm sells into, and{' '}
        <Link href="/game-theory" className="text-module hover:underline">
          Game Theory
        </Link>{' '}
        for the strategy behind oligopoly.
      </p>
    </EconomicsModuleOverview>
  );
}
