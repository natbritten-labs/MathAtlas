import type { Metadata } from 'next';
import Link from 'next/link';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Conv1DSlidingWindow } from '@/components/MachineLearning/Convolutions/Conv1DSlidingWindow';
import { Conv2DImageFilter } from '@/components/MachineLearning/Convolutions/Conv2DImageFilter';
import { EquivarianceDemo } from '@/components/MachineLearning/Convolutions/EquivarianceDemo';
import { PoolingDemo } from '@/components/MachineLearning/Convolutions/PoolingDemo';

export const metadata: Metadata = {
  title: 'Convolutions & Equivariance | Machine Learning | MathAtlas',
  description:
    'Convolution is the action of the translation group on functions. A CNN layer is a translation-equivariant linear map — representation theory inside every neural network.',
};

export default function ConvolutionsEquivariancePage() {
  return (
    <MachineLearningPageLayout slug="convolutions-equivariance">
      <PageHeader title="Convolutions & Equivariance" theme="cyan">
        <p>
          A convolutional network does one thing over and over: slide a small kernel across the
          input. Shift the input and the output shifts the same way, which is why CNNs suit images.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="1D Sliding Window"
          description="Draw a signal, pick a kernel, and watch the window slide one step at a time. Try the derivative kernel: it spikes wherever the input changes."
          theme="cyan"
        />
        <Conv1DSlidingWindow />
        <DeepDive title="Convolution" accentColor="emerald">
          <p>
            Strip a convolutional neural network down to its mathematical skeleton and you find
            one operation: <strong>convolution</strong>. In continuous form,
            <span className="font-mono"> (f ∗ g)(x) = ∫ f(t) g(x − t) dt</span>. Discretized,
            it is the dot product of a small kernel with a sliding window of the input. That is
            the only thing a convolutional layer does — repeatedly, with learned kernels, at
            every position.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Convolution:</strong>{' '}
              <span className="font-mono">(f ∗ g)(x) = Σ<sub>t</sub> f(t) g(x − t)</span>.
              In every deep learning library, the operation is actually <em>cross-correlation</em>
              {' '}(no kernel flip), but the algebraic property of equivariance is the same.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="2D Image Filter"
          description="Pick a kernel and see which parts of the image light up. The Sobel edge kernels respond to brightness changes in one direction."
          theme="cyan"
        />
        <Conv2DImageFilter />
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Translation Equivariance"
          description="Move the shift sliders. Translate-then-convolve and convolve-then-translate stay equal, so the residual stays at zero."
          theme="cyan"
        />
        <EquivarianceDemo />
        <DeepDive title="Equivariance" accentColor="emerald">
          <p>
            What makes this operation special is a single algebraic identity. Translate the
            input by s, then convolve, and you get the same answer as convolving first and
            translating the output by s:
            <span className="font-mono"> T<sub>s</sub>(f ∗ g) = (T<sub>s</sub>f) ∗ g</span>.
            A CNN layer is a <strong>translation-equivariant</strong> linear map. In the
            language of <Link href="/representation-theory" className="text-cyan-600 dark:text-cyan-400 hover:underline">representation theory</Link>,
            every linear map that commutes with the action of the translation group ℤ<sup>d</sup>{' '}
            on functions is a convolution with some kernel. Every other architecture choice in
            a CNN — pooling, padding, dilation — is a knob on this same group-theoretic
            structure.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Translation group ℤ<sup>d</sup>:</strong> the abelian group of integer
              shifts on a d-dimensional grid. It acts on the space of functions
              {' '}f : ℤ<sup>d</sup> → ℝ by{' '}
              <span className="font-mono">(T<sub>s</sub>f)(x) = f(x − s)</span>.
            </li>
            <li>
              <strong>Equivariance:</strong> a map L is G-equivariant if
              {' '}<span className="font-mono">L ∘ T<sub>g</sub> = T<sub>g</sub> ∘ L</span>{' '}
              for every g ∈ G. Convolution is the prototypical example for the translation
              group. Schur&apos;s lemma plus a Fourier argument shows that every
              translation-equivariant linear map on functions <em>is</em> a convolution.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Pooling and Local Invariance"
          description="Shift the input and compare the raw residual with the pooled one. Max pooling barely changes, trading precise position for invariance."
          theme="cyan"
        />
        <PoolingDemo />
        <DeepDive title="Equivariance vs invariance" accentColor="emerald">
          <p>
            Equivariance is not invariance. Equivariant means &quot;the output transforms in a
            predictable way when the input transforms&quot; — structure is preserved across the
            layer. Invariant means &quot;the output does not change at all&quot; — structure is
            discarded. Convolution is equivariant. Pooling adds a small dose of invariance.
            The full network composes them, and the field of <em>geometric deep learning</em>
            generalizes the same idea to other groups: rotations, permutations, gauges.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Equivariance vs invariance:</strong> equivariance means structure is
              preserved (the output transforms predictably). Invariance means structure is
              discarded (the output does not transform at all). A pooled-then-classified
              CNN goes equivariant → equivariant → ... → invariant.
            </li>
            <li>
              <strong>Geometric deep learning:</strong> swap the translation group for
              rotations (SO(2), SO(3)), permutations (graph neural networks), or gauge
              transformations (mesh CNNs). The corresponding equivariant linear maps are no
              longer ordinary convolutions, but the recipe — pick your group, find its
              equivariant maps — is the same.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>Convolution is the dot product of a kernel with every sliding window of the input.</li>
          <li>A CNN layer is a linear map that commutes with translations.</li>
          <li>Convolutions are equivariant; pooling moves the network toward invariance.</li>
          <li>
            Other groups give geometric deep learning. The mathematics is{' '}
            <Link href="/representation-theory" className="text-cyan-600 dark:text-cyan-400 hover:underline">
              representation theory
            </Link>.
          </li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
