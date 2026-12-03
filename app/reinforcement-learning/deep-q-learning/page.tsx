import React from 'react';
import type { Metadata } from 'next';
import { RLPageLayout } from '@/components/ReinforcementLearning/RLPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LearningToCatch } from '@/components/ReinforcementLearning/DQN/LearningToCatch';
import { Overestimation } from '@/components/ReinforcementLearning/DQN/Overestimation';
import { StabilityTricks } from '@/components/ReinforcementLearning/DQN/StabilityTricks';

export const metadata: Metadata = {
  title: 'Deep Q-Learning | Reinforcement Learning | MathAtlas',
  description:
    'Watch a neural network learn a pixel game in your browser with experience replay and a target network, see why the maximum of noisy estimates is biased and how Double Q-learning fixes it, and run a live ablation of the tricks that made DQN work.',
};

export default function DeepQLearningPage() {
  return (
    <RLPageLayout slug="deep-q-learning">
      <PageHeader title="Deep Q-Learning" theme="orange">
        <p>
          Put a neural network where the Q-table was, feed it the screen, and train it on its own predictions. Done
          naively, this tends to fall apart. Two tricks — replaying old experience and chasing a slowly moving target —
          were enough for one network to learn dozens of Atari games from pixels.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Learning to Catch"
          theme="orange"
          description={
            <p>
              Press Train and watch a network that sees only pixels learn to catch the ball in about twenty seconds. Try
              Step by step to see single training moves and the minibatches being replayed, then play it yourself.
            </p>
          }
        />
        <LearningToCatch />
        <DeepDive title="DQN: Q-Learning with a Network" accentColor="orange">
          <p>
            Tabular Q-learning keeps one number per state–action pair. With pixels as the state that quickly becomes
            hopeless — this 10 × 10 screen has only hundreds of reachable frames, but an Atari screen has astronomically
            many, and a table cannot generalise from one frame to a similar one — so DQN
            replaces the table with a network Q(s, a; θ) that outputs one value per action, and turns the Q-learning
            update into a regression: move Q(s, a; θ) towards the target y = r + γ maxₐ′ Q(s′, a′; θ⁻) by a gradient step
            on the loss (y − Q(s, a; θ))². Here θ⁻ are the weights of a separate <em>target network</em>, a periodic copy
            of θ. The demo uses the Huber loss, which is quadratic for small errors and linear for large ones, so a single
            surprising transition cannot produce an enormous gradient; the 2015 paper achieved the same effect by clipping
            the error term to [−1, 1].
          </p>
          <p>
            Mnih and colleagues introduced the method in a 2013 arXiv paper on seven Atari 2600 games, and in “Human-level
            control through deep reinforcement learning” (<em>Nature</em>, 2015) trained one architecture, with the same
            hyperparameters, on 49 games, from nothing but the screen and the score. Two ingredients made it work.
            <em> Experience replay</em> (Lin, 1992) stores transitions in a large buffer and trains on random minibatches
            drawn from it, which breaks the strong correlation between consecutive frames and lets each transition be
            reused many times. The <em>target network</em>, added in the 2015 paper, holds the regression target fixed for
            thousands of updates at a time.
          </p>
          <p>
            This demo is a deliberately tiny stand-in. The Atari network was convolutional and read stacks of four
            84 × 84 grey-scale frames; ours is fully connected, reads one 10 × 10 frame, and has a few thousand parameters
            instead of over a million. The game is a toy too: a falling ball never needs more than nine moves of
            foresight. But the algorithm — ε-greedy exploration, replay, target network, bootstrapped regression — is the
            same one. In our tests the default settings pass a 90% catch rate after roughly 3,000 to 4,000 environment
            steps, about 15 to 20 seconds at Normal speed.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Overestimation"
          theme="orange"
          description={
            <p>
              Press Sample continuously and watch the maximum of noisy estimates settle above the true value, then raise N
              or σ. Below, slide the number of actions at B and watch Q-learning prefer the worse path while Double
              Q-learning does not.
            </p>
          }
        />
        <Overestimation />
        <DeepDive title="Maximisation Bias and Double Q-Learning" accentColor="orange">
          <p>
            If Q̂₁, …, Q̂ₙ are unbiased but noisy estimates of values q₁, …, qₙ, then maxᵢ Q̂ᵢ is not an unbiased estimate
            of maxᵢ qᵢ. Because the maximum is a convex function, Jensen’s inequality gives E[maxᵢ Q̂ᵢ] ≥ maxᵢ E[Q̂ᵢ] =
            maxᵢ qᵢ, and the gap grows with the noise and with the number of actions: for n equal values with independent
            Gaussian noise of standard deviation σ/√k, the bias is exactly (σ/√k) · E[max of n standard normals], about
            1.54 σ/√k for n = 10. Q-learning’s target r + γ maxₐ′ Q(s′, a′) takes exactly such a maximum, at every
            update, and the bias propagates backwards from state to state.
          </p>
          <p>
            The fix is to decouple choosing an action from evaluating it. The <em>double estimator</em> keeps two
            independent sets of estimates, picks i* = argmaxᵢ Q̂ᵢ⁽¹⁾ with one and reports Q̂⁽²⁾ᵢ* from the other. Since
            the second set’s noise is independent of the choice, the result is never biased upwards; it can underestimate
            when the true values differ. <em>Double Q-learning</em> (van Hasselt, 2010) applies this to Q-learning with two
            tables, updating one at random each step: Q₁(s, a) ← Q₁(s, a) + α[r + γ Q₂(s′, argmaxₐ′ Q₁(s′, a′)) −
            Q₁(s, a)].
          </p>
          <p>
            The small MDP is Example 6.7 of Sutton and Barto’s <em>Reinforcement Learning: An Introduction</em>. Going left
            from A is worse in expectation (−0.1 against 0), but every action at B has a noisy reward, so after a few
            visits the largest of B’s estimates is usually positive and Q-learning concludes that left is better. With
            more actions at B the effect is stronger and lasts longer.
          </p>
          <p>
            DQN inherits the same bias through the max in its target, and with function approximation the noise comes not
            just from rewards but from the network’s own errors. <em>Double DQN</em> (van Hasselt, Guez and Silver, 2016)
            uses the online network to choose a′ and the target network to evaluate it, y = r + γ Q(s′, argmaxₐ′ Q(s′, a′;
            θ); θ⁻), a one-line change that reduced overestimation and improved scores on many Atari games.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why the Tricks Matter"
          theme="orange"
          description={
            <p>
              Press Run to train twelve networks side by side — full DQN, and versions without replay, without a target
              network, or without either — and compare their catch rates and value estimates. Then switch to One ball, or
              change the sync period, and rerun.
            </p>
          }
        />
        <StabilityTricks />
        <DeepDive title="Moving Targets, Correlated Samples and the Deadly Triad" accentColor="orange">
          <p>
            Supervised learning assumes a fixed target and independent, identically distributed samples. Naive deep
            Q-learning breaks both. The regression target r + γ maxₐ′ Q(s′, a′; θ) depends on the very weights being
            trained, so each step moves the target it is aiming at — and because a network generalises, an update at one
            state also shifts the values of similar states, including s′. The target network freezes θ⁻ between syncs,
            turning each stretch into an ordinary regression problem. Meanwhile consecutive frames of a game are nearly
            identical and the data distribution follows the current policy; replay mixes old and new experience so that
            minibatches look much more like independent samples.
          </p>
          <p>
            Bootstrapping, function approximation and off-policy learning together are what Sutton and Barto call the
            <em> deadly triad</em>: any two are safe, but all three can diverge, and DQN has all three. The tricks do not
            remove the triad; they make divergence much less likely in practice. See also the Function Approximation lesson,
            where Baird’s counterexample diverges with no noise at all.
          </p>
          <p>
            What this small experiment shows: on the one-ball game, where no value is built from more than nine steps of the
            network’s own predictions, the target network makes little difference, while removing replay clearly slows and
            destabilises learning. In the endless version (γ = 0.99, values up to about 11.6), the network without a target
            network still catches well but its value estimates climb past the largest value any state can have, while full
            DQN approaches the true value from below. These are measurements on a toy problem over a few seeds, not general
            laws; with other settings the naive variants sometimes learn perfectly well, and sometimes much worse.
          </p>
          <p>
            Many improvements followed. Prioritised experience replay (Schaul et al., 2016) replays surprising transitions
            more often; dueling networks (Wang et al., 2016) split Q into a state value plus action advantages;
            distributional RL (Bellemare, Dabney and Munos, 2017) learns the whole distribution of returns rather than its
            mean. Rainbow (Hessel et al., 2018) combined six such extensions to DQN and outperformed each of them alone on
            the Atari benchmark.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>DQN replaces the Q-table with a network trained to regress onto r + γ maxₐ′ Q̂(s′, a′).</li>
          <li>Experience replay breaks the correlation between consecutive frames and reuses every transition.</li>
          <li>A target network holds the regression target still, so updates do not chase their own tails.</li>
          <li>The max over noisy estimates is biased upwards; Double Q-learning separates choosing from evaluating.</li>
        </ul>
      </SummaryCard>
    </RLPageLayout>
  );
}
