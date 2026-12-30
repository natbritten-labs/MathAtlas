import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  FOUR_COLOR_THEOREM_PAGES,
  getTotalFourColorTheoremDemos,
} from '@/lib/four-color-theorem-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FourColorRoom } from '@/components/FourColorTheorem/Room/FourColorRoom';
import { FourColorTheoremIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('four-color-theorem'),
  description:
    'Color a map, turn neighboring regions into a planar graph and try a Kempe chain swap. See how computers helped prove the four color theorem.',
  keywords: [
    'four color theorem',
    'map coloring',
    'planar graphs',
    'Kempe chains',
    'graph coloring',
    'chromatic polynomial',
    'Appel-Haken',
    'mathematics education',
  ],
  ...moduleShareMetadata('four-color-theorem'),
};

export default function FourColorTheoremOverview() {
  const totalDemos = getTotalFourColorTheoremDemos();

  return (
    <ModuleOverviewLayout
      name="Four Color Theorem"
      route="/four-color-theorem"
      accentColor="blue"
      icon={<FourColorTheoremIcon size={64} />}
      pages={FOUR_COLOR_THEOREM_PAGES}
      room={<FourColorRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/graph-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Graph Theory
        </Link>
        {' '}for the graph coloring framework the proof reduces to,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink>
        {' '}for the Jordan curve theorem and maps on other surfaces,{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink>
        {' '}for <ModuleLink href="/proof-techniques/proof-by-cases">proof by cases</ModuleLink>, the style of the computer-assisted proof, and for{' '}
        <ModuleLink href="/proof-techniques/proofs-and-computers">proofs checked by computer</ModuleLink>, and{' '}
        <ModuleLink href="/coloring-the-plane">Coloring the Plane</ModuleLink>
        {' '}for a different problem, in which points one unit apart must differ.
      </p>
    </ModuleOverviewLayout>
  );
}
