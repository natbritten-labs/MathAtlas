import Link from 'next/link';
import type { Metadata } from 'next';
import { GAME_THEORY_PAGES, getTotalGameTheoryDemos } from '@/lib/game-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GameTheoryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Game Theory | MathAtlas',
  description:
    'Interactive exploration of Game Theory — from payoff matrices and Nash equilibria to evolutionary dynamics, auctions, and combinatorial games.',
  keywords: [
    'game theory',
    'nash equilibrium',
    'prisoner dilemma',
    'auction theory',
    'evolutionary game theory',
    'matching',
    'nim',
    'mathematics education',
  ],
  openGraph: {
    title: 'Game Theory - Interactive Learning',
    description: 'Explore Game Theory through interactive demonstrations.',
    type: 'website',
    siteName: 'MathAtlas',
  },
};

export default function GameTheoryOverview() {
  const totalDemos = getTotalGameTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Game Theory"
      route="/game-theory"
      accentColor="emerald"
      icon={<GameTheoryIcon size={64} />}
      pages={GAME_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Explore strategic interaction through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. From classic
        dilemmas to evolutionary dynamics and auction design.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for mixed strategies and expected payoffs,{' '}
        <Link href="/optimization" className="text-amber-600 dark:text-amber-400 hover:underline">
          Optimization
        </Link>
        {' '}for finding Nash equilibria via constraints, and{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for the matrix games and minimax theorem.
      </p>
    </ModuleOverviewLayout>
  );
}
