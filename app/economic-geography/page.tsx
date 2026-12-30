import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { GeographyRoom } from '@/components/EconomicGeography/Room/GeographyRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { EconomicGeographyIcon } from '@/components/shared/ModuleIcons';
import { ECONOMIC_GEOGRAPHY_PAGES } from '@/lib/economic-geography-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('economic-geography'),
  description:
    'Where should two competing shops set up? Move them along a street, then explore how distance shapes land prices, city size and trade.',
  ...moduleShareMetadata('economic-geography'),
};

export default function EconomicGeographyOverview() {
  return (
    <ModuleOverviewLayout
      name="Economic Geography"
      route="/economic-geography"
      accentColor="teal"
      icon={<EconomicGeographyIcon size={64} />}
      pages={ECONOMIC_GEOGRAPHY_PAGES}
      room={<GeographyRoom />}
    >
      <p className="text-lg text-foreground/80">
        Why is anything where it is? Watch transport costs and the pull of other people arrange farms, shops and cities through{' '}
        <strong>{demoCount(getModule('economic-geography'))} interactive demonstrations</strong>, from rings of crops around a market town to the power law of city sizes.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/social-choice">
          Voting and Social Choice
        </ModuleLink>{' '}
        for the median voter, Hotelling’s idea in politics, and{' '}
        <ModuleLink href="/symmetry">
          Symmetry
        </ModuleLink>{' '}
        for why hexagons tile the plane.
      </p>
    </ModuleOverviewLayout>
  );
}
