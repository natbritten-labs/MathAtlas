import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CyclesAndChaosIcon } from '@/components/shared/ModuleIcons';
import { CYCLES_AND_CHAOS_PAGES } from '@/lib/cycles-and-chaos-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Cycles and Chaos | MathAtlas',
  description:
    'Interactive economic dynamics: the beer game and the bullwhip effect, the multiplier–accelerator, the Goodwin cycle, chaotic markets, the babysitting co-op and the Phillips machine.',
  ...moduleShareMetadata('cycles-and-chaos'),
};

export default function CyclesAndChaosOverview() {
  return (
    <ModuleOverviewLayout
      name="Cycles and Chaos"
      route="/cycles-and-chaos"
      accentColor="fuchsia"
      icon={<CyclesAndChaosIcon size={64} />}
      pages={CYCLES_AND_CHAOS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Economies rarely sit still. Watch feedback loops make supply chains whip, output oscillate and prices turn chaotic through{' '}
        <strong>{demoCount(getModule('cycles-and-chaos'))} interactive demonstrations</strong>, ending with an economy built out of water.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/diff-equations" className="text-module hover:underline">
          Differential Equations
        </Link>{' '}
        for the phase portraits behind these cycles, and{' '}
        <Link href="/fractals" className="text-module hover:underline">
          Fractals
        </Link>{' '}
        for the bifurcation diagram.
      </p>
    </ModuleOverviewLayout>
  );
}
