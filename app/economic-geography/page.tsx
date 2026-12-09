import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { EconomicGeographyIcon } from '@/components/shared/ModuleIcons';
import { ECONOMIC_GEOGRAPHY_PAGES } from '@/lib/economic-geography-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Economic Geography | MathAtlas',
  description:
    'Interactive economic geography: von Thünen rings, Hotelling competition, Christaller central places, Krugman core–periphery, Zipf’s law and the gravity model of trade.',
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
    >
      <p className="text-lg text-foreground/80">
        Why is anything where it is? Watch transport costs and the pull of other people arrange farms, shops and cities through{' '}
        <strong>{demoCount(getModule('economic-geography'))} interactive demonstrations</strong>, from rings of crops around a market town to the power law of city sizes.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/social-choice" className="text-module hover:underline">
          Voting and Social Choice
        </Link>{' '}
        for the median voter, Hotelling’s idea in politics, and{' '}
        <Link href="/symmetry" className="text-module hover:underline">
          Symmetry
        </Link>{' '}
        for why hexagons tile the plane.
      </p>
    </ModuleOverviewLayout>
  );
}
