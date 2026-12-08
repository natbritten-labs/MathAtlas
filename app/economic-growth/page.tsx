import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { EconomicGrowthIcon } from '@/components/shared/ModuleIcons';
import { ECONOMIC_GROWTH_PAGES } from '@/lib/economic-growth-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Economic Growth | MathAtlas',
  description:
    'Interactive economic growth on real long-run data: the hockey stick of income per person, the Malthusian trap, the Solow model, convergence, growth accounting, Romer’s ideas, institutions, the demographic transition and the future of growth.',
  ...moduleShareMetadata('economic-growth'),
};

export default function EconomicGrowthOverview() {
  return (
    <ModuleOverviewLayout
      name="Economic Growth"
      route="/economic-growth"
      accentColor="emerald"
      icon={<EconomicGrowthIcon size={64} />}
      pages={ECONOMIC_GROWTH_PAGES}
    >
      <p className="text-lg text-foreground/80">
        For almost all of history nearly everyone was poor. Then, around 1800, income per person in a few countries began to climb, and it has not
        stopped. Find out why through <strong>{demoCount(getModule('economic-growth'))} interactive demonstrations</strong>, most of them
        on real data from the Maddison Project, the Penn World Table and the World Bank.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/economic-geography" className="text-module hover:underline">
          Economic Geography
        </Link>{' '}
        for why industry and people crowd into a few places,{' '}
        <Link href="/emergent-economies" className="text-module hover:underline">
          Emergent Economies
        </Link>{' '}
        for how fair exchanges pile wealth into a few hands,{' '}
        <Link href="/statistics" className="text-module hover:underline">
          Statistics
        </Link>{' '}
        for the regression behind every scatterplot here, and{' '}
        <Link href="/diff-equations" className="text-module hover:underline">
          Differential Equations
        </Link>{' '}
        for the phase lines that the Solow and Malthus models live on.
      </p>
      <p className="text-xs text-muted-foreground mt-3">
        Data: Maddison Project Database 2023 (Bolt and van Zanden 2024), Penn World Table 11.0 (Feenstra, Inklaar and Timmer 2015) and World Bank World
        Development Indicators, all CC BY 4.0; replication data from Acemoglu, Johnson and Robinson (2001, 2002, 2012).
      </p>
    </ModuleOverviewLayout>
  );
}
