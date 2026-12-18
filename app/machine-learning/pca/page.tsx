import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { VarianceDirectionDemo } from '@/components/MachineLearning/Pca/VarianceDirectionDemo';
import { EigendigitsDemo } from '@/components/MachineLearning/Pca/EigendigitsDemo';
import { CompressionDemo } from '@/components/MachineLearning/Pca/CompressionDemo';

export const metadata: Metadata = {
  title: 'Principal Component Analysis | Machine Learning | MathAtlas',
  description:
    'The direction of greatest variance is the top eigenvector of the covariance matrix. PCA computed live on 800 real handwritten digits: eigendigits, a two-number map of the data, and compression.',
};

const LINK = 'text-module hover:underline';

export default function PcaPage() {
  return (
    <MachineLearningPageLayout slug="pca">
      <PageHeader title="Principal Component Analysis" theme="emerald">
        <p>
          An 8 × 8 image of a digit is a list of 64 numbers, a point in 64-dimensional space. Real digits do not fill that space: neighbouring pixels move together, and most
          random lists of 64 numbers look like nothing at all. Principal component analysis finds the few directions in which the data actually vary, using no labels and nothing
          but one eigenvalue problem.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Direction of Greatest Variance"
          theme="emerald"
          description={<p>Turn the green direction. Every point is projected onto it, and the chart plots how spread out the projections are.</p>}
        />
        <ClientOnly minHeight={920}>
          <VarianceDirectionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Centre the data and collect it in the covariance matrix C, whose entry C<sub>ij</sub> is the average of (x<sub>i</sub> − mean)(x<sub>j</sub> − mean). The variance of
          the projections onto a unit direction u is uᵀCu, and the curve in the chart is this quadratic form going round the circle of directions. Karl Pearson posed the problem
          in 1901 as finding the line that best fits a cloud of points; Harold Hotelling named the principal components in 1933.
        </p>
        <TheoremProof
          kind="Theorem"
          name="principal components are eigenvectors"
          accent="emerald"
          statement={
            <>
              Let C be a covariance matrix with eigenvalues λ₁ ≥ λ₂ ≥ ⋯ ≥ λ<sub>d</sub> ≥ 0 and orthonormal eigenvectors v₁, …, v<sub>d</sub>. Over unit vectors u, the variance
              uᵀCu is largest at u = v₁, where it equals λ₁. Among directions orthogonal to v₁ it is largest at v₂, and so on.
            </>
          }
        >
          <p>
            C is symmetric, so its eigenvectors form an orthonormal basis (the spectral theorem). Write u = Σ c<sub>i</sub>v<sub>i</sub> with Σ c<sub>i</sub>² = 1. Then
          </p>
          <Formula>
            uᵀCu = Σ λ<sub>i</sub>c<sub>i</sub>² ≤ λ₁ Σ c<sub>i</sub>² = λ₁,
          </Formula>
          <p>
            with equality when all the weight is on v₁. Requiring u ⊥ v₁ forces c₁ = 0, and the same argument gives λ₂ at v₂. Every eigenvalue is at least 0 because uᵀCu is an
            average of squares.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Eigendigits"
          theme="emerald"
          description={
            <p>PCA of 800 real handwritten digits. The principal components are themselves images; below, each digit is placed by two of its coordinates along them.</p>
          }
        />
        <ClientOnly minHeight={1000}>
          <EigendigitsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The 64 × 64 covariance matrix of the digits has 64 eigenvectors, each a pattern of 64 pixel weights that can be drawn as an image. The first few are broad strokes, a
          loop against a bar; later ones are finer and finer detail. Lawrence Sirovich and Michael Kirby did the same with faces in 1987, and Matthew Turk and Alex Pentland&apos;s
          &ldquo;eigenfaces&rdquo; (1991) used the coordinates for face recognition. The map below the images is PCA used for looking: two numbers per digit, chosen with no
          knowledge of which digit is which, already sort many of the classes.
        </p>
        <DeepDive title="PCA through the singular value decomposition" accentColor="emerald">
          <p>
            In practice PCA is computed from the singular value decomposition of the centred data matrix X = UΣVᵀ (one row per example) rather than by forming C = XᵀX/(n − 1),
            which squares the condition number. The columns of V are the principal components and the squared singular values divided by n − 1 are the variances. The
            Eckart–Young theorem (Carl Eckart and Gale Young, 1936) then says that keeping the top k singular values gives the closest rank-k matrix to X in squared error, which
            is the precise sense in which PCA is the best linear compression. This demo, at 64 dimensions, uses the Jacobi eigenvalue method on C directly.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Compression"
          theme="emerald"
          description={<p>Keep only the first k coordinates of a digit and rebuild it. Find the smallest k at which you can still read it.</p>}
        />
        <ClientOnly minHeight={760}>
          <CompressionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Rebuilding from k coordinates means mean + z₁v₁ + ⋯ + z<sub>k</sub>v<sub>k</sub>, and the average squared distance between a digit and its rebuild is exactly the sum of the discarded
          eigenvalues, λ<sub>k+1</sub> + ⋯ + λ<sub>d</sub>, up to the factor (n − 1)/n from the sample covariance. PCA is linear, though: it can only find flat subspaces. When the
          data lie near a curved surface instead, a flat approximation needs many more dimensions than the surface has, the problem taken up in{' '}
          <Link href="/machine-learning/manifold-hypothesis" className={LINK}>
            The Manifold Hypothesis
          </Link>
          . PCA also depends on the units of each feature; measuring one in millimetres and another in kilometres decides the answer in advance, which is why features are often
          standardised first.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The variance of the data along a unit direction u is uᵀCu, with C the covariance matrix.</li>
          <li>It is largest along the top eigenvector of C, and its maximum is the top eigenvalue.</li>
          <li>The eigenvectors of digit images are images; a few of them sort the digits without any labels.</li>
          <li>Keeping k components loses exactly the sum of the remaining eigenvalues in mean squared error.</li>
          <li>PCA finds flat structure only, and depends on the scale of each feature.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for eigenvectors and the spectral theorem, and <ModuleLink href="/statistics">Statistics</ModuleLink>{' '}
          for covariance.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Digit data: E. Alpaydin and C. Kaynak, Optical Recognition of Handwritten Digits, UCI Machine Learning Repository, 1998, doi:10.24432/C50P49, licensed CC BY 4.0. 800 of
          the 1,797 test-set digits are used, unchanged apart from scaling each pixel count from 0–16 to 0–1.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
