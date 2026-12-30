import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GameTheoryRoom } from '@/components/GameTheory/Room/GameTheoryRoom';
import { GameTheoryIcon } from '@/components/shared/ModuleIcons';
import { GAME_THEORY_PAGES } from '@/lib/game-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('game-theory'),
  description:
    'Find every Nash equilibrium of a game you type, play a poker solver trained in your browser, run a prisoner’s dilemma tournament and beat a perfect player at Nim.',
  keywords: [
    'game theory',
    'Nash equilibrium',
    'Nash equilibrium calculator',
    'prisoner’s dilemma',
    'payoff matrix',
    'mixed strategy',
    'minimax theorem',
    'zero-sum game',
    'penalty kicks game theory',
    'stag hunt',
    'focal point',
    'correlated equilibrium',
    'backward induction',
    'subgame perfect equilibrium',
    'centipede game',
    'Kuhn poker',
    'Leduc hold’em',
    'counterfactual regret minimization',
    'Axelrod tournament',
    'tit for tat',
    'zero-determinant strategies',
    'folk theorem',
    'evolutionary game theory',
    'replicator dynamics',
    'tragedy of the commons',
    'Braess’s paradox',
    'price of anarchy',
    'Nash bargaining',
    'ultimatum game',
    'Shapley value',
    'core',
    'voting power',
    'mechanism design',
    'cake cutting',
    'Nim',
    'Sprague–Grundy theorem',
    'Hackenbush',
    'surreal numbers',
    'Hex',
    'Chomp',
  ],
  ...moduleShareMetadata('game-theory'),
};

export default function GameTheoryOverview() {
  return (
    <ModuleOverviewLayout name="Game Theory" route="/game-theory" accentColor="emerald" icon={<GameTheoryIcon size={64} />} pages={GAME_THEORY_PAGES} room={<GameTheoryRoom />}>
      <p className="text-lg text-foreground/80">
        What should you do when the best move depends on what someone else does, and they are thinking the same about you? Game theory turns that question into arithmetic. Here the arithmetic is done live, across{' '}
        <strong>{demoCount(getModule('game-theory'))} interactive demonstrations</strong>, on games you can change. Type any payoffs and see every equilibrium in exact fractions. Play rock, paper, scissors against a program that hunts for your habits, and poker
        against one that taught itself on this page. Enter a tournament, empty a fishing ground, open a road that makes everybody late, divide a cake, and try to beat a perfect player at Nim.
      </p>
      <p className="mt-3 text-foreground/80">
        An equilibrium is a claim that nobody gains by switching alone. It is not a forecast, a piece of advice or the best that could happen, so wherever people have been tested, their behaviour is shown beside the theory.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/probability">Probability</ModuleLink> for chances and averages,{' '}
        <ModuleLink href="/optimization">Optimization</ModuleLink> for the linear programming behind zero-sum games,{' '}
        <ModuleLink href="/auctions-and-market-design">Auctions and Market Design</ModuleLink> for auctions and stable matching,{' '}
        <ModuleLink href="/social-choice">Voting and Social Choice</ModuleLink> for strategic voting,{' '}
        <ModuleLink href="/lemons-and-signals">Lemons and Signals</ModuleLink> for games where one side knows more,{' '}
        <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> for programs that learn by playing,{' '}
        <ModuleLink href="/number-systems">Number Systems</ModuleLink> for the surreal numbers, and{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for how hard such problems are.
      </p>
    </ModuleOverviewLayout>
  );
}
