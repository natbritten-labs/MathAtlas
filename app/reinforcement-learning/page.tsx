import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { RL_PAGES, getTotalRLDemos } from '@/lib/reinforcement-learning-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ReinforcementLearningIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Reinforcement Learning | MathAtlas',
  description:
    'How agents learn from reward. Multi-armed bandits, Markov decision processes, the Bellman equations, temporal-difference learning, function approximation, policy gradients, deep Q-learning, planning with Monte Carlo tree search, and learning rewards from human preferences, with agents that train live in the browser.',
  keywords: [
    'reinforcement learning',
    'multi-armed bandit',
    'UCB',
    'Thompson sampling',
    'Markov decision process',
    'Bellman equation',
    'value iteration',
    'policy iteration',
    'temporal-difference learning',
    'Q-learning',
    'SARSA',
    'eligibility traces',
    'tile coding',
    'policy gradient',
    'REINFORCE',
    'PPO',
    'deep Q-network',
    'Monte Carlo tree search',
    'RLHF',
    'reward hacking',
  ],
  openGraph: {
    title: 'Reinforcement Learning - Learning from Reward',
    description:
      'Bandits, MDPs, Bellman equations, TD learning, policy gradients, deep Q-learning, MCTS and RLHF, with agents that learn live in your browser.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Reinforcement Learning - Learning from Reward',
    description: 'No teacher, only a reward signal. Watch agents learn while you watch.',
  },
};

export default function ReinforcementLearningOverview() {
  const totalDemos = getTotalRLDemos();

  return (
    <ModuleOverviewLayout
      name="Reinforcement Learning"
      route="/reinforcement-learning"
      accentColor="orange"
      icon={<ReinforcementLearningIcon size={64} />}
      pages={RL_PAGES}
    >
      <p className="text-lg text-foreground/80">
        No teacher gives the right answers. An agent acts, the world responds, and a single number
        &mdash; the reward &mdash; says how well it did. Reinforcement learning is the mathematics of
        turning that number into behaviour. In this module&rsquo;s{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, the agents learn live in your browser.
        Play slot machines against Thompson sampling. Raise a landscape of values out of a gridworld.
        Watch Q-learning and SARSA take different routes past a cliff. See a car learn to climb a
        mountain and a network learn to balance a pole. Then watch a DQN learn a game from pixels,
        play Connect Four against tree search, and teach a reward model your own preferences.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/machine-learning" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Machine Learning
        </Link>
        {' '}for gradient descent and backpropagation,{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for Markov chains and expectations, and{' '}
        <Link href="/game-theory" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Game Theory
        </Link>
        {' '}for minimax and equilibria.
      </p>
    </ModuleOverviewLayout>
  );
}
