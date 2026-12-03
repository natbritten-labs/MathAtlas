import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Emergent Economies | Economics Atlas',
  description:
    'Agent-based economics: Schelling segregation, the yard-sale model of wealth, Sugarscape, and the El Farol bar problem.',
};

export default function EmergentEconomiesOverview() {
  return (
    <EconomicsModuleOverview moduleId="emergent-economies">
      <p className="text-lg text-foreground/80">
        Nobody plans a segregated city, a fortune or a crowded bar. Watch them emerge from simple rules followed by many agents through{' '}
        <strong>{totalDemos(getEconomicsModule('emergent-economies'))} interactive demonstrations</strong>, and change one rule at a time to see what really drives the pattern.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/economics/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for the markets these agents reinvent, and{' '}
        <Link href="/probability" className="text-module hover:underline">
          Probability
        </Link>{' '}
        for random walks behind the yard-sale model.
      </p>
    </EconomicsModuleOverview>
  );
}
