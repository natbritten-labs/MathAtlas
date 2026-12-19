import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { LineByHandDemo } from '@/components/MachineLearning/LearningFromExamples/LineByHandDemo';
import { CurveFitDemo } from '@/components/MachineLearning/LearningFromExamples/CurveFitDemo';
import { MoreDataDemo } from '@/components/MachineLearning/LearningFromExamples/MoreDataDemo';

export const metadata: Metadata = {
  title: 'Learning from Examples | Machine Learning | MathAtlas',
  description:
    'What machine learning means: choose a model with adjustable numbers, measure its error with a loss, and adjust the numbers to shrink it. Fit a line by hand, then curves of any degree, and test them on examples held back.',
};

const LINK = 'text-module hover:underline';

export default function LearningFromExamplesPage() {
  return (
    <MachineLearningPageLayout slug="learning-from-examples">
      <PageHeader title="Learning from Examples" theme="emerald">
        <p>
          A spam filter, a speech recogniser and a chatbot have one thing in common: nobody wrote down the rules they follow. Instead, someone collected examples, chose a model
          with many adjustable numbers, and let a computer adjust the numbers until the model agreed with the examples. That is what &ldquo;learning&rdquo; means in machine
          learning, and the smallest case shows every part of it: a handful of points, and a line.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Fit a Line by Hand"
          theme="emerald"
          description={
            <p>
              Drag the two large dots to move the line, or use the sliders. Each shaded square is one error squared. Make the squares as small as you can, then let gradient
              descent take over.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <LineByHandDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Three choices define every learning problem. The <strong>model</strong> is a family of functions with adjustable numbers, its <strong>parameters</strong>: here lines
          y = wx + b with parameters w and b. The <strong>loss</strong> scores how badly a choice of parameters fits the examples: here the mean of the squared vertical errors.
          The <strong>optimiser</strong> searches for parameters with a small loss. Gradient descent, the optimiser almost every neural network uses, repeatedly nudges each
          parameter a little in the direction that lowers the loss fastest. See{' '}
          <Link href="/machine-learning/loss-landscapes" className={LINK}>
            Loss Landscapes and Gradient Descent
          </Link>{' '}
          for how it behaves.
        </p>
        <Theorem kind="Definition" name="empirical risk minimisation" accent="emerald">
          Given examples (x₁, y₁), …, (xₙ, yₙ), a model f<sub>θ</sub> with parameters θ and a loss ℓ, learning means finding θ that makes the average loss on the examples
          small:
        </Theorem>
        <Formula>
          <span className="whitespace-nowrap">minimise L(θ) = (1/n) Σ<sub>i</sub> ℓ(f<sub>θ</sub>(x<sub>i</sub>), y<sub>i</sub>),</span> <span className="whitespace-nowrap">for example ℓ(ŷ, y) = (ŷ − y)².</span>
        </Formula>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="More Wiggle, Less Truth"
          theme="emerald"
          description={
            <p>
              A polynomial of degree d has d + 1 adjustable numbers. Raise the degree and watch the training error (blue points) fall while the error on the held-out points
              (rose rings) does something else.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <CurveFitDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The goal is not to fit the examples; it is to predict new ones. The examples are a sample, and any sample has accidents in it. A flexible enough model fits the accidents
          too, and then predicts worse. So machine learning keeps some examples back, the <strong>test set</strong>, never used for fitting, and judges a model by its error there.
          When a model does well on its training examples and badly on new ones, it has <strong>overfitted</strong>; when it does badly on both, it is too simple and has{' '}
          <strong>underfitted</strong>. The lesson{' '}
          <Link href="/machine-learning/overfitting-and-generalisation" className={LINK}>
            Overfitting and Generalisation
          </Link>{' '}
          measures both effects and the cures for them.
        </p>
        <DeepDive title="Why “learning” and not just “fitting”?" accentColor="emerald">
          <p>
            Fitting a line to data by least squares goes back to Adrien-Marie Legendre (1805) and Carl Friedrich Gauss (1809). The phrase &ldquo;machine learning&rdquo; is usually
            credited to Arthur Samuel, whose 1959 paper &ldquo;Some Studies in Machine Learning Using the Game of Checkers&rdquo; described a program that improved its play by adjusting
            the weights of a scoring function from experience. The mathematics was the same; what changed was the scale and the purpose. Statistics usually fits a small model
            to understand the process that made the data. Machine learning usually fits a large model to predict well on new cases, and is content to treat it as a black box if it
            does.
          </p>
          <p>
            Tom Mitchell&apos;s textbook definition (1997) captures the modern view: a program learns from experience E with respect to a task T and a performance measure P if
            its performance at T, as measured by P, improves with E. In the demos, E is the examples, T is predicting y from x, and P is the test error.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="What More Data Buys"
          theme="emerald"
          description={<p>Each point is averaged over 24 fresh training sets. Change the model&apos;s degree and pick a training-set size to read the numbers.</p>}
        />
        <ClientOnly minHeight={620}>
          <MoreDataDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          These are learning curves. With few examples, a flexible model fits them closely and predicts badly; as examples accumulate, the two errors converge, and they converge
          to the noise floor only if the model is flexible enough to represent the pattern. That is the basic economics of machine learning: a bigger model needs more data to pin
          it down, and in return can capture more. Modern language models push both to extremes, as{' '}
          <Link href="/machine-learning/language-models" className={LINK}>
            Language Models
          </Link>{' '}
          shows with the published scaling laws.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Learning is optimisation: choose a model with parameters, a loss that measures error, and an optimiser that lowers the loss on the training examples.</li>
          <li>What matters is the error on new examples. Hold some back as a test set and never fit to them.</li>
          <li>Too simple a model underfits; too flexible a model, for the amount of data, overfits and memorises noise.</li>
          <li>More data narrows the gap between training and test error and lets a more flexible model pay off.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/statistics">Statistics</ModuleLink> for regression as a statistical model with uncertainty, and{' '}
          <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for least squares as projection.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
