import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Cycles and Chaos | Economics Atlas',
  description:
    'Interactive economic dynamics: the beer game and the bullwhip effect, the multiplier–accelerator, the Goodwin cycle, chaotic markets, the babysitting co-op and the Phillips machine.',
};

export default function CyclesAndChaosOverview() {
  return (
    <EconomicsModuleOverview moduleId="cycles-and-chaos">
      <p className="text-lg text-foreground/80">
        Economies rarely sit still. Watch feedback loops make supply chains whip, output oscillate and prices turn chaotic through{' '}
        <strong>{totalDemos(getEconomicsModule('cycles-and-chaos'))} interactive demonstrations</strong>, ending with an economy built out of water.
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
    </EconomicsModuleOverview>
  );
}
