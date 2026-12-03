import React from 'react';
import type { Metadata } from 'next';
import { RLPageLayout } from '@/components/ReinforcementLearning/RLPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WorldBuilder } from '@/components/ReinforcementLearning/MDP/WorldBuilder';
import { DiscountDial } from '@/components/ReinforcementLearning/MDP/DiscountDial';
import { ThousandFutures } from '@/components/ReinforcementLearning/MDP/ThousandFutures';

export const metadata: Metadata = {
  title: 'Markov Decision Processes | Reinforcement Learning | MathAtlas',
  description:
    'States, actions, slippery transitions and rewards. Build and drive a gridworld, turn the discount factor and watch the best route flip, and see a value emerge as the average of a thousand futures.',
};

export default function MarkovDecisionProcessesPage() {
  return (
    <RLPageLayout slug="markov-decision-processes">
      <PageHeader title="Markov Decision Processes" theme="orange">
        <p>
          Now actions have consequences that last. A Markov decision process is a set of states, a set of actions,
          the probabilities of where each action leads, and the rewards collected along the way. The agent wants the
          most total reward over time, not just right now — and the future is uncertain.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Build a World"
          theme="orange"
          description={
            <p>
              Drive the orange agent with the arrows and feel the floor slip under you; hover or tap a cell to see where
              each action can lead. Then paint your own walls, pits and goals and drive again.
            </p>
          }
        />
        <WorldBuilder />
        <DeepDive title="What Makes a Markov Decision Process" accentColor="orange">
          <p>
            A Markov decision process (MDP) is a tuple (S, A, P, R, γ): a set of states S, a set of actions A,
            transition probabilities P(s′ | s, a) giving the chance of landing in s′ after taking a in s, a reward
            function R (here a reward for arriving in each cell), and a discount factor γ that the next demo explores.
            In the gridworld every cell is a state and there are four actions. With slip 0.2 the agent moves as
            intended with probability 0.8 and slides to each side with probability 0.1 — the numbers on the
            transition fan.
          </p>
          <p>
            The defining assumption is the <em>Markov property</em>: the distribution of the next state and reward
            depends only on the current state and action, not on the path that led there. P(Sₜ₊₁ | Sₜ, Aₜ, Sₜ₋₁,
            Aₜ₋₁, …) = P(Sₜ₊₁ | Sₜ, Aₜ). A state is whatever you need to know to predict the future; if the history
            matters, it belongs in the state.
          </p>
          <p>
            Goals and pits are <em>terminal</em> states: entering one ends an <em>episode</em>, and the next episode
            begins again at the start. A <em>policy</em> π(a | s) says what to do in each state — deterministically,
            like a field of arrows, or as probabilities, like the random agent, which picks each of the four actions
            with probability ¼. Solving an MDP means finding a policy that makes the expected total reward as large as
            possible.
          </p>
          <p>
            The 4×3 world is the textbook example from Stuart Russell and Peter Norvig’s <em>Artificial
            Intelligence: A Modern Approach</em>, with its 0.8 / 0.1 / 0.1 moves, +1 and −1 exits and −0.04 per
            step. The framework is older: Richard Bellman put its central idea, the principle of optimality, at the
            heart of <em>Dynamic Programming</em> (1957), and Ronald Howard’s 1960 book <em>Dynamic Programming and
            Markov Processes</em> popularised MDPs and introduced policy iteration.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Discount Factor"
          theme="orange"
          description={
            <p>
              Raise the slip until the agent abandons the bridge for the long way round, then drag across the map to
              see where that choice flips. Try the myopic preset, where only the next reward counts.
            </p>
          }
        />
        <DiscountDial />
        <DeepDive title="Returns, Discounting and Risk" accentColor="orange">
          <p>
            The agent maximises the <em>return</em>, the discounted sum of future rewards: Gₜ = Rₜ₊₁ + γRₜ₊₂ +
            γ²Rₜ₊₃ + … = Σₖ γᵏRₜ₊ₖ₊₁, with 0 ≤ γ ≤ 1. A reward k steps away counts γᵏ as much as one received now.
            The weights sum to 1/(1 − γ), so the <em>effective horizon</em> is roughly 1/(1 − γ) steps: about 10 for
            γ = 0.9, 100 for γ = 0.99. At γ = 0 only the very next reward matters, so far from the goal every action
            looks equally good and the agent goes nowhere.
          </p>
          <p>
            Why discount at all? For tasks that never end, γ &lt; 1 keeps the infinite sum finite whenever rewards are
            bounded (|Gₜ| ≤ R<sub>max</sub> / (1 − γ)). It also models uncertainty about whether the future will arrive, and a
            plain preference for sooner rewards, as in economics. For episodic tasks that are certain to end, γ = 1
            is perfectly well defined. Discounting and the step reward interact: a negative step reward also hurries
            the agent, because every extra step costs something — which is why the bridge survives at higher slips
            when the step reward is harsher.
          </p>
          <p>
            The optimal policy maximises <em>expected</em> return. It will gladly accept a real chance of falling in
            a pit if the expected value of the shortcut is higher; an MDP agent has no extra fear of disaster beyond
            what the rewards encode. Risk-sensitive reinforcement learning changes the objective when that matters.
            Notice too that the choice is not monotone in γ. With a short horizon the pits right beside the bridge
            loom larger than a goal several steps away; with a long horizon the detour’s extra steps cost little.
            At some slips the shortcut wins only for middling γ — look for the amber bulge in the map.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Thousand Futures"
          theme="orange"
          description={
            <p>
              Press Play and launch a swarm of futures from the start; watch their returns pile into the histogram and
              the average close in on the exact value. Switch to the random policy, or click cells to move the start.
            </p>
          }
        />
        <ThousandFutures />
        <DeepDive title="A Value Is an Average" accentColor="orange">
          <p>
            The <em>value</em> of a state under a policy is its expected return, Vπ(s) = Eπ[Gₜ | Sₜ = s]: the average
            over every future that could unfold from s if the agent follows π. The <em>action value</em> Qπ(s, a) =
            Eπ[Gₜ | Sₜ = s, Aₜ = a] is the same average when the first action is fixed. Both can be computed exactly
            from the model by policy evaluation, which is what the dashed line shows; the Bellman Equations lesson
            shows how.
          </p>
          <p>
            Or they can be estimated by simply running the policy and averaging the returns. By the law of large
            numbers the average converges to Vπ(s), and the standard error is σ/√N, where σ is the spread of a single
            return: a hundred times more futures buys one more decimal place. This Monte Carlo idea needs no model at
            all, only experience — see also Learning from Experience, which builds a learner from it.
          </p>
          <p>
            The mean hides a lot. Even under the optimal policy the returns here are bimodal: a hump of futures that
            reach the goal and a smaller one that slipped into a pit, with the value sitting in the gap where no
            future actually lands. Distributional reinforcement learning (Marc Bellemare, Will Dabney and Rémi Munos,
            2017) learns that whole distribution instead of only its mean.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>An MDP is states, actions, transition probabilities P(s′ | s, a), rewards and a discount γ.</li>
          <li>The Markov property: what happens next depends only on the current state and action.</li>
          <li>The return discounts future rewards by γᵗ; the effective horizon is about 1/(1 − γ) steps.</li>
          <li>A value Vπ(s) is the average return over all futures from s, estimable by averaging rollouts.</li>
        </ul>
      </SummaryCard>
    </RLPageLayout>
  );
}
