import React from 'react';
import type { Metadata } from 'next';
import { RLPageLayout } from '@/components/ReinforcementLearning/RLPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GradientCloud } from '@/components/ReinforcementLearning/PolicyGradient/GradientCloud';
import { CartPole } from '@/components/ReinforcementLearning/PolicyGradient/CartPole';
import { TrustRegion } from '@/components/ReinforcementLearning/PolicyGradient/TrustRegion';

export const metadata: Metadata = {
  title: 'Policy Gradients | Reinforcement Learning | MathAtlas',
  description:
    'Push a policy’s parameters uphill in expected reward: watch noisy REINFORCE estimates cluster around the true gradient and a baseline shrink them, train a network to balance a pole in your browser, and see why PPO and natural gradients limit each update.',
};

export default function PolicyGradientsPage() {
  return (
    <RLPageLayout slug="policy-gradients">
      <PageHeader title="Policy Gradients" theme="orange">
        <p>
          Instead of learning values and acting greedily on them, describe the policy itself with parameters and push
          those parameters uphill in expected reward. The gradient can be estimated from nothing but sampled episodes —
          noisily — and taming that noise is most of the craft.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Gradient Cloud"
          theme="orange"
          description={
            <p>
              Press Sample a few times and watch REINFORCE estimates scatter around the true gradient, then compare the
              tighter cloud with a baseline. Push the reward offset to +10 and watch the no-baseline cloud explode.
            </p>
          }
        />
        <GradientCloud />
        <DeepDive title="The Score-Function Trick and Baselines" accentColor="orange">
          <p>
            Write the expected return as J(θ) = Σₐ π(a | θ) G(a), the average return when actions are drawn from the policy. Differentiating, and using
            ∇π = π ∇log π, gives the <em>score-function</em> or <em>likelihood-ratio</em> identity ∇J(θ) = E[G ∇log π(a |
            θ)]. The right-hand side is an expectation under the policy, so it can be estimated by sampling: run episodes,
            and for each one multiply its return by the gradient of the log-probability of what was done. Nothing about
            how the rewards are produced needs to be known or differentiable. Ronald Williams named this family of
            estimators REINFORCE in 1992.
          </p>
          <p>
            For multi-step problems, the <em>policy gradient theorem</em> (Sutton, McAllester, Singh and Mansour, 2000)
            says ∇J(θ) = E[Σₜ q<sub>π</sub>(sₜ, aₜ) ∇log π(aₜ | sₜ; θ)]: each action is credited with the value of taking it, and —
            remarkably — the gradient does not involve the derivative of the state distribution, even though changing the
            policy changes which states are visited.
          </p>
          <p>
            Any baseline b that does not depend on the action leaves the estimator unbiased, because E[∇log π] = Σₐ ∇π(a |
            θ) = ∇Σₐ π(a | θ) = ∇1 = 0. So E[(G − b) ∇log π] = E[G ∇log π] for every b, but the variance changes a lot. A
            constant added to every reward moves the no-baseline estimate by that constant times ∇log π — pure noise,
            which is exactly what the offset slider shows. The demo’s optimal constant b* = E[G ‖∇log π‖²] / E[‖∇log π‖²]
            minimises the total variance; the running mean of returns is the usual practical choice.
          </p>
          <p>
            Making the baseline depend on the state, b(s) ≈ v<sub>π</sub>(s), is better still, and learning it as you go gives
            <em> actor–critic</em> methods: an actor (the policy) and a critic (a value function) trained side by side,
            with the advantage G − v(s) telling the actor whether an action was better or worse than usual.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Balancing a Pole"
          theme="orange"
          description={
            <p>
              Press Train and watch a small network learn to balance the pole, live, while the learning curve climbs to
              the 500-step cap. Then nudge the pole, or take control and try it yourself.
            </p>
          }
        />
        <CartPole />
        <DeepDive title="REINFORCE on CartPole" accentColor="orange">
          <p>
            Cart-pole balancing is one of the oldest benchmarks in the field. Barto, Sutton and Anderson (1983) solved it
            with two neuron-like elements: an <em>associative search element</em> that chose pushes and an
            <em> adaptive critic element</em> that learned to predict failure and turned that prediction into a reward
            signal for the first — an early actor–critic. The dynamics and limits used here are theirs, with the
            constants of the widely used Gym implementation.
          </p>
          <p>
            The policy here is a network with 226 parameters (4 inputs → 32 tanh units → 2 action logits). After every
            pair of episodes, each step t gets the <em>reward-to-go</em> Gₜ = rₜ + γ rₜ₊₁ + γ² rₜ₊₂ + …, the
            discounted reward that came after it (γ = 0.99), and the update is θ ← θ + α · (1/N) Σₜ (Gₜ − v(sₜ)) ∇log π(aₜ | sₜ;
            θ), taken by Adam. Using reward-to-go rather than the whole episode’s return is still unbiased — an action
            cannot affect rewards that came before it — and it removes noise. In an episode that ran long, early actions
            have large Gₜ and become more likely; in an episode that ended in a fall, the actions just before it have small
            Gₜ and, once the baseline expects more, become less likely.
          </p>
          <p>
            With the baseline switched off the update uses Gₜ alone: every action in every episode is pushed up, and only
            the differences in how much tell the policy anything. In our tests, the default settings reach an average of
            400 steps over 20 episodes after a median of about 14,000 environment steps (around 9 seconds at Normal speed);
            without the baseline it takes about twice as long and often falls back from the cap. These are measurements
            on this small problem, not general laws.
          </p>
          <p>
            A human at the controls has a hard time, even in slow motion: you see the pole lean before you react, while
            the network reads the angular velocity directly and decides 50 times a second.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Trust Regions"
          theme="orange"
          description={
            <p>
              Press Play and watch the KL bars as three update rules climb the same reward curve. The vanilla rule
              overshoots once its policy narrows; drag the reward points or the start to try other landscapes.
            </p>
          }
        />
        <TrustRegion />
        <DeepDive title="Natural Gradients, TRPO and PPO" accentColor="orange">
          <p>
            A gradient step is a step of fixed length in parameter space, but what matters is how much the policy’s
            behaviour changes. For a Gaussian policy, moving the mean by 0.1 hardly matters when σ = 1 and changes
            everything when σ = 0.02: the KL divergence of a mean shift Δμ is Δμ² / (2σ²). The <em>natural gradient</em>
            (Kakade, 2001) measures steps with the Fisher information F = E[∇log π ∇log πᵀ] instead, stepping along F⁻¹∇J.
            Because ½ ΔθᵀFΔθ approximates the KL divergence of a small step, the step is the same size in behaviour
            wherever it starts, and to first order it does not depend on how the policy happens to be parameterised.
          </p>
          <p>
            Trust Region Policy Optimization (TRPO; Schulman et al., 2015) turns this into a constraint: maximise the
            surrogate E[r(θ) Â] with r(θ) = π<sub>θ</sub>(a | s) / π<sub>old</sub>(a | s), subject to an average KL divergence from the old
            policy of at most δ, solved with conjugate gradients and a line search. In the demo the natural gradient is
            scaled so that every step has KL δ, which is the same idea in its simplest form.
          </p>
          <p>
            Proximal Policy Optimization (PPO; Schulman et al., 2017) replaces the constraint with clipping: maximise
            E[min(r Â, clip(r, 1 − ε, 1 + ε) Â)] by several epochs of ordinary first-order optimisation on the same
            batch. Once r has moved more than ε in the direction the advantage favours, the objective goes flat and the
            gradient vanishes, so there is no incentive to go further. This is not a hard bound — the policy can still
            drift — but it is simple, works with any network, and PPO became a default workhorse, including for
            fine-tuning language models from human feedback (see also the Rewards and Preferences lesson).
          </p>
          <p>
            The demo is a simplification: all three rules use exact expectations rather than samples, so the only thing
            that differs is how each turns the same gradient information into a step.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Policy gradients adjust the policy directly, uphill in expected reward, using ∇J = E[G ∇log π].</li>
          <li>The estimate needs only sampled episodes, but it is noisy; baselines cut the noise without adding bias.</li>
          <li>REINFORCE with a learned value baseline balances CartPole with a 226-parameter network in seconds.</li>
          <li>Step size should be measured in behaviour (KL), which is what natural gradients, TRPO and PPO do.</li>
        </ul>
      </SummaryCard>
    </RLPageLayout>
  );
}
