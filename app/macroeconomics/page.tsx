import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { MacroeconomicsRoom } from '@/components/Macroeconomics/Room/MacroeconomicsRoom';
import { MacroeconomicsIcon } from '@/components/shared/ModuleIcons';
import { MACROECONOMICS_PAGES } from '@/lib/macroeconomics-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('macroeconomics'),
  description:
    'Track output, inflation and unemployment through a business cycle. Test how interest rates and government spending affect a model economy.',
  keywords: [
    'macroeconomics',
    'GDP',
    'CPI',
    'inflation',
    'unemployment',
    'business cycle',
    'recession',
    'Sahm rule',
    'money creation',
    'money multiplier',
    'federal funds rate',
    'Taylor rule',
    'quantity theory of money',
    'hyperinflation',
    'Phillips curve',
    'aggregate demand',
    'fiscal multiplier',
    'crowding out',
    'Volcker',
    'government debt',
    'r minus g',
    'Great Depression',
    'Great Recession',
    'exchange rates',
    'impossible trinity',
  ],
  ...moduleShareMetadata('macroeconomics'),
};

export default function MacroeconomicsOverview() {
  return (
    <ModuleOverviewLayout
      name="Macroeconomics"
      route="/macroeconomics"
      accentColor="blue"
      icon={<MacroeconomicsIcon size={64} />}
      pages={MACROECONOMICS_PAGES}
      room={<MacroeconomicsRoom />}
    >
      <p className="text-lg text-foreground/80">
        How do you measure a whole economy, and what can anyone do when it stalls or overheats? This module answers
        with the numbers themselves: real US data from the Bureau of Economic Analysis, the Bureau of Labor Statistics
        and the Federal Reserve, from 1913 to the latest release. Its{' '}
        <strong>{demoCount(getModule('macroeconomics'))} interactive demonstrations</strong> let you build your own
        CPI basket, watch a bank create money by making a loan, set a Taylor rule and replay half a century of history
        with it in charge, start a hyperinflation, drive a debt simulator, and put 1929, 2008 and 2020 on the same axes.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/cycles-and-chaos">
          Cycles and Chaos
        </ModuleLink>{' '}
        for the multiplier–accelerator, the babysitting co-op and the Phillips machine,{' '}
        <ModuleLink href="/bubbles-and-panics">
          Bubbles and Panics
        </ModuleLink>{' '}
        for bank runs and financial contagion,{' '}
        <ModuleLink href="/statistics">
          Statistics
        </ModuleLink>{' '}
        for the regression behind Okun’s law and the Phillips curve,{' '}
        <ModuleLink href="/finance">
          Finance
        </ModuleLink>{' '}
        for what interest rates and inflation do to loans, bonds and savings, and{' '}
        <ModuleLink href="/supply-and-demand">
          Supply and Demand
        </ModuleLink>{' '}
        for the single markets that the aggregates add up.
      </p>
    </ModuleOverviewLayout>
  );
}
