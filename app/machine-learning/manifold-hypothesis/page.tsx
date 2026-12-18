import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SwissRollDemo } from '@/components/MachineLearning/Manifolds/SwissRollDemo';
import { TsneDemo } from '@/components/MachineLearning/Manifolds/TsneDemo';
import { IntrinsicDimensionDemo } from '@/components/MachineLearning/Manifolds/IntrinsicDimensionDemo';

export const metadata: Metadata = {
  title: 'The Manifold Hypothesis | Machine Learning | MathAtlas',
  description:
    'Unroll a Swiss roll with Isomap where PCA fails, run t-SNE on handwritten digits and see what its pictures do and do not show, and estimate how many dimensions data really has with TwoNN.',
};

const LINK = 'text-module hover:underline';

export default function ManifoldHypothesisPage() {
  return (
    <MachineLearningPageLayout slug="manifold-hypothesis">
      <PageHeader title="The Manifold Hypothesis" theme="emerald">
        <p>
          A 224 × 224 colour image is 150,528 numbers, but almost every point of that space is static. Real photographs, voices and sentences occupy a vanishingly thin part of it,
          and the manifold hypothesis says that part is close to a surface of far lower dimension, a manifold. If so, the job of learning is to find the surface and work along it.
          This lesson unrolls a surface, draws a map of one, and measures a dimension.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Unrolling a Swiss Roll"
          theme="emerald"
          description={<p>A flat sheet rolled up in 3D. PCA flattens it; Isomap unrolls it. Then give each point more neighbours until the unrolling breaks.</p>}
        />
        <ClientOnly minHeight={980}>
          <SwissRollDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          <Link href="/machine-learning/pca" className={LINK}>
            PCA
          </Link>{' '}
          finds the best flat subspace, so it cannot undo a curl: two points on neighbouring layers are close in space but far apart along the sheet. Joshua Tenenbaum, Vin de Silva
          and John Langford&apos;s Isomap (2000) estimates distance along the sheet by hopping between nearby points, then lays the points out to match those distances. Locally
          linear embedding, by Sam Roweis and Lawrence Saul, appeared in the same issue of Science. Both need the neighbourhood to be small enough to follow the surface and large
          enough to connect it, a trade-off with no universal answer.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Maps of High-Dimensional Data"
          theme="emerald"
          description={<p>t-SNE runs live on handwritten digits. Then try the other two datasets, built to show what a t-SNE picture cannot tell you.</p>}
        />
        <ClientOnly minHeight={860}>
          <TsneDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          t-SNE, by Laurens van der Maaten and Geoffrey Hinton (2008), gives each point a probability distribution over its neighbours in the data, and another over its neighbours
          in the picture, and moves the picture to minimise the{' '}
          <Link href="/machine-learning/information-theory" className={LINK}>
            KL divergence
          </Link>{' '}
          between them. Because KL(P‖Q) punishes losing a true neighbour far more than inventing a false one, it keeps neighbourhoods faithfully and lets everything else go. Martin
          Wattenberg, Fernanda Viégas and Ian Johnson&apos;s guide &ldquo;How to Use t-SNE Effectively&rdquo; (2016) set out the cautions the demo shows: cluster sizes and
          distances between clusters are not reliable, random data can look clustered, and perplexity matters. UMAP (Leland McInnes, John Healy and James Melville, 2018) is faster
          and keeps somewhat more large-scale structure, but needs the same care.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Many Dimensions?"
          theme="emerald"
          description={<p>Estimate the dimension of a dataset from nothing but nearest-neighbour distances. Compare data whose answer is known with the digits.</p>}
        />
        <ClientOnly minHeight={760}>
          <IntrinsicDimensionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In d dimensions the number of points within distance r grows like r<sup>d</sup>, so the way neighbour distances grow reveals d. Elena Facco, Maria d&apos;Errico, Alex
          Rodriguez and Alessandro Laio&apos;s TwoNN (2017) uses only each point&apos;s two nearest neighbours, which keeps the measurement local, where a curved manifold looks
          flat.
        </p>
        <TheoremProof
          kind="Proposition"
          name="the TwoNN law"
          accent="emerald"
          statement={
            <>
              If, near a point, the data form a uniform random scatter (a Poisson process) of density ρ in d dimensions, then the ratio μ = r₂/r₁ of the distances to its second and
              first nearest neighbours satisfies P(μ &gt; x) = x<sup>−d</sup> for x ≥ 1, whatever ρ. The maximum-likelihood estimate of d from N ratios is N / Σ log μ<sub>i</sub>.
            </>
          }
        >
          <p>
            Let V(r) = ωr<sup>d</sup> be the volume of a ball of radius r, so the number of points inside is Poisson with mean ρV(r). Then P(r₁ &gt; r) = e
            <sup>
              −ρωr<sup>d</sup>
            </sup>
            , and given r₁ = r, μ &gt; x exactly when the shell between r and xr is empty, which has probability e
            <sup>
              −ρω(x<sup>d</sup> − 1)r<sup>d</sup>
            </sup>
            . Averaging over r₁, whose density is ρωd r<sup>d−1</sup>e
            <sup>
              −ρωr<sup>d</sup>
            </sup>
            :
          </p>
          <Formula>
            P(μ &gt; x) = ∫₀<sup>∞</sup> ρωd r<sup>d−1</sup> e
            <sup>
              −ρωx<sup>d</sup>r<sup>d</sup>
            </sup>{' '}
            dr = x<sup>−d</sup>.
          </Formula>
          <p>
            So μ has density d x<sup>−d−1</sup>, and the log-likelihood of N ratios is N log d − (d + 1) Σ log μ<sub>i</sub>. Setting its derivative N/d − Σ log μ<sub>i</sub> to
            zero gives the estimate. Taking logs, −log P(μ &gt; x) = d log x, which is the straight line in the demo.
          </p>
        </TheoremProof>
        <DeepDive title="Real images, and what the hypothesis buys" accentColor="emerald">
          <p>
            Phillip Pope and colleagues (ICLR 2021) estimated that ImageNet, whose images at the usual 224 × 224 pixels are 150,528 numbers each, has intrinsic dimension between 26 and 43, and that across
            datasets the number of training examples a classifier needs tracks the intrinsic dimension rather than the pixel count. That is the practical content of the manifold
            hypothesis: learning is hard in the dimension of the data&apos;s surface, not of its coordinates, which is how the{' '}
            <Link href="/machine-learning/nearest-neighbours-and-trees" className={LINK}>
              curse of dimensionality
            </Link>{' '}
            is escaped in practice. It remains a hypothesis: estimates depend on the scale and the estimator, and real data may be a union of pieces of different dimension rather
            than one smooth surface.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Real data occupy a thin, curved region of their coordinate space; the manifold hypothesis says it is close to a low-dimensional surface.</li>
          <li>PCA finds flat structure only; Isomap follows a curved surface by measuring distances hop by hop between neighbours.</li>
          <li>t-SNE keeps neighbours together, but cluster sizes and the gaps between clusters in its pictures are not reliable, and noise can look clustered.</li>
          <li>Intrinsic dimension can be estimated from nearest-neighbour distances alone; TwoNN reads it off a straight line.</li>
          <li>Handwritten digits with 64 pixels sit on something like an 8-dimensional surface; ImageNet&apos;s 150,528 numbers per image, on a few dozen.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/topology/manifolds">Topology</ModuleLink> for what a manifold is, and <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the
          eigenvectors behind PCA and multidimensional scaling.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
