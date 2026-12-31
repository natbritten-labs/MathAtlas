import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SocialChoiceRoom } from '@/components/SocialChoice/Room/SocialChoiceRoom';
import { SocialChoiceIcon } from '@/components/shared/ModuleIcons';
import { SOCIAL_CHOICE_PAGES } from '@/lib/social-choice-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('social-choice'),
  description:
    'Run one election under different voting rules and see who wins. Explore strategic voting, Condorcet cycles and the effects of district boundaries.',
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
      room={<SocialChoiceRoom />}
    >
      <p className="text-lg text-foreground/80">
        Every election turns many rankings into one result, and mathematics proves that no way of doing it is perfect. Find each rule’s flaw yourself through{' '}
        <strong>{demoCount(getModule('social-choice'))} interactive demonstrations</strong>, from a three-voter paradox to redrawing district lines.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/game-theory">
          Game Theory
        </ModuleLink>{' '}
        for the strategy behind voting, and{' '}
        <ModuleLink href="/economic-geography">
          Economic Geography
        </ModuleLink>{' '}
        for Hotelling’s competition along a line.
      </p>
    </ModuleOverviewLayout>
  );
}
