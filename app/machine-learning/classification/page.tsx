import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { LogisticTrainerDemo } from '@/components/MachineLearning/Classification/LogisticTrainerDemo';
import { LossShapesDemo } from '@/components/MachineLearning/Classification/LossShapesDemo';
import { CalibrationDemo } from '@/components/MachineLearning/Classification/CalibrationDemo';

export const metadata: Metadata = {
  title: 'Classification | Machine Learning | MathAtlas',
  description:
    'Logistic regression trained live on points you place, decision boundaries, why cross-entropy and not squared error is the loss for probabilities, and the difference between accuracy and calibration.',
};

const LINK = 'text-module hover:underline';

export default function ClassificationPage() {
  return (
    <MachineLearningPageLayout slug="classification">
      <PageHeader title="Classification" theme="emerald">
        <p>
          Many questions have categories for answers: spam or not, which digit, which word comes next. A classifier answers them, and a good one says how sure it is. Logistic
          regression is the simplest model that does both, and almost every neural network ends in the same two pieces: a score, and a function that turns scores into
          probabilities.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Logistic Regression, Live"
          theme="emerald"
          description={<p>The model trains as you watch. Tap to add points of the chosen class; try the separable clouds with no regularisation, and then the ring.</p>}
        />
        <ClientOnly minHeight={760}>
          <LogisticTrainerDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Logistic regression computes a linear score z = w₁x + w₂y + b, exactly as{' '}
          <Link href="/machine-learning/linear-regression" className={LINK}>
            linear regression
          </Link>{' '}
          would, and squashes it into a probability with the sigmoid σ(z) = 1/(1 + e<sup>−z</sup>). The boundary where the probability is ½ is the line z = 0, and the size of the
          weights sets how quickly the probability changes across it. David Cox put the model on its modern footing in 1958. It is trained by minimising cross-entropy, the average
          of −log p(correct class), which is also the negative log-likelihood of the labels.
        </p>
        <TheoremProof
          kind="Proposition"
          name="the cross-entropy gradient"
          accent="emerald"
          statement={
            <>
              For one example with features x, label y ∈ {'{'}0, 1{'}'} and score z = wᵀx + b, the loss ℓ = −y log σ(z) − (1 − y) log(1 − σ(z)) has gradient ∂ℓ/∂w = (σ(z) − y) x.
            </>
          }
        >
          <p>
            The sigmoid satisfies σ′(z) = σ(z)(1 − σ(z)), so d/dz log σ(z) = 1 − σ(z) and d/dz log(1 − σ(z)) = −σ(z). Hence
          </p>
          <Formula>dℓ/dz = −y(1 − σ(z)) + (1 − y)σ(z) = σ(z) − y,</Formula>
          <p>and the chain rule with ∂z/∂w = x finishes the proof. The gradient is the prediction minus the truth, times the input.</p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why Cross-Entropy?"
          theme="emerald"
          description={<p>Slide the score of a single example whose correct class is 1, and compare the two losses and the gradients they produce.</p>}
        />
        <ClientOnly minHeight={640}>
          <LossShapesDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Squared error on a probability seems natural, but its gradient carries the factor σ′(z), which vanishes in both tails, including the tail where the model is confidently
          wrong. Cross-entropy cancels that factor, so the worst mistakes produce the strongest corrections. It also has a meaning: it is the number of nats (or bits, with base-2
          logarithms) needed to encode the true labels using the model&apos;s probabilities, which is why{' '}
          <Link href="/machine-learning/information-theory" className={LINK}>
            Information Theory in Machine Learning
          </Link>{' '}
          keeps meeting it.
        </p>
        <DeepDive title="More than two classes" accentColor="emerald">
          <p>
            With K classes the model computes K scores z₁, …, z<sub>K</sub> and turns them into probabilities with the softmax, p<sub>k</sub> = e<sup>z<sub>k</sub></sup> / Σ
            <sub>j</sub> e<sup>z<sub>j</sub></sup>. The loss is −log p of the correct class, and its gradient with respect to the scores is again p minus the one-hot vector of the
            truth. Every network in this module that predicts digits, words or characters ends this way.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Accurate Is Not Calibrated"
          theme="emerald"
          description={<p>A model trained on two overlapping classes, scored on 4,000 fresh points. Scale its scores with the temperature and watch which numbers move.</p>}
        />
        <ClientOnly minHeight={660}>
          <CalibrationDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Accuracy only asks which side of ½ each prediction falls on. Calibration asks whether the probabilities mean what they say: of all the cases given 80%, about 80% should
          turn out positive. Dividing every score by a temperature T changes nothing about which side of ½ anything falls, and so leaves accuracy alone, while making the model
          more or less confident. Chuan Guo and colleagues found in 2017 that modern deep networks are often overconfident, and that fitting a single temperature on held-out data,
          temperature scaling, largely repairs it. A doctor, a weather forecaster or an automated system deciding when to ask a human needs probabilities that are calibrated, not
          just a good accuracy figure.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Logistic regression is a linear score passed through the sigmoid; its decision boundary is a straight line.</li>
          <li>Training minimises cross-entropy, whose gradient is (prediction − truth) × input.</li>
          <li>Cross-entropy punishes confident mistakes hard; squared error on probabilities barely notices them.</li>
          <li>On separable data the weights grow without bound unless regularised.</li>
          <li>Accuracy and calibration are different: temperature changes confidence without changing a single decision.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/statistics">Statistics</ModuleLink> for logistic regression as a statistical model, and <ModuleLink href="/probability">Probability</ModuleLink>{' '}
          for likelihood.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
