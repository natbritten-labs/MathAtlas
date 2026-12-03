'use client';

import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MarkovChainDemo } from '@/components/Probability/MarkovChains/MarkovChainDemo';
import { StationaryDistributionDemo } from '@/components/Probability/MarkovChains/StationaryDistributionDemo';
import { RandomWalkGraphDemo } from '@/components/Probability/MarkovChains/RandomWalkGraphDemo';

export default function MarkovChainsPage() {
  return (
    <ProbabilityPageLayout slug="markov-chains">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Markov Chains
        </h2>
        <p className="text-foreground/80">
          A Markov chain hops from state to state, and only the current state decides where it goes
          next. Watch one wander, settle into a long-run balance, and walk a graph.
        </p>
      </section>

      {/* Demo 1: Markov Chain Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Interactive Markov Chain
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a preset chain and watch the particle hop along the labeled arrows. The histogram
          shows where it spends its time; in Gambler&apos;s Ruin, see the end states trap it.
        </p>
        <MarkovChainDemo />
        <DeepDive title="Interactive Markov Chain" accentColor="amber">
          <p>
            A <strong>Markov chain</strong> is a stochastic process that hops between a finite
            set of states, where the probability of the next state depends only on the current
            state -- not on the history of how we got here. This is the <strong>memoryless
            property</strong> (or Markov property): the future is conditionally independent of
            the past given the present.
          </p>
          <p>
            Markov chains model everything from weather patterns and web page navigation to
            genetic drift and financial markets. In this lesson, you will visualize state
            transitions, watch distributions converge to their stationary limits, and explore
            random walks on graphs.
          </p>
          <p>
            Choose a preset Markov chain and watch a particle hop between states according to
            the transition probabilities. Each arrow is labeled with its probability, and the
            histogram below tracks how often each state has been visited. Over time, the visit
            frequencies reveal the chain&apos;s long-run behavior.
          </p>
          <p>
            <strong>Key insight:</strong> The transition matrix P fully determines the
            chain&apos;s behavior. Entry P(i, j) is the probability of moving from state i to
            state j. Notice how absorbing states (like $0 and $4 in the Gambler&apos;s Ruin)
            trap the particle forever once entered.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Stationary Distribution */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Convergence to the Stationary Distribution
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a starting distribution and step all the particles at once. However they start, the
          fractions settle onto the dashed stationary values.
        </p>
        <StationaryDistributionDemo />
        <DeepDive title="Convergence to the Stationary Distribution" accentColor="amber">
          <p>
            Start with many particles distributed across states and transition them all
            simultaneously. Regardless of where the particles begin, the population fractions
            converge to a unique <strong>stationary distribution</strong> -- a vector that
            satisfies pi = pi · P. The dashed lines show the theoretical target.
          </p>
          <p>
            <strong>Key insight:</strong> For an irreducible, aperiodic Markov chain, there
            exists a unique stationary distribution pi such that pi · P = pi. No matter the
            initial distribution, the chain converges to pi. This is the Fundamental Theorem
            of Markov Chains.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Random Walk on Graph */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Random Walk on a Graph
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a graph shape and let the walker roam. Nodes heat from blue to amber as they are
          visited; see which nodes it favors.
        </p>
        <RandomWalkGraphDemo />
        <DeepDive title="Random Walk on a Graph" accentColor="amber">
          <p>
            A random walk on a graph is a Markov chain where each step moves to a uniformly
            random neighbor. The nodes are colored by visit frequency (cold blue to hot amber)
            and edges thicken with each traversal. Try different graph topologies and see how
            the structure determines where the walker spends its time.
          </p>
          <p>
            <strong>Key insight:</strong> For a random walk on an undirected graph, the
            stationary distribution is proportional to each node&apos;s degree: pi(i) =
            deg(i) / (2|E|). Nodes with more connections are visited more often. This is the
            foundation of the PageRank algorithm.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Memoryless</strong> -- the next state depends only on the current one.
          </li>
          <li>
            <strong>Transition matrix</strong> -- P&apos;s rows sum to 1 and fully determine the
            chain.
          </li>
          <li>
            <strong>Stationary distribution</strong> -- irreducible aperiodic chains settle on a
            unique &pi; = &pi;P.
          </li>
          <li>
            <strong>Random walks on graphs</strong> -- the walker visits nodes in proportion to
            their degree.
          </li>
        </ul>
      </section>
    </ProbabilityPageLayout>
  );
}
