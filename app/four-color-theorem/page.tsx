import Link from 'next/link';
import type { Metadata } from 'next';
import {
  FOUR_COLOR_THEOREM_PAGES,
  getTotalFourColorTheoremDemos,
} from '@/lib/four-color-theorem-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FourColorTheoremIcon } from '@/components/shared/ModuleIcons';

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
  openGraph: {
    title: 'Four Color Theorem - Interactive Learning',
    description:
      'Master the four color theorem through interactive demonstrations. From map coloring to the computer-assisted proof.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Four Color Theorem - Interactive Learning',
    description:
      'Learn the four color theorem through interactive visualization and hands-on exploration.',
  },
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
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for the planarity that makes four colors enough, and{' '}
        <Link href="/proof-techniques" className="text-teal-600 dark:text-teal-400 hover:underline">
          Proof Techniques
        </Link>
        {' '}for the case-analysis style of the computer-assisted proof.
      </p>
    </ModuleOverviewLayout>
  );
}
