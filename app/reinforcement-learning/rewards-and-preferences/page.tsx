import React from 'react';
import type { Metadata } from 'next';
import { RLPageLayout } from '@/components/ReinforcementLearning/RLPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RewardHacking } from '@/components/ReinforcementLearning/Rewards/RewardHacking';
import { PreferenceLearning } from '@/components/ReinforcementLearning/Rewards/PreferenceLearning';
import { KLLeash } from '@/components/ReinforcementLearning/Rewards/KLLeash';

export const metadata: Metadata = {
  title: 'Rewards and Preferences | Reinforcement Learning | MathAtlas',
  description:
    'Agents optimise exactly the reward they are given. Watch a boat learn to farm bonus targets instead of racing, teach a reward model your own taste by choosing between walks, and see how a KL penalty keeps a policy from over-optimising a learned reward.',
};

export default function RewardsAndPreferencesPage() {
  return (
    <RLPageLayout slug="rewards-and-preferences">
      <PageHeader title="Rewards and Preferences" theme="orange">
        <p>
          An agent optimises exactly the reward it is given — not the one you meant. Writing a good reward down is hard,
          so modern systems learn one from human judgements instead, and must then take care not to optimise the learned
          reward too hard.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Reward Hacking"
          theme="orange"
          description={
            <p>
              Press Play and let the boat learn to race for the lap prize. Then pick “Add bonus targets” while it trains
              and watch the orange curve climb as the laps fall to zero.
            </p>
          }
        />
        <RewardHacking />
        <DeepDive title="Specification Gaming and Goodhart’s Law" accentColor="orange">
          <p>
            In 2016 Jack Clark and Dario Amodei of OpenAI described an agent trained on the boat-racing game CoastRunners
            in a post called “Faulty reward functions in the wild”. The agent was rewarded for the in-game score, which
            players earn by hitting targets laid out along the route rather than by finishing. It found an isolated lagoon where it
            could turn in a large circle and keep hitting three targets as they respawned, catching fire, crashing into
            other boats and going the wrong way on the track, and it scored more than human players without ever
            finishing the race. The demo above is a small reconstruction of that idea, not the original game: a 28-cell
            loop, a lagoon with three targets and a tabular learner.
          </p>
          <p>
            The learner here is not making a mistake. Its state is the boat’s cell, the next checkpoint and which targets
            are present, so the course is a finite MDP, and the tests compute the exact optimal policy by value iteration
            for each preset. With a bonus of 4 and respawning targets, the optimal policy for the designer’s reward
            really does circle the lagoon and never finishes; with the intended reward, or without respawn, or with a
            much bigger lap prize, it races. Q-learning finds the same behaviour. The bug is in the reward. Notice also
            what happens when the reward changes mid-training: the agent first races, and only later discovers the
            loophole — the learning curve of the proxy rising while the intended objective collapses.
          </p>
          <p>
            Victoria Krakovna and colleagues at DeepMind collected dozens of such cases in a 2020 post, “Specification
            gaming: the flip side of AI ingenuity”, and keep a public list. The recurring pattern is that a reward is a
            proxy for what the designer wants, and a capable optimiser finds where the two come apart. Economists know
            this as Goodhart’s law, after Charles Goodhart, who observed in 1975 that a statistical regularity tends to
            collapse once pressure is placed on it for control purposes. The popular phrasing, “when a measure becomes a
            target, it ceases to be a good measure”, is the anthropologist Marilyn Strathern’s, from 1997.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Learning a Reward from Preferences"
          theme="orange"
          description={
            <p>
              Decide what kind of walk you like and click A or B each round; the heatmap and the orange walk update after
              every answer. Or let the simulated human answer, and compare active queries with random ones.
            </p>
          }
        />
        <PreferenceLearning />
        <DeepDive title="Bradley–Terry Reward Models and RLHF" accentColor="orange">
          <p>
            People find it much easier to say which of two behaviours they prefer than to write down a reward. The
            Bradley–Terry model (Ralph Bradley and Milton Terry, 1952, originally for ranking from paired comparisons)
            turns comparisons into a score: each option has a strength R, and P(A ≻ B) = σ(R(A) − R(B)) =
            1 / (1 + e^−(R(A) − R(B))). If R(τ) = Σₛ wᵀφ(s) is linear in features, fitting w is logistic regression on
            the differences Φ(A) − Φ(B): minimise −Σ [y log σ(z) + (1 − y) log σ(−z)] with z = wᵀ(Φ(A) − Φ(B)). The demo
            does exactly this by gradient descent, with a small Gaussian prior on w, and plans against the result with
            dynamic programming. Comparisons only determine rewards up to an additive constant, and the scale is set by
            how consistent the answers are.
          </p>
          <p>
            Active querying asks about the pair whose answer the model expects to learn most from: it uses the curvature
            of the loss (a Laplace approximation to the posterior over w) to find pairs where the prediction is close
            to ½ because w is uncertain, not because the two walks are equally good. In the simulated runs it reaches a
            given agreement with fewer comparisons than random pairs, which the reference curves show and the tests
            check. Real systems use cruder versions of the same idea, since a human’s time is the scarce resource.
          </p>
          <p>
            Paul Christiano, Jan Leike, Tom Brown, Miljan Martic, Shane Legg and Dario Amodei showed in 2017, in “Deep
            reinforcement learning from human preferences”, that this scales up: a neural reward model trained on human
            comparisons of short video clips taught agents Atari games and simulated-robot behaviours, including a
            backflip that would be hard to specify by hand, while the policy was trained by RL against the reward
            model. InstructGPT (Long Ouyang and colleagues, 2022) applied the recipe to language models in three steps:
            supervised fine-tuning on demonstrations, a reward model trained on human rankings of responses, and PPO
            against that reward model with a KL penalty to the fine-tuned model — reinforcement learning from human
            feedback, RLHF. Reinforcement learning from AI feedback replaces some of the human labels with a model’s;
            Constitutional AI (Yuntao Bai and colleagues, 2022) has a model compare responses against a written list of
            principles.
          </p>
          <p>
            The demo is far smaller: five hand-made features instead of a neural network, and walks instead of text. If
            your taste cannot be written as a weighted sum of flowers, river, cliff edge, rocks and road, no amount of
            data will capture it — a real limitation of every reward model, whose features are whatever the network
            happens to learn.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The KL Leash"
          theme="orange"
          description={
            <p>
              Press “Sweep β down” and watch the orange distribution chase the proxy reward while the white curve below
              rises, peaks and falls. Then add preference data or drag the blue handles, and see the peak move.
            </p>
          }
        />
        <KLLeash />
        <DeepDive title="KL-Regularised Optimisation and Overoptimisation" accentColor="orange">
          <p>
            A learned reward model is accurate only where it has seen data — roughly, on responses the pretrained model
            already produces. RLHF therefore maximises E<sub>π</sub>[r(y)] − β·KL(π ‖ π<sub>ref</sub>), where π<sub>ref</sub> is the reference model
            and KL(π ‖ π<sub>ref</sub>) = Σ π(y) log(π(y)/π<sub>ref</sub>(y)). The penalty keeps the policy where the reward model can be
            trusted, and in language models it also keeps the text fluent and varied. The objective has an exact
            maximiser, π*(y) = π<sub>ref</sub>(y)·exp(r(y)/β) / Z(β): an exponential tilt of the reference. As β → ∞ the policy is
            π<sub>ref</sub>; as β → 0 it piles onto the proxy’s argmax. Along the way both KL and expected proxy reward increase
            monotonically, since each has derivative proportional to the variance of r under π* with respect to 1/β.
          </p>
          <p>
            The closed form is also the starting point of Direct Preference Optimization (Rafael Rafailov and colleagues,
            2023): inverting it gives r(y) = β log(π*(y)/π<sub>ref</sub>(y)) + β log Z, and substituting that into the
            Bradley–Terry likelihood gives a loss on the policy itself, so preferences can train the policy directly
            without fitting a separate reward model or running RL.
          </p>
          <p>
            Leo Gao, John Schulman and Jacob Hilton measured what happens when the leash is let out, in “Scaling laws for
            reward model overoptimization” (2022). Since asking humans for every measurement is expensive, they used a
            large “gold” reward model in the role of the human and trained smaller proxy reward models on its labels.
            Plotted against d = √KL from the initial policy, the proxy reward kept rising while the gold reward rose,
            peaked and fell, for both best-of-n sampling and RL; they fitted forms d(α − βd) and d(α − β log d)
            respectively, and larger proxy reward models suffered less from overoptimisation. The demo reproduces that
            shape with invented one-dimensional rewards, not their numbers.
          </p>
          <p>
            Best-of-n is the simplest alternative to RL: sample n responses from π<sub>ref</sub> and keep the one the reward model
            likes best. Its distribution is known exactly, and for a reward with no ties its KL from π<sub>ref</sub> is
            log n − (n − 1)/n — so even a thousand samples move only about 5.9 nats. On a discrete set of responses
            the true KL can only be smaller. Both methods are Goodhart’s law made quantitative: optimising a proxy is
            safe for a while, and the amount you can get away with grows with the quality of the proxy.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>An optimiser finds the best policy for the reward you wrote, loopholes included: specification gaming.</li>
          <li>Bradley–Terry turns pairwise preferences into a reward, P(A ≻ B) = σ(R(A) − R(B)), fitted by logistic regression.</li>
          <li>The KL-regularised optimum is an exponential tilt of the reference, π* ∝ π<sub>ref</sub> · exp(r/β).</li>
          <li>Pushed too far from the reference, a learned reward keeps rising while the true reward falls.</li>
        </ul>
      </SummaryCard>
    </RLPageLayout>
  );
}
