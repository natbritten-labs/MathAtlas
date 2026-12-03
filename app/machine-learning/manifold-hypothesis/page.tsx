import type { Metadata } from 'next';
import Link from 'next/link';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SwissRollUnfolding } from '@/components/MachineLearning/Manifolds/SwissRollUnfolding';
import { TSNEvsUMAPvsPCA } from '@/components/MachineLearning/Manifolds/TSNEvsUMAPvsPCA';
import { AutoencoderLatentSpace } from '@/components/MachineLearning/Manifolds/AutoencoderLatentSpace';

export const metadata: Metadata = {
  title: 'The Manifold Hypothesis | Machine Learning | MathAtlas',
  description:
    'High-dimensional data is concentrated near a low-dimensional manifold. PCA, t-SNE, UMAP, and autoencoders unfold it.',
};

export default function ManifoldHypothesisPage() {
  return (
    <MachineLearningPageLayout slug="manifold-hypothesis">
      <PageHeader title="The Manifold Hypothesis" theme="teal">
        <p>
          A photo of a face is a point in a space with tens of thousands of dimensions, yet real
          faces fill only a thin curved sheet inside it. Find the sheet and you have found the data.
        </p>
        <p className="text-sm">
          See also:{' '}
          <Link
            href="/tda"
            className="text-rose-600 dark:text-rose-400 hover:underline"
          >
            Topological Data Analysis
          </Link>{' '}
          for the persistent homology of point clouds, and{' '}
          <Link
            href="/differential-geometry"
            className="text-amber-600 dark:text-amber-400 hover:underline"
          >
            Differential Geometry
          </Link>{' '}
          for what a manifold actually is — tangent spaces, geodesics, and curvature.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Swiss Roll Unfolding"
          description="Switch to Unfold to flatten the roll along its surface, then switch to PCA and watch the linear method fail to uncurl it."
          theme="teal"
        />
        <SwissRollUnfolding />
        <DeepDive title="The manifold hypothesis" accentColor="emerald">
          <p>
            Take any photograph of a face. Encoded as raw pixels it is a vector in a space of
            tens of thousands of dimensions — yet only an unimaginably tiny fraction of that
            space contains anything that would ever look like a face. The set of plausible faces
            forms a thin, curved surface — a <strong>manifold</strong> — sitting inside the
            ambient pixel space. The same is true of speech waveforms, of molecules, of natural
            images, of essentially every kind of real data we want a machine learning model to
            handle.
          </p>
          <p>
            That is the <strong>manifold hypothesis</strong>: real-world high-dimensional data is
            concentrated near a much lower-dimensional manifold. The intrinsic dimension is far
            smaller than the ambient dimension — and that is the only reason machine learning
            works at all. Every dimensionality-reduction algorithm is, in effect, an attempt to
            recover the manifold. PCA finds the best linear approximation. Isomap, t-SNE, UMAP,
            and autoencoders recover curved manifolds.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Manifold:</strong> a topological space that locally looks like Euclidean
              space. A 2D manifold sitting in 3D is a surface; an n-dimensional manifold sitting
              in higher-dimensional ambient space is the natural generalization. Each point
              has a tangent space — a flat approximation of the manifold near that point.
            </li>
            <li>
              <strong>Intrinsic dimension:</strong> the dimension of the manifold itself, not
              the ambient space. For a Swiss roll the intrinsic dimension is 2; for a face
              dataset it is widely estimated at a few dozen even when pixel dimension is in
              the tens of thousands.
            </li>
            <li>
              <strong>PCA:</strong> the best linear k-dimensional subspace, in the sense of
              minimizing squared reconstruction error. Equivalent to the top k eigenvectors of
              the covariance matrix, equivalent to the top k right singular vectors of the
              centered data matrix. Cannot uncurl.
            </li>
            <li>
              <strong>Isomap:</strong> compute pairwise <em>geodesic</em> distances along a
              k-nearest-neighbor graph, then embed those distances in 2D via classical
              multi-dimensional scaling. The trick: graph distance approximates manifold
              distance, even when straight-line ambient distance does not.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="PCA vs t-SNE vs UMAP"
          description="Five clusters in 10 dimensions, embedded three ways. Run it and watch PCA mash the clusters together while t-SNE and UMAP pull them apart."
          theme="teal"
        />
        <TSNEvsUMAPvsPCA />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>t-SNE / UMAP:</strong> nonlinear neighborhood-preserving embeddings.
              They define attractive forces between near-neighbor pairs in the ambient space
              and repulsive forces between far-apart pairs, then minimize the resulting energy
              in 2D. The result preserves cluster structure that PCA cannot see.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Autoencoder Latent Space"
          description="Slide the latent coordinate z to walk along the curve the autoencoder learned from noisy 3D data."
          theme="teal"
        />
        <AutoencoderLatentSpace />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Autoencoder:</strong> a neural network with a narrow bottleneck. The
              encoder maps ambient → latent, the decoder maps latent → ambient. Trained with
              reconstruction loss, the bottleneck is forced to discover a low-dimensional
              parametrization of the data manifold. Modern variational and diffusion models
              are the same idea, with priors and noise added.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Real data lives on a thin curved manifold; the ambient dimension is misleading.</li>
          <li>PCA finds the best linear approximation, but it cannot uncurl.</li>
          <li>Isomap, t-SNE, UMAP, and autoencoders recover curved structure.</li>
          <li>Machine learning works because intrinsic dimension is small.</li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
