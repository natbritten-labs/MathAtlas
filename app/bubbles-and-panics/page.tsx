import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { PanicsRoom } from '@/components/BubblesAndPanics/Room/PanicsRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { BubblesAndPanicsIcon } from '@/components/shared/ModuleIcons';
import { BUBBLES_AND_PANICS_PAGES } from '@/lib/bubbles-and-panics-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('bubbles-and-panics'),
  description:
    'Simulate a bank run and watch financial trouble spread between banks. See how people following one another can set off a speculative bubble.',
  ...moduleShareMetadata('bubbles-and-panics'),
};

export default function BubblesAndPanicsOverview() {
  return (
    <ModuleOverviewLayout
      name="Bubbles and Panics"
      route="/bubbles-and-panics"
      accentColor="rose"
      icon={<BubblesAndPanicsIcon size={64} />}
      pages={BUBBLES_AND_PANICS_PAGES}
      room={<PanicsRoom />}
    >
      <p className="text-lg text-foreground/80">
        Manias and panics are made of people acting sensibly given what they can see. Watch crowds herd, prices balloon and banks fall like dominoes through{' '}
        <strong>{demoCount(getModule('bubbles-and-panics'))} interactive demonstrations</strong>, and find the small changes that stop them.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/game-theory">
          Game Theory
        </ModuleLink>{' '}
        for the coordination games behind bank runs,{' '}
        <ModuleLink href="/finance">
          Finance
        </ModuleLink>{' '}
        for how stocks are valued and how borrowing multiplies losses, and{' '}
        <ModuleLink href="/graph-theory">
          Graph Theory
        </ModuleLink>{' '}
        for the networks contagion spreads through.
      </p>
    </ModuleOverviewLayout>
  );
}
