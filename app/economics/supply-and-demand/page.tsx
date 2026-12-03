import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Supply and Demand | Economics Atlas',
  description:
    'Interactive supply and demand: demand and supply curves, market equilibrium, elasticity, surplus, price controls and tax incidence.',
};

export default function SupplyAndDemandOverview() {
  return (
    <EconomicsModuleOverview moduleId="supply-and-demand">
      <p className="text-lg text-foreground/80">
        How do millions of buyers and sellers, none of them in charge, settle on a price? Explore it through{' '}
        <strong>{totalDemos(getEconomicsModule('supply-and-demand'))} interactive demonstrations</strong>, from a
        single buyer’s willingness to pay to the hidden cost of a tax.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/economics/consumer-choice" className="text-module hover:underline">
          Consumer Choice
        </Link>{' '}
        for where demand curves come from, and{' '}
        <Link href="/economics/firms-and-markets" className="text-module hover:underline">
          Firms and Markets
        </Link>{' '}
        for where supply curves come from.
      </p>
    </EconomicsModuleOverview>
  );
}
