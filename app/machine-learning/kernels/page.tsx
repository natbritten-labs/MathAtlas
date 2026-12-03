import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { KernelDecisionBoundary } from '@/components/MachineLearning/Kernels/KernelDecisionBoundary';
import { PhiMapVisualizer } from '@/components/MachineLearning/Kernels/PhiMapVisualizer';
import { KernelMatrixViewer } from '@/components/MachineLearning/Kernels/KernelMatrixViewer';

export const metadata: Metadata = {
  title: 'Kernels & Feature Spaces | Machine Learning | MathAtlas',
  description:
    'A positive-definite kernel is an inner product in some implicit feature space. The kernel trick makes nonlinear methods linear.',
};

export default function KernelsPage() {
  return (
    <MachineLearningPageLayout slug="kernels">
      <PageHeader title="Kernels & Feature Spaces" theme="emerald">
        <p>
          A kernel measures how alike two points are, and secretly it is a dot product in a
          bigger space. Swap one in and a straight-line method learns curves.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Kernel Decision Boundary"
          description="Switch between the linear, polynomial, and RBF kernels and watch the boundary morph from a straight line to curves to lobes that wrap each class."
          theme="emerald"
        />
        <KernelDecisionBoundary />
        <DeepDive title="Kernels and the kernel trick" accentColor="emerald">
          <p>
            A <strong>kernel</strong> is a function K(x, y) that measures similarity
            between two inputs. Mercer&apos;s theorem says that whenever K is
            symmetric and positive-definite, there is some feature map φ — possibly
            into an infinite-dimensional space — for which
            K(x, y) = ⟨φ(x), φ(y)⟩. The kernel is literally an inner product in
            that implicit space.
          </p>
          <p>
            The <strong>kernel trick</strong> is the engineering payoff: any
            algorithm that touches its inputs only through inner products (linear
            regression, SVMs, PCA, ridge regression) can be run inside the lifted
            feature space without ever computing φ. You replace every xᵀy with a
            K(x, y) call and inherit a nonlinear method for free. Three kernels
            cover most of the territory: linear (no lift), polynomial (1 + xᵀy)<sup>d</sup>{' '}
            (finite lift to all monomials of degree ≤ d), and the RBF
            exp(−γ‖x − y‖²) (lift to an infinite-dimensional space of radial
            basis functions).
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Kernel ridge regression:</strong> α = (K + λI)⁻¹ y solves
              the regularized least-squares problem in the feature space. The
              prediction f(x) = Σⱼ αⱼ K(x, xⱼ) is a linear combination of
              kernel evaluations against the training set — no feature vectors
              ever materialise.
            </li>
            <li>
              <strong>The kernel trick:</strong> wherever an algorithm uses
              ⟨x, y⟩ on raw inputs, replace it with K(x, y). The algorithm now
              runs in the (potentially infinite-dimensional) feature space at
              the cost of an n×n matrix in the dataset size, not the feature
              dimension.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="φ-Map Visualizer"
          description="Slide the lift from 0 to 1. The inner circle stays low while the outer ring rises like a bowl, until a flat plane can split them."
          theme="emerald"
        />
        <PhiMapVisualizer />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Feature map φ:</strong> the embedding into the implicit
              space. For polynomial degree 2 in 2D, φ has six coordinates
              (1, √2 x, √2 y, x², y², √2 xy). For RBF, φ is infinite-dimensional
              — and yet K(x, y) is a single exponential.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Kernel Matrix Viewer"
          description="Pick a kernel and watch the Gram matrix repaint. That n×n grid of similarities is all a kernel method ever sees of your data."
          theme="emerald"
        />
        <KernelMatrixViewer />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Positive-definite kernel:</strong> a symmetric K such that
              the Gram matrix [K(xᵢ, xⱼ)] is positive semi-definite for any
              finite sample. This is the structural condition that makes K an
              inner product on some Hilbert space.
            </li>
            <li>
              <strong>Reproducing-kernel Hilbert space (RKHS):</strong> the
              completion of the span of {`{K(·, x)}`} with the inner product
              ⟨K(·, x), K(·, y)⟩ = K(x, y). Every kernel induces a unique RKHS;
              every kernel method is linear regression inside that RKHS.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>A positive-definite kernel is an inner product in a hidden feature space: K(x, y) = ⟨φ(x), φ(y)⟩.</li>
          <li>The kernel trick swaps every dot product for a kernel call.</li>
          <li>Linear, polynomial, and RBF kernels cover most practical needs.</li>
          <li>The Gram matrix is the kernel&apos;s entire view of your data.</li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
