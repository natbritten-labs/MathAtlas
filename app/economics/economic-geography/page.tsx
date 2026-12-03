import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Economic Geography | Economics Atlas',
  description:
    'Interactive economic geography: von Thünen rings, Hotelling competition, Christaller central places, Krugman core–periphery, Zipf’s law and the gravity model of trade.',
};

export default function EconomicGeographyOverview() {
  return (
    <EconomicsModuleOverview moduleId="economic-geography">
      <p className="text-lg text-foreground/80">
        Why is anything where it is? Watch transport costs and the pull of other people arrange farms, shops and cities through{' '}
        <strong>{totalDemos(getEconomicsModule('economic-geography'))} interactive demonstrations</strong>, from rings of crops around a market town to the power law of city sizes.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/economics/social-choice" className="text-module hover:underline">
          Voting and Social Choice
        </Link>{' '}
        for the median voter, Hotelling’s idea in politics, and{' '}
        <Link href="/symmetry" className="text-module hover:underline">
          Symmetry
        </Link>{' '}
        for why hexagons tile the plane.
      </p>
    </EconomicsModuleOverview>
  );
}
