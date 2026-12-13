import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  FOUR_COLOR_THEOREM_PAGES,
  getTotalFourColorTheoremDemos,
} from '@/lib/four-color-theorem-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FourColorTheoremIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Four Color Theorem | MathAtlas',
  description:
    'Explore the four color theorem through interactive demonstrations. From map coloring to the computer-assisted proof.',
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
    >
      <p className="text-lg text-foreground/80">
        Explore one of mathematics&apos; most celebrated theorems through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/graph-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Graph Theory
        </Link>
        {' '}for the graph coloring framework the proof reduces to,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink>
        {' '}for the Jordan curve theorem and maps on other surfaces, and{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink>
        {' '}for <ModuleLink href="/proof-techniques/proof-by-cases">proof by cases</ModuleLink>, the style of the computer-assisted proof, and for{' '}
        <ModuleLink href="/proof-techniques/proofs-and-computers">proofs checked by computer</ModuleLink>.
      </p>
    </ModuleOverviewLayout>
  );
}
