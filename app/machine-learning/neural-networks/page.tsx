import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { HiddenUnitsDemo } from '@/components/MachineLearning/NeuralNetworks/HiddenUnitsDemo';
import { MlpTrainerDemo } from '@/components/MachineLearning/NeuralNetworks/MlpTrainerDemo';
import { DepthDemo } from '@/components/MachineLearning/NeuralNetworks/DepthDemo';

export const metadata: Metadata = {
  title: 'Neural Networks | Machine Learning | MathAtlas',
  description:
    'Neurons as bent lines, universal approximation built by hand and then learned, a multilayer perceptron trained live on spirals, and why depth multiplies what a network can represent.',
};

const LINK = 'text-module hover:underline';

export default function NeuralNetworksPage() {
  return (
    <MachineLearningPageLayout slug="neural-networks">
      <PageHeader title="Neural Networks" theme="emerald">
        <p>
          A neural network is a stack of simple functions: multiply by a matrix, add a vector, apply a fixed nonlinearity, repeat. Linear models, logistic regression and kernel machines need their
          features chosen in advance. A network learns its own, and that one change is behind most of what machine learning has done since 2012.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Bent Lines, Added Up"
          theme="emerald"
          description={<p>A network with one input, one hidden layer of ReLU units and one output. Build it by hand first, then let gradient descent try.</p>}
        />
        <ClientOnly minHeight={720}>
          <HiddenUnitsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each hidden unit computes a weighted sum of its inputs and passes it through an activation function. With the rectified linear unit, ReLU(z) = max(0, z), a unit with
          one input is a line bent once, flat on one side. The output layer adds such bent lines, so the network is piecewise linear with one kink per unit. That is already
          enough to approximate anything continuous.
        </p>
        <TheoremProof
          kind="Theorem"
          name="universal approximation, one dimension"
          accent="emerald"
          statement={
            <>
              Let f be continuous on [a, b] and ε &gt; 0. There is a network with one hidden layer of ReLU units, g(x) = c + Σ s<sub>i</sub> ReLU(x − k<sub>i</sub>), with |f(x) −
              g(x)| &lt; ε for every x in [a, b].
            </>
          }
        >
          <p>
            f is uniformly continuous on the closed interval, so there is a δ with |f(x) − f(y)| &lt; ε/2 whenever |x − y| &lt; δ. Choose knots a = k₀ &lt; k₁ &lt; ⋯ &lt; k
            <sub>N</sub> = b spaced less than δ apart, and let g be the broken line through the points (k<sub>i</sub>, f(k<sub>i</sub>)). On [k<sub>i</sub>, k<sub>i+1</sub>], g
            lies between f(k<sub>i</sub>) and f(k<sub>i+1</sub>), both within ε/2 of f(x), so |f(x) − g(x)| &lt; ε. Finally, a broken line is a sum of bent lines: with m
            <sub>i</sub> the slope of the i-th piece,
          </p>
          <Formula>
            <span className="whitespace-nowrap">g(x) = f(a) + m₀ ReLU(x − k₀)</span> <span className="whitespace-nowrap">+ Σ<sub>i≥1</sub> (m<sub>i</sub> − m<sub>i−1</sub>) ReLU(x − k<sub>i</sub>),</span>
          </Formula>
          <p>since each term switches on at its knot and changes the slope by exactly the right amount. This is the &ldquo;Build it by hand&rdquo; network in the demo.</p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          George Cybenko proved the version for sigmoid units and many inputs in 1989, Kurt Hornik extended it in 1991, and Moshe Leshno, Vladimir Lin, Allan Pinkus and Shimon
          Schocken showed in 1993 that any activation works except a polynomial. The theorem says such a network exists. It says nothing about how many units are needed, or
          whether training will find the weights, which is what the &ldquo;Train it&rdquo; mode tests.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Network Learns Its Own Features"
          theme="emerald"
          description={<p>A multilayer perceptron trained live. Change the data, the layers and the activation; the small tiles show what each first-layer unit computes.</p>}
        />
        <ClientOnly minHeight={1150}>
          <MlpTrainerDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          With layers h<sub>0</sub> = x and h<sub>l+1</sub> = σ(W<sub>l</sub>h<sub>l</sub> + b<sub>l</sub>), the last layer feeds a softmax exactly as in{' '}
          <Link href="/machine-learning/classification" className={LINK}>
            Classification
          </Link>
          . The difference is that everything before it is trained too: the hidden layers turn the inputs into features in which the classes become separable by a straight
          line. Without the nonlinearity σ the whole stack would collapse to one matrix and one straight boundary. The gradient of the loss with respect to every weight comes from{' '}
          <Link href="/machine-learning/backpropagation" className={LINK}>
            backpropagation
          </Link>
          , and the steps from Adam, one of the optimisers in{' '}
          <Link href="/machine-learning/loss-landscapes" className={LINK}>
            Loss Landscapes
          </Link>
          . Starting weights are random but scaled to the number of inputs (Xavier Glorot and Yoshua Bengio, 2010; Kaiming He and colleagues, 2015), so signals neither die out nor
          blow up on their way through the layers.
        </p>
        <DeepDive title="From the perceptron to the Nobel Prize" accentColor="emerald">
          <p>
            Warren McCulloch and Walter Pitts described threshold neurons as logic gates in 1943. Frank Rosenblatt&apos;s perceptron (1958) learned its weights from examples, and
            Marvin Minsky and Seymour Papert&apos;s book <em>Perceptrons</em> (1969) proved what a single layer cannot do, such as compute XOR, which the checkerboard data
            above generalise. Training several layers became practical with backpropagation, popularised by David Rumelhart, Geoffrey Hinton and Ronald Williams in 1986. Interest
            rose and fell until 2012, when the convolutional network of Alex Krizhevsky, Ilya Sutskever and Hinton, trained on graphics processors, won the ImageNet image
            recognition challenge by a wide margin. Yoshua Bengio, Hinton and Yann LeCun shared the 2018 Turing Award, and John Hopfield and Hinton the 2024 Nobel Prize in
            Physics, &ldquo;for foundational discoveries and inventions that enable machine learning with artificial neural networks&rdquo;.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why Depth?"
          theme="emerald"
          description={<p>The same number of units, arranged in a stack or side by side. Add layers and count the pieces.</p>}
        />
        <ClientOnly minHeight={620}>
          <DepthDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          One hidden layer is enough in principle, but it can be exponentially wasteful. Each layer of the deep network folds its input interval in half, and folds compose:
          after k layers there are 2<sup>k</sup> pieces from only 2k units. Matus Telgarsky proved in 2016 that this is unavoidable in general: for every k there are functions computed by
          networks with about k³ layers of constant width that no network with about k layers can approximate unless it has at least on the order of 2<sup>k</sup> units. Real data
          are not sawtooth functions, and how much this explains about practical networks is still argued over, but deep, narrow networks beating wide, shallow ones of the same
          size is what practice shows too.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A layer is an affine map followed by a fixed nonlinearity; without the nonlinearity, layers collapse into one.</li>
          <li>One hidden layer of ReLUs can approximate any continuous function on an interval: a broken line is a sum of bent lines.</li>
          <li>Existence is not learnability: training has to find the weights, and the theorem does not say how many units are needed.</li>
          <li>Hidden layers learn features that make the classes linearly separable for the final softmax.</li>
          <li>Depth composes: k layers of 2 units make 2<sup>k</sup> linear pieces, which one layer can only match with about 2<sup>k</sup> units.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for the chain rule behind training, and{' '}
          <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the hardware that made large networks practical.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
