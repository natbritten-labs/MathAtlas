import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FeatureMapDemo } from '@/components/MachineLearning/Kernels/FeatureMapDemo';
import { KernelTrickDemo } from '@/components/MachineLearning/Kernels/KernelTrickDemo';
import { SvmDemo } from '@/components/MachineLearning/Kernels/SvmDemo';

export const metadata: Metadata = {
  title: 'Kernels | Machine Learning | MathAtlas',
  description:
    'Feature maps that make curved boundaries straight, the kernel trick that computes them without building them, positive semidefinite Gram matrices, and support vector machines trained live by SMO.',
};

const LINK = 'text-module hover:underline';

export default function KernelsPage() {
  return (
    <MachineLearningPageLayout slug="kernels">
      <PageHeader title="Kernels" theme="emerald">
        <p>
          A linear model can only draw straight boundaries. Give it new features, such as squares and products of the old ones, and a straight boundary in the new features
          becomes a curve in the old. Kernels make this practical when the new features number in the millions, or are infinite in number, by never writing them down.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Lifting the Data"
          theme="emerald"
          description={<p>Add one feature, x² + y², and the ring that defeated logistic regression in Classification comes apart. Find a height for the plane that separates the classes.</p>}
        />
        <ClientOnly minHeight={760}>
          <FeatureMapDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A feature map φ sends each input to a list of features, and any linear method, whether{' '}
          <Link href="/machine-learning/linear-regression" className={LINK}>
            least squares
          </Link>
          ,{' '}
          <Link href="/machine-learning/classification" className={LINK}>
            logistic regression
          </Link>{' '}
          or{' '}
          <Link href="/machine-learning/pca" className={LINK}>
            PCA
          </Link>
          , can then be run on φ(x) instead of x. The model stays linear in its parameters, so its training is as easy as before. The difficulty is choosing the features: the
          off-centre ring needs x and y as well as x² + y², and a general curved boundary needs many more.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Kernel Trick"
          theme="emerald"
          description={<p>Drag a and b and raise the degree: the same number comes out of a dot product of long feature vectors and out of a two-term formula.</p>}
        />
        <ClientOnly minHeight={1100}>
          <KernelTrickDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Many learning algorithms touch the data only through dot products x<sub>i</sub>·x<sub>j</sub>. Replace each by k(x<sub>i</sub>, x<sub>j</sub>) = φ(x<sub>i</sub>)·φ(x
          <sub>j</sub>) and the algorithm runs in feature space without visiting it. For the polynomial kernel the saving is easy to state:
        </p>
        <TheoremProof
          kind="Proposition"
          name="the polynomial kernel is a dot product"
          accent="emerald"
          statement={
            <>
              For a, b in ℝ<sup>n</sup> and a whole number d, (1 + a·b)<sup>d</sup> = φ(a)·φ(b), where φ has one coordinate for each monomial of degree at most d, namely √(d! / (m₀!
              m₁! ⋯ m<sub>n</sub>!)) a₁<sup>m₁</sup>⋯a<sub>n</sub>
              <sup>m<sub>n</sub></sup> with m₀ + m₁ + ⋯ + m<sub>n</sub> = d. There are C(n + d, d) of them.
            </>
          }
        >
          <p>Write 1 + a·b = 1·1 + a₁b₁ + ⋯ + a<sub>n</sub>b<sub>n</sub>, a sum of n + 1 terms, and expand its d-th power by the multinomial theorem:</p>
          <Formula>
            <span className="whitespace-nowrap">(1 + a·b)<sup>d</sup></span> <span className="whitespace-nowrap">= Σ d! / (m₀! ⋯ m<sub>n</sub>!) · (a₁b₁)<sup>m₁</sup> ⋯ (a<sub>n</sub>b<sub>n</sub>)<sup>m<sub>n</sub></sup>.</span>
          </Formula>
          <p>
            Each term splits as (coefficient<sup>½</sup> a₁<sup>m₁</sup>⋯a<sub>n</sub>
            <sup>m<sub>n</sub></sup>) × (coefficient<sup>½</sup> b₁<sup>m₁</sup>⋯b<sub>n</sub>
            <sup>m<sub>n</sub></sup>), the product of matching coordinates of φ(a) and φ(b). The count of exponent lists (m₀, …, m<sub>n</sub>) summing to d is C(n + d, d) by
            stars and bars.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The Gaussian kernel e<sup>−γ|a − b|²</sup> goes further: its feature space is infinite-dimensional, and the kernel is still one subtraction and one exponential.
        </p>
        <DeepDive title="Which functions are kernels?" accentColor="emerald">
          <p>
            A symmetric function k is a dot product in some feature space exactly when every Gram matrix it produces is positive semidefinite: Σ c<sub>i</sub>c<sub>j</sub>k(x
            <sub>i</sub>, x<sub>j</sub>) ≥ 0 for all points and all real c. James Mercer proved a version of this for integral operators in 1909, and Nachman Aronszajn&apos;s 1950
            theory of reproducing kernel Hilbert spaces builds the feature space from k itself. The representer theorem (George Kimeldorf and Grace Wahba, 1971, in general form by
            Bernhard Schölkopf, Ralf Herbrich and Alex Smola, 2001) then says that the best regularised fit always has the form f(x) = Σ α<sub>i</sub>k(x<sub>i</sub>, x): one
            coefficient per training point, however large the feature space.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Support Vector Machines"
          theme="emerald"
          description={<p>Tap to add points, switch kernels and change C and γ. The machine retrains on every change; watch which points it actually uses.</p>}
        />
        <ClientOnly minHeight={980}>
          <SvmDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The support vector machine of Bernhard Boser, Isabelle Guyon and Vladimir Vapnik (1992), with the soft margin of Corinna Cortes and Vapnik (1995), looks for the line that
          separates the classes with the widest empty strip around it. Scaling w so that the closest points have score ±1, the strip has width 2/|w|, so the machine solves
        </p>
        <Formula>
          <span className="whitespace-nowrap">minimise ½|w|² + C Σ ξ<sub>i</sub></span> <span className="whitespace-nowrap">subject to y<sub>i</sub>(w·x<sub>i</sub> + b) ≥ 1 − ξ<sub>i</sub>,</span> <span className="whitespace-nowrap">ξ<sub>i</sub> ≥ 0,</span>
        </Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          where the slack ξ<sub>i</sub> lets a point into the margin at a price C. In the dual problem the data appear only as dot products, so the kernel slots straight in, and
          the solution w = Σ α<sub>i</sub>y<sub>i</sub>φ(x<sub>i</sub>) has α<sub>i</sub> = 0 for every point outside the margin. John Platt&apos;s sequential minimal
          optimisation (1998), used here, updates two multipliers at a time, because the constraint Σ α<sub>i</sub>y<sub>i</sub> = 0 forbids changing just one.
        </p>
        <DeepDive title="Kernels and neural networks" accentColor="emerald">
          <p>
            Kernel machines dominated many benchmarks through the 2000s and have two weaknesses: the Gram matrix grows with the square of the data, and the kernel is fixed before
            training. Ali Rahimi and Ben Recht&apos;s random features (2007) attack the first by sampling a finite feature map whose dot products approximate the kernel; the
            random ReLU features in{' '}
            <Link href="/machine-learning/overfitting-and-generalisation" className={LINK}>
              Overfitting and Generalisation
            </Link>{' '}
            are of this kind. A network attacks the second by learning its features. The two views meet in the neural tangent kernel (Arthur Jacot, Franck Gabriel and Clément
            Hongler, 2018): as a network&apos;s width goes to infinity with suitable scaling, gradient-descent training becomes kernel regression with a fixed kernel. Practical
            networks are not in that regime, and the features they learn are much of why they work; see{' '}
            <Link href="/machine-learning/neural-networks" className={LINK}>
              Neural Networks
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>New features turn a linear model into a curved one; the model stays linear in its parameters.</li>
          <li>
            A kernel computes a dot product of feature vectors without building them: (1 + a·b)<sup>d</sup> stands for C(n + d, d) features.
          </li>
          <li>A function is a kernel exactly when its Gram matrices are positive semidefinite; tanh(a·b − 1) is not.</li>
          <li>An SVM maximises the margin; its boundary depends only on the support vectors.</li>
          <li>C trades margin width against violations, and γ sets how local the Gaussian kernel is; both control overfitting.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for inner products and positive semidefinite matrices, and{' '}
          <ModuleLink href="/optimization">Optimization</ModuleLink> for duality and constrained problems.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
