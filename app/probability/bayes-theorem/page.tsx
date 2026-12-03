'use client';

import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BayesVisualizerDemo } from '@/components/Probability/BayesTheorem/BayesVisualizerDemo';
import { BayesUpdatingDemo } from '@/components/Probability/BayesTheorem/BayesUpdatingDemo';
import { MedicalTestDemo } from '@/components/Probability/BayesTheorem/MedicalTestDemo';

export default function BayesTheoremPage() {
  return (
    <ProbabilityPageLayout slug="bayes-theorem">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Bayesian Inference
        </h2>
        <p className="text-foreground/80">
          Bayes&apos; theorem is the rule for changing your mind. Start with a belief, add evidence,
          and get an updated belief &mdash; sometimes a surprising one.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Visual Bayes&apos; Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the sliders for the prior and the two likelihoods. When the likelihoods differ a lot,
          the posterior swings; when they are close, the prior barely moves.
        </p>
        <BayesVisualizerDemo />
        <DeepDive title="Visual Bayes' Theorem" accentColor="amber">
          <p>
            Bayes&apos; theorem is the mathematical engine of rational belief updating. Given
            a <strong>prior</strong> belief about a hypothesis and new <strong>evidence</strong>,
            it produces an updated <strong>posterior</strong> belief. The formula is deceptively
            simple: P(H|E) = P(E|H) &middot; P(H) / P(E). But its implications are profound --
            it tells us exactly how to change our minds when we learn new things.
          </p>
          <p>
            See the three components of Bayes&apos; theorem side by side: the{' '}
            <strong>prior</strong> (what you believed before), the <strong>likelihood</strong>{' '}
            (how well each hypothesis explains the evidence), and the <strong>posterior</strong>{' '}
            (what you should believe after). Drag the sliders to see how prior and evidence compete.
          </p>
          <p>
            <strong>Key insight:</strong> When the evidence strongly favors one hypothesis
            (likelihoods are very different), the posterior shifts dramatically regardless
            of the prior. But when evidence is ambiguous (likelihoods are similar), the
            prior dominates -- your initial belief barely changes.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Bayesian Updating
        </h2>
        <p className="text-foreground/80 mb-4">
          Set a wrong prior (try &alpha;=1, &beta;=10), then add observations with p=0.7. Watch the
          data pull the posterior toward the true value.
        </p>
        <BayesUpdatingDemo />
        <DeepDive title="Bayesian Updating" accentColor="amber">
          <p>
            Bayesian updating is Bayes&apos; theorem applied repeatedly. Start with a{' '}
            <strong>Beta prior</strong> over the unknown probability &theta;, then observe
            successes and failures one at a time. Each observation sharpens and shifts the
            posterior. With enough data, the posterior concentrates around the true value,
            regardless of the starting prior.
          </p>
          <p>
            <strong>Key insight:</strong> Try starting with a very wrong prior (e.g.,
            &alpha;=1, &beta;=10, which concentrates near 0) and then add observations
            with p=0.7. Watch how the data gradually overwhelms the prior -- with enough
            evidence, Bayesians and frequentists agree.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Medical Test Paradox
        </h2>
        <p className="text-foreground/80 mb-4">
          Set a rare disease and an accurate test, then see what a positive result really means.
          Lower the prevalence and watch false positives outnumber true ones.
        </p>
        <MedicalTestDemo />
        <DeepDive title="The Medical Test Paradox" accentColor="amber">
          <p>
            Perhaps the most counterintuitive application of Bayes&apos; theorem: if a disease
            affects 1% of the population and a test is 95% accurate, what&apos;s the probability
            that a positive test actually means you&apos;re sick? Most people guess 95%, but the
            answer is much lower -- around 16%. This is the <strong>base rate fallacy</strong>.
          </p>
          <p>
            <strong>Key insight:</strong> When a disease is rare, there are far more healthy
            people than sick people. Even with a small false positive rate, the sheer number
            of healthy people tested generates more false positives than true positives.
            That&apos;s why screening tests often require confirmation.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Prior &times; likelihood</strong> -- the posterior is proportional to the
            product.
          </li>
          <li>
            <strong>Data overwhelms priors</strong> -- with enough evidence, any starting belief
            ends near the truth.
          </li>
          <li>
            <strong>Base rates matter</strong> -- ignoring them misleads you most when the event is
            rare.
          </li>
          <li>
            <strong>Sequential updating</strong> -- yesterday&apos;s posterior becomes today&apos;s
            prior.
          </li>
        </ul>
      </section>
    </ProbabilityPageLayout>
  );
}
