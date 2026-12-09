import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { EmergentEconomiesIcon } from '@/components/shared/ModuleIcons';
import { EMERGENT_ECONOMIES_PAGES } from '@/lib/emergent-economies-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Emergent Economies | MathAtlas',
  description:
    'Agent-based economics: Schelling segregation, the yard-sale model of wealth, Sugarscape, and the El Farol bar problem.',
  ...moduleShareMetadata('emergent-economies'),
};

export default function EmergentEconomiesOverview() {
  return (
    <ModuleOverviewLayout
      name="Emergent Economies"
      route="/emergent-economies"
      accentColor="cyan"
      icon={<EmergentEconomiesIcon size={64} />}
      pages={EMERGENT_ECONOMIES_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Nobody plans a segregated city, a fortune or a crowded bar. Watch them emerge from simple rules followed by many agents through{' '}
        <strong>{demoCount(getModule('emergent-economies'))} interactive demonstrations</strong>, and change one rule at a time to see what really drives the pattern.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for the markets these agents reinvent, and{' '}
        <Link href="/probability" className="text-module hover:underline">
          Probability
        </Link>{' '}
        for random walks behind the yard-sale model.
      </p>
    </ModuleOverviewLayout>
  );
}
