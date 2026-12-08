import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SupplyAndDemandIcon } from '@/components/shared/ModuleIcons';
import { SUPPLY_AND_DEMAND_PAGES } from '@/lib/supply-and-demand-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Supply and Demand | MathAtlas',
  description:
    'Interactive supply and demand: demand and supply curves, market equilibrium, elasticity, surplus, price controls and tax incidence.',
  ...moduleShareMetadata('supply-and-demand'),
};

export default function SupplyAndDemandOverview() {
  return (
    <ModuleOverviewLayout
      name="Supply and Demand"
      route="/supply-and-demand"
      accentColor="amber"
      icon={<SupplyAndDemandIcon size={64} />}
      pages={SUPPLY_AND_DEMAND_PAGES}
    >
      <p className="text-lg text-foreground/80">
        How do millions of buyers and sellers, none of them in charge, settle on a price? Explore it through{' '}
        <strong>{demoCount(getModule('supply-and-demand'))} interactive demonstrations</strong>, from a
        single buyer’s willingness to pay to the hidden cost of a tax.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/consumer-choice" className="text-module hover:underline">
          Consumer Choice
        </Link>{' '}
        for where demand curves come from, and{' '}
        <Link href="/firms-and-markets" className="text-module hover:underline">
          Firms and Markets
        </Link>{' '}
        for where supply curves come from.
      </p>
    </ModuleOverviewLayout>
  );
}
