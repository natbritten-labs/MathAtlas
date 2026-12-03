import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsModuleOverview } from '@/components/Economics/EconomicsModuleOverview';
import { getEconomicsModule, totalDemos } from '@/lib/economics/atlas';

export const metadata: Metadata = {
  title: 'Voting and Social Choice | Economics Atlas',
  description:
    'Interactive social choice theory: Condorcet cycles, voting rules as maps, Arrow’s theorem, the median voter, strategic voting, apportionment and gerrymandering.',
};

export default function SocialChoiceOverview() {
  return (
    <EconomicsModuleOverview moduleId="social-choice">
      <p className="text-lg text-foreground/80">
        Every election turns many rankings into one result, and mathematics proves that no way of doing it is perfect. Find each rule’s flaw yourself through{' '}
        <strong>{totalDemos(getEconomicsModule('social-choice'))} interactive demonstrations</strong>, from a three-voter paradox to redrawing district lines.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/game-theory" className="text-module hover:underline">
          Game Theory
        </Link>{' '}
        for the strategy behind voting, and{' '}
        <Link href="/economics/economic-geography" className="text-module hover:underline">
          Economic Geography
        </Link>{' '}
        for Hotelling’s competition along a line.
      </p>
    </EconomicsModuleOverview>
  );
}
