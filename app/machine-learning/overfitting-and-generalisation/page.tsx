import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { BiasVarianceDemo } from '@/components/MachineLearning/Overfitting/BiasVarianceDemo';
import { RidgeCvDemo } from '@/components/MachineLearning/Overfitting/RidgeCvDemo';
import { DoubleDescentDemo } from '@/components/MachineLearning/Overfitting/DoubleDescentDemo';

export const metadata: Metadata = {
  title: 'Overfitting and Generalisation | Machine Learning | MathAtlas',
  description:
    'Why models that fit their training data can fail on new data: the bias–variance decomposition measured by refitting, ridge regularisation chosen by cross-validation, regularisation as a Bayesian prior, and double descent with random features.',
};

const LINK = 'text-module hover:underline';

export default function OverfittingPage() {
  return (
    <MachineLearningPageLayout slug="overfitting-and-generalisation">
      <PageHeader title="Overfitting and Generalisation" theme="emerald">
        <p>
          A model is only useful if it works on examples it has never seen. That is generalisation, and its failure, overfitting, is the central worry of machine learning. This
          lesson takes the error on new data apart into pieces you can measure, shows the two standard cures, and ends with a modern surprise: past a certain point, adding
          parameters can make a model generalise better.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Bias and Variance"
          theme="emerald"
          description={<p>Every faint curve is the same model fitted to a different random training set. Change the degree and the number of examples.</p>}
        />
        <ClientOnly minHeight={860}>
          <BiasVarianceDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The training set is random, so the fitted model is random too. Two things can go wrong. The fits can be wrong on average, missing the pattern however much data they
          see: that is bias, and stiff models have a lot of it. Or the fits can depend heavily on which examples happened to be drawn: that is variance, and flexible models have a
          lot of it. For squared error the expected test error splits exactly into these two pieces and the noise.
        </p>
        <TheoremProof
          kind="Theorem"
          name="bias–variance decomposition"
          accent="emerald"
          statement={
            <>
              Let y = f(x) + ε with E[ε] = 0 and Var ε = σ², and let f̂ be fitted on a random training set independent of ε. At any x,
              E[(y − f̂(x))²] = (E f̂(x) − f(x))² + Var f̂(x) + σ².
            </>
          }
        >
          <p>Write m = E f̂(x). Then y − f̂ = ε + (f − m) + (m − f̂), three terms. Square and take expectations:</p>
          <Formula><span className="whitespace-nowrap">E[(y − f̂)²] = E[ε²] + (f − m)²</span> <span className="whitespace-nowrap">+ E[(m − f̂)²] + cross terms.</span></Formula>
          <p>
            The cross terms vanish: ε has mean 0 and is independent of f̂, and E[m − f̂] = 0 by the definition of m, while f − m is a constant. What remains is σ² + bias² + variance.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Regularisation and Cross-Validation"
          theme="emerald"
          description={<p>A degree-12 polynomial on 25 points, with a penalty on the size of its coefficients. Slide the penalty, or let cross-validation choose it.</p>}
        />
        <ClientOnly minHeight={860}>
          <RidgeCvDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Rather than choose a smaller model, keep the flexible one and penalise it for using its flexibility: minimise the squared error plus λ times the sum of squared
          coefficients. This is ridge regression (Arthur Hoerl and Robert Kennard, 1970; Andrey Tikhonov had introduced the same idea for ill-posed problems in 1943). The penalty
          strength cannot be chosen by training error, which always prefers λ = 0, and must not be chosen by test error, which would then stop being a fair test. Cross-validation
          estimates test error from the training data alone, by holding out each fold in turn.
        </p>
        <DeepDive title="Regularisation as a prior belief" accentColor="emerald">
          <p>
            Bayesian inference reads the same calculation differently. Suppose the noise is Gaussian with variance σ², and before seeing any data we believe each coefficient is
            drawn from a Gaussian with mean 0 and variance τ². Bayes&apos; theorem says the posterior probability of coefficients c is proportional to likelihood × prior:
          </p>
          <Formula>
            <span className="whitespace-nowrap">p(c | data) ∝ exp(−Σ(yᵢ − f<sub>c</sub>(xᵢ))² / 2σ²)</span> <span className="whitespace-nowrap">× exp(−Σ c<sub>k</sub>² / 2τ²).</span>
          </Formula>
          <p>
            Taking −log, the most probable coefficients (the maximum a posteriori estimate) minimise Σ(yᵢ − f<sub>c</sub>(xᵢ))² + (σ²/τ²) Σ c<sub>k</sub>²: ridge regression with
            λ = σ²/τ². A strong penalty is a confident prior belief that the coefficients are small. Weight decay in neural networks is the same penalty. A full Bayesian treatment
            keeps the whole posterior rather than its peak, and so reports how uncertain the fit is; <ModuleLink href="/statistics">Statistics</ModuleLink> and{' '}
            <ModuleLink href="/probability">Probability</ModuleLink> develop that side.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Double Descent"
          theme="emerald"
          description={<p>Least squares on p random features with 20 training points. The chart averages ten draws of the features; the lower plot shows one fit.</p>}
        />
        <ClientOnly minHeight={880}>
          <DoubleDescentDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The classical picture says test error is U-shaped in model size. Modern networks have far more parameters than training examples, fit their training data perfectly, and
          still generalise well, which the U-shaped picture cannot explain. Mikhail Belkin, Daniel Hsu, Siyuan Ma and Soumik Mandal (PNAS, 2019) showed a fuller curve: test error
          rises to a peak where the parameters just suffice to interpolate the data, then falls again as the model grows beyond it. Preetum Nakkiran and colleagues (2019, published
          at ICLR 2020) found the same shape in deep networks, as a function of size and of training time. In the demo the second descent happens because, among the infinitely
          many interpolating fits, least squares picks the one with the smallest weights, an implicit form of regularisation.
        </p>
        <DeepDive title="What double descent does and does not say" accentColor="emerald">
          <p>
            The peak is real but fragile: it sits where the number of parameters matches the number of examples, and a well-tuned penalty largely removes it, as the demo&apos;s
            ridge option shows. Whether the second descent ends below the first depends on the problem, the features and the noise. Peaks like this had been noticed earlier, for
            example in studies of simple neural networks and linear discriminants in the 1990s; what was new in 2019 was connecting them to the behaviour of huge models. Why large
            networks generalise as well as they do is still an active research question.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Expected test error = bias² + variance + noise; stiff models have bias, flexible ones variance.</li>
          <li>Regularisation penalises flexibility instead of removing it; ridge regression is the Bayesian estimate under a Gaussian prior.</li>
          <li>Cross-validation chooses settings using training data only, so the test set stays honest.</li>
          <li>Beyond the interpolation threshold, more parameters can lower test error again: double descent, driven here by the minimum-norm solution.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/machine-learning/learning-from-examples" className={LINK}>
            Learning from Examples
          </Link>{' '}
          for train and test error, and <ModuleLink href="/statistics">Statistics</ModuleLink> for estimators and their bias.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
