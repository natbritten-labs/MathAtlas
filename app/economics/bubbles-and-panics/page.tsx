import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Bubbles and Panics | Economics Atlas',
  description:
    'Interactive financial instability: Keynes’s beauty contest, information cascades, bank runs, speculative bubbles and contagion in financial networks.',
};

export default function BubblesAndPanicsOverview() {
  return (
    <EconomicsModuleOverview moduleId="bubbles-and-panics">
      <p className="text-lg text-foreground/80">
        Manias and panics are made of people acting sensibly given what they can see. Watch crowds herd, prices balloon and banks fall like dominoes through{' '}
        <strong>{totalDemos(getEconomicsModule('bubbles-and-panics'))} interactive demonstrations</strong>, and find the small changes that stop them.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/game-theory" className="text-module hover:underline">
          Game Theory
        </Link>{' '}
        for the coordination games behind bank runs, and{' '}
        <Link href="/graph-theory" className="text-module hover:underline">
          Graph Theory
        </Link>{' '}
        for the networks contagion spreads through.
      </p>
    </EconomicsModuleOverview>
  );
}
