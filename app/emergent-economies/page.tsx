import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { EmergentRoom } from '@/components/EmergentEconomies/Room/EmergentRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { EmergentEconomiesIcon } from '@/components/shared/ModuleIcons';
import { EMERGENT_ECONOMIES_PAGES } from '@/lib/emergent-economies-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('emergent-economies'),
  description:
    'Give simulated households simple preferences and watch neighborhoods change. Explore how individual decisions can produce segregation and inequality.',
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
      room={<EmergentRoom />}
    >
      <p className="text-lg text-foreground/80">
        Nobody plans a segregated city, a fortune or a crowded bar. Watch them emerge from simple rules followed by many agents through{' '}
        <strong>{demoCount(getModule('emergent-economies'))} interactive demonstrations</strong>, and change one rule at a time to see what really drives the pattern.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/supply-and-demand">
          Supply and Demand
        </ModuleLink>{' '}
        for the markets these agents reinvent, and{' '}
        <ModuleLink href="/probability">
          Probability
        </ModuleLink>{' '}
        for random walks behind the yard-sale model.
      </p>
    </ModuleOverviewLayout>
  );
}
