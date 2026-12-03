import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CovarianceEigenDemo } from '@/components/MachineLearning/PCA/CovarianceEigenDemo';
import { SVDImageDemo } from '@/components/MachineLearning/PCA/SVDImageDemo';
import { PointCloud3Dto2D } from '@/components/MachineLearning/PCA/PointCloud3Dto2D';

export const metadata: Metadata = {
  title: 'PCA = Eigenvectors of Covariance | Machine Learning | MathAtlas',
  description:
    'Principal components are eigenvectors of the covariance matrix Σ = (1/n) Xᵀ X — equivalently the right singular vectors of the centered data. PCA is optimal linear dimensionality reduction.',
};

export default function PCAPage() {
  return (
    <MachineLearningPageLayout slug="pca">
      <PageHeader title="PCA = Eigenvectors of Covariance" theme="teal">
        <p>
          Every cloud of data has directions along which it spreads out most. Those directions
          are the eigenvectors of a single matrix, the covariance, and finding them is all PCA does.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Covariance &amp; its Eigenvectors"
          description="Drag points and watch the covariance, eigenvalues, and arrows update. Stretch the cloud into a cigar, then spread it into a ring where no direction wins."
          theme="teal"
        />
        <CovarianceEigenDemo />
        <DeepDive title="Eigenvectors of covariance" accentColor="emerald">
          <p>
            Principal Component Analysis sounds like an algorithm. It is really a sentence in
            linear algebra: <strong>the principal components of a dataset are the eigenvectors
            of its covariance matrix</strong>. Center the data so its mean is zero, form
            Σ = (1/n) Xᵀ X, and diagonalize. The eigenvectors point along the directions of
            greatest variance. The eigenvalues <em>are</em> those variances. That is the entire
            method.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Centered data matrix X:</strong> n rows of d-dimensional samples, with
              the column mean subtracted. Centering matters — it&apos;s why PCA captures variance
              rather than absolute position.
            </li>
            <li>
              <strong>Covariance Σ = (1/n) Xᵀ X:</strong> a d × d symmetric positive
              semidefinite matrix. The diagonal entries are per-feature variances, the
              off-diagonals measure how features co-vary.
            </li>
            <li>
              <strong>Eigendecomposition Σ = V Λ Vᵀ:</strong> by the spectral theorem, Σ is
              diagonalizable in an orthonormal basis. The columns of V are the principal axes;
              the diagonal entries of Λ are the variances along them.
            </li>
            <li>
            Each eigenvalue is the variance along that PC. Their sum is the total variance
            (the trace of Σ).
          </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="SVD on an Image"
          description="Slide k to keep more singular components and watch the image sharpen. The scree plot shows how fast the singular values fall off."
          theme="teal"
        />
        <SVDImageDemo />
        <DeepDive title="The SVD view" accentColor="emerald">
          <p>
            Equivalently — and this is the form that scales — the principal components are the
            right singular vectors of the centered data matrix X. The Singular Value Decomposition
            X = U Σ Vᵀ packages everything: the columns of V are the principal directions, and
            the squared singular values σₖ² are n times the variances. Among all rank-k
            approximations of X, U<sub>k</sub> Σ<sub>k</sub> V<sub>k</sub>ᵀ minimizes the Frobenius error — the Eckart–Young
            theorem makes this optimality precise. PCA is the unique linear projection onto a
            k-dimensional subspace that preserves the maximum amount of variance.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>SVD X = U Σ<sub>s</sub> Vᵀ:</strong> the same V appears here. The connection is
              algebraic: Σ = (1/n) V Σ<sub>s</sub>² Vᵀ, so eigenvalues of Σ are σₖ² / n.
            </li>
            <li>
              <strong>Eckart–Young:</strong> truncating to the top k singular components gives
              the best rank-k approximation in any unitarily invariant norm — Frobenius and
              spectral norm included.
            </li>
            <li>
            The SVD form is preferred numerically: never form Xᵀ X explicitly — that squares
            the condition number.
          </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Project a 3D Cloud to 2D"
          description="Orbit the 3D cloud, then project it onto the plane of PC1 and PC2. The variance along the third axis is what you give up."
          theme="teal"
        />
        <PointCloud3Dto2D />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Whitening:</strong> mapping data with V Λ⁻¹ᐟ² Vᵀ leaves a cloud with
              identity covariance — useful as preprocessing for many downstream methods.
            </li>
            <li>
            PCA is linear. Real data often lies on curved manifolds; that&apos;s where
            kernel PCA, autoencoders, and t-SNE pick up the story.
          </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>Principal components = eigenvectors of the covariance = right singular vectors of X.</li>
          <li>Each eigenvalue is the variance along its principal component.</li>
          <li>Keeping the top k SVD components gives the best rank-k approximation.</li>
          <li>PCA is linear: it finds flat summaries and cannot follow curves.</li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
