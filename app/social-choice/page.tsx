import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SocialChoiceIcon } from '@/components/shared/ModuleIcons';
import { SOCIAL_CHOICE_PAGES } from '@/lib/social-choice-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Voting and Social Choice | MathAtlas',
  description:
    'Interactive social choice theory: Condorcet cycles, voting rules as maps, Arrow’s theorem, the median voter, strategic voting, apportionment and gerrymandering.',
  ...moduleShareMetadata('social-choice'),
};

export default function SocialChoiceOverview() {
  return (
    <ModuleOverviewLayout
      name="Voting and Social Choice"
      route="/social-choice"
      accentColor="indigo"
      icon={<SocialChoiceIcon size={64} />}
      pages={SOCIAL_CHOICE_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Every election turns many rankings into one result, and mathematics proves that no way of doing it is perfect. Find each rule’s flaw yourself through{' '}
        <strong>{demoCount(getModule('social-choice'))} interactive demonstrations</strong>, from a three-voter paradox to redrawing district lines.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/game-theory" className="text-module hover:underline">
          Game Theory
        </Link>{' '}
        for the strategy behind voting, and{' '}
        <Link href="/economic-geography" className="text-module hover:underline">
          Economic Geography
        </Link>{' '}
        for Hotelling’s competition along a line.
      </p>
    </ModuleOverviewLayout>
  );
}
