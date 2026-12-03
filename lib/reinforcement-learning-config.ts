/**
 * Reinforcement Learning module configuration.
 *
 * Nine lessons, three demos each. The agents in the demos learn live in the
 * browser: bandits, gridworlds, mountain car, CartPole, a small DQN, MCTS and
 * a reward model fitted to the reader's own preferences.
 */

interface ReinforcementLearningPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const RL_PAGES: ReinforcementLearningPageInfo[] = [
  {
    slug: 'explore-or-exploit',
    title: 'Explore or Exploit',
    shortTitle: 'Bandits',
    description:
      'A row of slot machines with unknown payouts. Play them yourself, then race ε-greedy, UCB and Thompson sampling and watch regret grow like log t.',
    demoCount: 3,
  },
  {
    slug: 'markov-decision-processes',
    title: 'Markov Decision Processes',
    shortTitle: 'MDPs',
    description:
      'States, actions, slippery transitions and rewards. Build a world, turn the discount factor and watch the best route change, and see a value as the average of a thousand futures.',
    demoCount: 3,
  },
  {
    slug: 'bellman-equations',
    title: 'The Bellman Equations',
    shortTitle: 'Bellman',
    description:
      'Value iteration raises a landscape of values out of the goal. Policy iteration flips arrows until none change, and the Bellman operator squeezes every guess toward one fixed point.',
    demoCount: 3,
  },
  {
    slug: 'learning-from-experience',
    title: 'Learning from Experience',
    shortTitle: 'TD Learning',
    description:
      'No model, only experience. Monte Carlo against temporal-difference learning, Q-learning against SARSA on the cliff, and eligibility traces that pass credit down a trail.',
    demoCount: 3,
  },
  {
    slug: 'function-approximation',
    title: 'Function Approximation',
    shortTitle: 'Approximation',
    description:
      'Too many states for a table. Tile coding generalises between nearby states, a car learns to climb a mountain, and Baird’s counterexample shows learning blow up.',
    demoCount: 3,
  },
  {
    slug: 'policy-gradients',
    title: 'Policy Gradients',
    shortTitle: 'Policy Gradients',
    description:
      'Adjust the policy itself, uphill in expected reward. Noisy REINFORCE estimates and the baseline that tames them, a pole balanced by a network trained in your browser, and trust regions.',
    demoCount: 3,
  },
  {
    slug: 'deep-q-learning',
    title: 'Deep Q-Learning',
    shortTitle: 'Deep Q',
    description:
      'A neural network learns a game from pixels while you watch. Experience replay and target networks keep it stable, and Double Q-learning stops it overrating itself.',
    demoCount: 3,
  },
  {
    slug: 'planning-and-search',
    title: 'Planning and Search',
    shortTitle: 'Planning',
    description:
      'Learn a model, then plan with it. Dyna-Q finds a shortcut, Monte Carlo tree search plays Connect Four against you, and self-play teaches noughts and crosses from nothing.',
    demoCount: 3,
  },
  {
    slug: 'rewards-and-preferences',
    title: 'Rewards and Preferences',
    shortTitle: 'Rewards',
    description:
      'Agents optimise exactly what you reward. Watch one exploit a loophole, teach a reward model from your own preferences, and see how a KL leash limits over-optimisation.',
    demoCount: 3,
  },
];

export function getRLPageInfo(slug: string): ReinforcementLearningPageInfo | undefined {
  return RL_PAGES.find((p) => p.slug === slug);
}

function getRLPageIndex(slug: string): number {
  return RL_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousRLPage(slug: string): ReinforcementLearningPageInfo | null {
  const index = getRLPageIndex(slug);
  return index > 0 ? RL_PAGES[index - 1] : null;
}

export function getNextRLPage(slug: string): ReinforcementLearningPageInfo | null {
  const index = getRLPageIndex(slug);
  return index >= 0 && index < RL_PAGES.length - 1 ? RL_PAGES[index + 1] : null;
}

export function getTotalRLDemos(): number {
  return RL_PAGES.reduce((sum, p) => sum + p.demoCount, 0);
}
