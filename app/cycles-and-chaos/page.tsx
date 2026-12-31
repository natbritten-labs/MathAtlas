import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { CyclesRoom } from '@/components/CyclesAndChaos/Room/CyclesRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CyclesAndChaosIcon } from '@/components/shared/ModuleIcons';
import { CYCLES_AND_CHAOS_PAGES } from '@/lib/cycles-and-chaos-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('cycles-and-chaos'),
  description:
    'Run a supply chain and see a small change in orders grow upstream. Explore how delays and feedback can turn a steady market into a cycle.',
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
      room={<CyclesRoom />}
    >
      <p className="text-lg text-foreground/80">
        Economies rarely sit still. Watch feedback loops make supply chains whip, output oscillate and prices turn chaotic through{' '}
        <strong>{demoCount(getModule('cycles-and-chaos'))} interactive demonstrations</strong>, ending with an economy built out of water.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/diff-equations">
          Differential Equations
        </ModuleLink>{' '}
        for the phase portraits behind these cycles,{' '}
        <ModuleLink href="/chaos">Chaos</ModuleLink>{' '}
        for how to tell chaos from chance, and{' '}
        <ModuleLink href="/fractals">
          Fractals
        </ModuleLink>{' '}
        for the bifurcation diagram.
      </p>
    </ModuleOverviewLayout>
  );
}
