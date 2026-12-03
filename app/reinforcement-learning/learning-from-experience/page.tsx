import React from 'react';
import type { Metadata } from 'next';
import { RLPageLayout } from '@/components/ReinforcementLearning/RLPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RandomWalk } from '@/components/ReinforcementLearning/TD/RandomWalk';
import { CliffWalk } from '@/components/ReinforcementLearning/TD/CliffWalk';
import { EligibilityTraces } from '@/components/ReinforcementLearning/TD/EligibilityTraces';

export const metadata: Metadata = {
  title: 'Learning from Experience | Reinforcement Learning | MathAtlas',
  description:
    'No model, only experience. Watch Monte Carlo and temporal-difference learning race on a random walk, Q-learning and SARSA learn the cliff side by side, and eligibility traces pass credit down a whole trail at once.',
};

export default function LearningFromExperiencePage() {
  return (
    <RLPageLayout slug="learning-from-experience">
      <PageHeader title="Learning from Experience" theme="orange">
        <p>
          Dynamic programming needed the rules of the world: every transition probability, every reward. Real agents
          don’t get the rules — they act and see what happens. Temporal-difference learning updates a guess from a
          slightly better guess one step later: it learns a prediction from a prediction.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Random Walk"
          theme="orange"
          description={
            <p>
              Step the token along the chain and watch the two learners react: blue TD arrows after every step, pink Monte
              Carlo arrows only when the episode ends. Then drag the step sizes and compare the error curves.
            </p>
          }
        />
        <RandomWalk />
        <DeepDive title="Bootstrapping: TD(0) against Monte Carlo" accentColor="orange">
          <p>
            Both learners estimate Vπ(s), the expected return from s, from experience alone. Constant-α Monte Carlo waits
            until the episode is over and moves each visited state toward the return that actually followed it:
            V(Sₜ) ← V(Sₜ) + α[Gₜ − V(Sₜ)]. TD(0) updates as soon as it has taken one step, using its own estimate of the
            next state in place of the rest of the return: V(Sₜ) ← V(Sₜ) + α[Rₜ₊₁ + γV(Sₜ₊₁) − V(Sₜ)]. The bracket
            δₜ = Rₜ₊₁ + γV(Sₜ₊₁) − V(Sₜ) is the <em>TD error</em>, the surprise between what was predicted and what one
            step revealed. Using an estimate to update an estimate is called <em>bootstrapping</em>.
          </p>
          <p>
            The trade-off is bias against variance. The Monte Carlo target Gₜ is an unbiased sample of Vπ(Sₜ) but carries
            the noise of every later coin flip; the TD target depends on one step of luck but leans on V(Sₜ₊₁), which may
            be wrong. With suitably decreasing step sizes both converge to Vπ — that is a theorem. Which one gets there
            faster is not: no one has proved that TD always wins, but on tasks like this walk it usually does, and with
            Sutton and Barto’s step sizes TD ends lower after 100 episodes (an empirical result, which the chart
            reproduces). TD also learns online, mid-episode, and works on tasks that never end.
          </p>
          <p>
            The walk is Example 6.2 of Richard Sutton and Andrew Barto’s <em>Reinforcement Learning: An Introduction</em>:
            five states, a fair coin, +1 for leaving on the right, γ = 1, so the true values are 1/6, 2/6, …, 5/6. The
            method itself was set out by Sutton in 1988 in “Learning to predict by the methods of temporal differences”.
          </p>
          <p>
            TD learning turned up in the brain. In 1997 Wolfram Schultz, Peter Dayan and Read Montague reported in{' '}
            <em>Science</em> that dopamine neurons in monkeys fire in a pattern resembling a TD error: a burst for an
            unexpected reward, nothing for a reward that was predicted, and a dip when a predicted reward fails to arrive.
            Once a cue reliably predicts the reward, the burst moves to the cue — a reward prediction error.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Walking the Cliff"
          theme="orange"
          description={
            <p>
              Press Play and watch Q-learning settle on the path along the edge while SARSA keeps a safe distance; the
              chart shows who actually earns more while exploring. Then try ε = 0 and Reset, or turn on ε decay.
            </p>
          }
        />
        <CliffWalk />
        <DeepDive title="Off-Policy and On-Policy Control" accentColor="orange">
          <p>
            To act, an agent needs action values. <em>Q-learning</em> updates Q(s, a) ← Q(s, a) + α[r + γ maxₐ′ Q(s′, a′)
            − Q(s, a)]: whatever the agent actually does next, the target assumes it will act greedily from s′. It is{' '}
            <em>off-policy</em> — it learns the value of the greedy policy while behaving ε-greedily — so it converges to
            Q* and its greedy path hugs the cliff, the optimal 13-step route. Chris Watkins introduced Q-learning in his
            1989 PhD thesis, and Watkins and Peter Dayan proved in 1992 that it converges to Q* with probability 1,
            provided every state–action pair keeps being tried and the step sizes shrink suitably.
          </p>
          <p>
            <em>SARSA</em> updates toward the action it will really take next: Q(s, a) ← Q(s, a) + α[r + γQ(s′, a′) −
            Q(s, a)], with a′ drawn from the same ε-greedy policy. It is <em>on-policy</em>: it learns the value of the
            policy it is actually following, exploration included. Next to the cliff, one step in ten is random and a
            random step can be a fall worth −100, and SARSA’s values price that in, so it walks a row or two higher. Gavin Rummery and Mahesan
            Niranjan described the method in 1994; the name, suggested by Sutton, spells out the quintuple it learns from:
            (S, A, R, S′, A′).
          </p>
          <p>
            Neither answer is wrong; they answer different questions. Q-learning knows the best path for an agent that
            never explores, which is why its online reward is worse: its exploratory steps along the edge keep falling
            off. SARSA finds the best path for an agent that does explore. If ε is set to 0 the two updates coincide and
            both find the edge; with exploration decaying in the right way, SARSA also converges to the optimal policy in
            the limit, though in practice its learned caution can linger for a long time, as the decay toggle shows.
          </p>
          <p>
            <em>Expected SARSA</em> replaces the sampled Q(s′, a′) with its average under the policy, Σₐ′ π(a′ | s′)
            Q(s′, a′). That removes the noise of choosing a′ and usually lets it use larger step sizes; on the cliff it
            settles between the other two. With a greedy target policy it becomes Q-learning.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Eligibility Traces"
          theme="orange"
          description={
            <p>
              Press Play and watch the orange trace trail the agent until it finds the goal and the whole trail lights up
              at once. Then set λ to 0 and see credit crawl back one cell per episode.
            </p>
          }
        />
        <EligibilityTraces />
        <DeepDive title="n-Step Returns, the λ-Return and Traces" accentColor="orange">
          <p>
            One-step TD and Monte Carlo are two ends of a spectrum. The n-step return looks n rewards ahead and then
            bootstraps: G⁽ⁿ⁾ₜ = Rₜ₊₁ + γRₜ₊₂ + … + γⁿ⁻¹Rₜ₊ₙ + γⁿV(Sₜ₊ₙ). The <em>λ-return</em> mixes all of them with
            geometrically decaying weights, Gₜ(λ) = (1 − λ) Σₙ λⁿ⁻¹ G⁽ⁿ⁾ₜ. With λ = 0 it is the one-step TD target; as
            λ → 1 it becomes the full Monte Carlo return.
          </p>
          <p>
            Waiting for the λ-return would mean looking into the future. Eligibility traces get the same effect looking
            backward: each state keeps a fading memory of how recently it was visited, e(s) ← γλe(s), plus 1 for the
            state just visited, and every TD error updates all states in proportion to their traces, V(s) ← V(s) +
            αδe(s). For offline updating this backward view is exactly equivalent to the forward one. SARSA(λ) does the
            same for state–action pairs. In a maze where the only reward is the goal, one-step SARSA moves credit back by
            one cell per visit, so it needs roughly as many successful episodes as the path is long; with λ = 0.9 the
            first success already marks the whole trail.
          </p>
          <p>
            <em>Accumulating</em> traces add 1 on each visit, so a state revisited in a loop can build up a trace above 1
            and be over-credited; <em>replacing</em> traces reset it to 1. Satinder Singh and Sutton studied replacing
            traces in 1996. On this maze the difference is stark at λ = 0.9: the random wandering of the first episodes
            is full of loops, and accumulating traces learn noticeably slower — try both in the comparison.
          </p>
          <p>
            Credit assignment over time is an old problem. Arthur Samuel’s checkers player (1959) already adjusted its
            evaluation of a position toward the evaluation of positions later in the game, a forerunner of TD learning.
            Gerald Tesauro’s TD-Gammon, in the early 1990s, trained a neural network by TD(λ) through self-play and
            reached near world-champion backgammon. The demos here are tabular; see also Function Approximation and Deep
            Q-Learning for what happens when the table becomes a network.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Monte Carlo waits for the return; TD updates after one step toward r + γV(s′), bootstrapping.</li>
          <li>The TD error δ = r + γV(s′) − V(s) is a surprise signal, and dopamine neurons appear to carry one.</li>
          <li>Q-learning learns the greedy policy’s values off-policy; SARSA learns the values of what it actually does.</li>
          <li>Eligibility traces spread each TD error back along recent states, interpolating between TD and Monte Carlo.</li>
        </ul>
      </SummaryCard>
    </RLPageLayout>
  );
}
