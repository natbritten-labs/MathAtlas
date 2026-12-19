import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FilterDemo } from '@/components/MachineLearning/Convolutions/FilterDemo';
import { EquivarianceDemo } from '@/components/MachineLearning/Convolutions/EquivarianceDemo';
import { TinyCnnDemo } from '@/components/MachineLearning/Convolutions/TinyCnnDemo';

export const metadata: Metadata = {
  title: 'Convolutions and Equivariance | Machine Learning | MathAtlas',
  description:
    'A 3 × 3 kernel slid across an image, why convolution commutes with shifting and a dense layer does not, and a tiny convolutional network trained live on real handwritten digits.',
};

const LINK = 'text-module hover:underline';

export default function ConvolutionsEquivariancePage() {
  return (
    <MachineLearningPageLayout slug="convolutions-equivariance">
      <PageHeader title="Convolutions and Equivariance" theme="emerald">
        <p>
          A cat is a cat wherever it sits in a photograph. A network that knows this in advance has far less to learn than one that must discover it separately at every pixel.
          Convolutional layers build in that one fact, and it made them the workhorse of computer vision for a decade.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Kernel Slides Across an Image"
          theme="emerald"
          description={<p>Pick a kernel, draw on the input, and tap any output pixel to see the nine products that made it.</p>}
        />
        <ClientOnly minHeight={760}>
          <FilterDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A convolution computes each output pixel as a weighted sum of the input pixels around it, using the same small grid of weights, the kernel, at every position:
        </p>
        <Formula>
          (x ⋆ k)[i, j] = Σ<sub>u,v</sub> k[u, v] · x[i + u, j + v].
        </Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Strictly this is cross-correlation; a mathematician&apos;s convolution flips the kernel first, which makes no difference when the kernel is learned. Fixed kernels like
          the Sobel edge detectors here were designed by hand for decades. A convolutional network learns its kernels from data instead, and stacks layers of them, so later
          layers combine edges into strokes, strokes into parts and parts into objects. The design echoes David Hubel and Torsten Wiesel&apos;s finding, from 1959 on, that
          neurons in the visual cortex respond to edges in small patches of the visual field; Kunihiko Fukushima&apos;s neocognitron (1980) built on it, and Yann LeCun and
          colleagues trained convolutional networks by backpropagation to read handwritten zip codes in 1989.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Shift, Then Apply, or Apply, Then Shift"
          theme="emerald"
          description={<p>Two routes from the same input. For a convolution they always meet; for a dense layer they do not.</p>}
        />
        <ClientOnly minHeight={760}>
          <EquivarianceDemo />
        </ClientOnly>
        <TheoremProof
          kind="Proposition"
          name="convolution is translation equivariant"
          accent="emerald"
          statement={
            <>
              Let (T<sub>a,b</sub>x)[i, j] = x[i − a, j − b] shift an image by (a, b) on an unbounded grid. Then for every kernel k, (T<sub>a,b</sub>x) ⋆ k = T<sub>a,b</sub>(x ⋆
              k).
            </>
          }
        >
          <p>Expand both sides at a pixel (i, j):</p>
          <Formula>
            <span className="whitespace-nowrap">((T<sub>a,b</sub>x) ⋆ k)[i, j]</span> <span className="whitespace-nowrap">= Σ k[u, v] · x[i + u − a, j + v − b]</span> <span className="whitespace-nowrap">= (x ⋆ k)[i − a, j − b]</span> <span className="whitespace-nowrap">= (T<sub>a,b</sub>(x ⋆ k))[i, j].</span>
          </Formula>
          <p>
            On a finite image the same holds wherever neither route pushes pixels past the border, which is why the demo keeps its digit away from the edges. Conversely, any
            linear layer that commutes with every shift must be a convolution: its output at (i, j) can depend on the input only through offsets from (i, j).
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Equivariance means features move with the input. Invariance, an output that does not move at all, comes later in the network: max pooling keeps only the largest response
          in each small block, so a one-pixel shift often changes nothing, and a final pooling over the whole image discards position altogether. Weight sharing also slashes the
          parameter count: 9 numbers in place of 65,536 for a 16 × 16 image, and the gap grows with the square of the number of pixels.
        </p>
        <DeepDive title="Symmetry as a design principle" accentColor="emerald">
          <p>
            Translation is one symmetry among many. Taco Cohen and Max Welling&apos;s group-equivariant networks (2016) build in rotations and reflections as well, and the
            &ldquo;geometric deep learning&rdquo; programme of Michael Bronstein, Joan Bruna, Taco Cohen and Petar Veličković (2021) describes convolutional networks, graph
            networks and transformers as networks equivariant to different symmetry groups. A transformer layer without position information is equivariant to permutations of
            its inputs, as{' '}
            <Link href="/machine-learning/attention-and-transformers" className={LINK}>
              Attention and Transformers
            </Link>{' '}
            shows. Since the Vision Transformer (Alexey Dosovitskiy and colleagues, 2020) many vision systems use attention instead of convolution, learning approximate
            translation equivariance from large amounts of data rather than having it built in.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Tiny Convolutional Network"
          theme="emerald"
          description={<p>Trained live on 640 real handwritten digits and tested on 160 it never sees. Watch the filters take shape, then compare a dense network of similar size.</p>}
        />
        <ClientOnly minHeight={900}>
          <TinyCnnDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The network is convolution, ReLU, pooling and one dense layer, the pattern of LeNet-5 (LeCun, Léon Bottou, Yoshua Bengio and Patrick Haffner, 1998) at toy scale. Its
          gradients come from{' '}
          <Link href="/machine-learning/backpropagation" className={LINK}>
            backpropagation
          </Link>{' '}
          through each stage: the gradient of a convolution with respect to its kernel is itself a correlation of the input with the upstream gradient, and max pooling passes
          the gradient only to the cell that won. In 2012 AlexNet, a much deeper network of the same kind trained on a million ImageNet photographs, cut the error of the best
          previous image classifiers sharply and started the current era of deep learning.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A convolution applies one small kernel at every position: local connections and shared weights.</li>
          <li>Shifting the input shifts the output by the same amount (translation equivariance); a dense layer has no such property.</li>
          <li>Pooling turns equivariance into approximate invariance to small shifts.</li>
          <li>Weight sharing cuts parameters from the square of the image size to the size of the kernel.</li>
          <li>In networks trained on photographs, the first layer&apos;s learned filters typically come out as edge and colour detectors, much like the hand-designed ones.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for convolution as a structured matrix, and{' '}
          <ModuleLink href="/fourier">Fourier</ModuleLink> for the convolution theorem.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Digit data: E. Alpaydin and C. Kaynak, Optical Recognition of Handwritten Digits, UCI Machine Learning Repository, 1998, doi:10.24432/C50P49, licensed CC BY 4.0.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
