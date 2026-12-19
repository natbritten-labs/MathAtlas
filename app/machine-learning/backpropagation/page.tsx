import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphStepperDemo } from '@/components/MachineLearning/Backpropagation/GraphStepperDemo';
import { GradientCheckDemo } from '@/components/MachineLearning/Backpropagation/GradientCheckDemo';
import { VanishingGradientsDemo } from '@/components/MachineLearning/Backpropagation/VanishingGradientsDemo';

export const metadata: Metadata = {
  title: 'Backpropagation | Machine Learning | MathAtlas',
  description:
    'Reverse-mode automatic differentiation stepped node by node through a computation graph, gradient checking and the floating-point trade-off in finite differences, and vanishing and exploding gradients in deep networks.',
};

const LINK = 'text-module hover:underline';

export default function BackpropagationPage() {
  return (
    <MachineLearningPageLayout slug="backpropagation">
      <PageHeader title="Backpropagation" theme="emerald">
        <p>
          Training a network needs the derivative of the loss with respect to every weight, and a large network has billions of them. Backpropagation computes all of them for
          about the cost of running the network twice. It is the chain rule, applied in the right order.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Backward Pass, One Node at a Time"
          theme="emerald"
          description={<p>One neuron and its loss, written out as a graph of elementary operations. Step the backward pass from the loss to the inputs.</p>}
        />
        <ClientOnly minHeight={860}>
          <GraphStepperDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Any computation built from elementary operations is a directed acyclic graph: each node is computed from its parents, and each operation knows its own local derivatives,
          such as ∂(uv)/∂u = v or σ′(z) = σ(z)(1 − σ(z)). The forward pass computes values from the inputs to the loss. The backward pass then runs the other way.
        </p>
        <TheoremProof
          kind="Theorem"
          name="reverse-mode differentiation"
          accent="emerald"
          statement={
            <>
              In a computation graph with output L, set ∂L/∂L = 1 and visit the other nodes in reverse topological order, computing ∂L/∂v = Σ (∂L/∂c)(∂c/∂v) over the
              children c of v. Then every ∂L/∂v is correct, and the total work is proportional to the number of edges, a constant multiple of the cost of the forward pass.
            </>
          }
        >
          <p>
            L depends on v only through v&apos;s children, so the multivariable chain rule gives the formula. Reverse topological order guarantees that when v is visited, every
            child c has already been visited and its ∂L/∂c is final; induction on the order finishes the argument. Each edge contributes one multiplication and one addition, once.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The alternative, forward mode, carries derivatives along with values from the inputs, and gives the derivative with respect to one input per pass. For one loss and n
          parameters, reverse mode needs one backward pass where forward mode or finite differences need about n. Seppo Linnainmaa described reverse-mode differentiation in his
          1970 master&apos;s thesis; Paul Werbos proposed using it to train neural networks in 1974, and the 1986 paper of David Rumelhart, Geoffrey Hinton and Ronald Williams made
          it the standard method. Libraries such as PyTorch and JAX build the graph automatically as the forward computation runs, as the small{' '}
          <code className="text-xs">Value</code> class behind this demo does for scalars.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Checking a Gradient"
          theme="emerald"
          description={<p>Finite differences need no calculus, which makes them the standard check on a hand-written gradient, if the step size is chosen well. Sweep it.</p>}
        />
        <ClientOnly minHeight={680}>
          <GradientCheckDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          By Taylor&apos;s theorem, f(w + ε) = f(w) + εf′(w) + ½ε²f″(w) + ⋯, so the forward difference is off by about ½εf″, and in the central difference the even terms cancel,
          leaving about ⅙ε²f‴. But a computer stores each value of f with relative error around u ≈ 1.1 × 10⁻¹⁶, and the difference quotient divides that error by ε. The total
          error of the forward difference is therefore roughly
        </p>
        <Formula>½ε|f″| + u|f|/ε,</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          smallest when ε is about √u ≈ 10⁻⁸; for the central difference the balance point is near u<sup>1/3</sup> ≈ 5 × 10⁻⁶. The V-shaped curves are these two terms meeting. A
          gradient check compares backpropagation with a central difference at a few random points, and a relative disagreement much larger than 10⁻⁶ usually means a bug.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Vanishing and Exploding Gradients"
          theme="emerald"
          description={<p>A deep network at initialisation. Change the activation, the depth and the scale of the starting weights, and watch the gradient reaching each layer.</p>}
        />
        <ClientOnly minHeight={640}>
          <VanishingGradientsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The backward pass through a layer multiplies by the transposed weight matrix and by the slopes of the activation, so the gradient reaching layer 1 of a deep network is a
          product of many such factors. If they are typically below 1 the product vanishes exponentially with depth; above 1, it explodes. The sigmoid&apos;s slope is at most ¼,
          which is why deep sigmoid networks were so hard to train, as Sepp Hochreiter analysed in 1991 and Yoshua Bengio, Patrice Simard and Paolo Frasconi in 1994.
        </p>
        <DeepDive title="How deep networks became trainable" accentColor="emerald">
          <p>
            Several fixes arrived together. ReLU activations have slope exactly 1 where they are active. Initialisation scaled to the fan-in keeps the signal&apos;s size constant
            from layer to layer on average (Glorot and Bengio, 2010; He and colleagues, 2015). Normalisation layers rescale activations as the network trains (batch
            normalisation, Sergey Ioffe and Christian Szegedy, 2015; layer normalisation, Jimmy Ba, Jamie Kiros and Hinton, 2016). Most important, residual connections (Kaiming
            He, Xiangyu Zhang, Shaoqing Ren and Jian Sun, 2015) compute h + f(h) instead of f(h), so the backward pass always has a path along which the gradient is copied
            unchanged. Every transformer block in{' '}
            <Link href="/machine-learning/attention-and-transformers" className={LINK}>
              Attention and Transformers
            </Link>{' '}
            uses both residual connections and layer normalisation.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Any computation is a graph of elementary operations, each with known local derivatives.</li>
          <li>Visiting the graph backwards and multiplying by local derivatives gives every partial derivative of the loss in one pass.</li>
          <li>The cost is a small multiple of the forward pass, however many parameters there are.</li>
          <li>Finite differences trade truncation error against rounding error; the best step is near 10⁻⁸ (forward) or 10⁻⁵ (central).</li>
          <li>Gradients in deep networks are long products, so they vanish or explode unless activations, initialisation and architecture keep the factors near 1.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for the chain rule, and <ModuleLink href="/optimization">Optimization</ModuleLink>{' '}
          for what is done with the gradient once it is known.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
