'use client';

import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RootSplittingAnimator } from '@/components/GaloisTheory/SplittingFields/RootSplittingAnimator';
import { NormalExtensionVisualizer } from '@/components/GaloisTheory/SplittingFields/NormalExtensionVisualizer';
import { SplittingFieldComputer } from '@/components/GaloisTheory/SplittingFields/SplittingFieldComputer';

export default function SplittingFieldsPage() {
  return (
    <GaloisTheoryPageLayout slug="splitting-fields">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Splitting Fields
        </h2>
        <p className="text-foreground/80">
          Some polynomials only fall apart completely once you add enough roots. The smallest field
          where that happens is the splitting field, and it is where Galois theory lives.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Root Splitting Animator
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a polynomial and press Adjoin First Root, then keep adjoining. Notice that some roots
          come for free: adjoining one can force others into the field.
        </p>
        <RootSplittingAnimator />
        <DeepDive title="Root Splitting Animator" accentColor="purple">
          <p>
          The <strong>splitting field</strong> of a polynomial f(x) over F is the smallest extension
          of F that contains all the roots of f. It is where Galois theory lives: the splitting field
          is always a normal extension, meaning that every irreducible polynomial that has one root
          in the field has <em>all</em> its roots there.
          </p>
          <p>
          Pick a polynomial and watch it factor one root at a time. As each root is adjoined,
          the field tower grows and the polynomial factorization updates. Notice how some roots
          &quot;come for free&quot; — adjoining one root may force others into the field automatically.
          </p>
          <p>
            <strong>Key insight:</strong> For x<sup>2</sup> - 2, adjoining √2 gives -√2 for free
            (it equals -1 times √2). For x<sup>3</sup> - 2, adjoining the real cube root does NOT
            give the complex roots for free — you need to also adjoin a primitive cube root of
            unity ω. This is why the splitting field of x<sup>3</sup> - 2 has degree 6, not 3.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Normal vs Non-Normal Extensions
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between examples and compare filled circles (roots in the field) with hollow ones
          (conjugates that are missing). A normal extension has no hollow circles.
        </p>
        <NormalExtensionVisualizer />
        <DeepDive title="Normal vs Non-Normal Extensions" accentColor="purple">
          <p>
          An extension E/F is <strong>normal</strong> if every irreducible polynomial over F that
          has one root in E splits completely in E. Equivalently, E contains all conjugates of
          each of its elements. Splitting fields are always normal; arbitrary extensions need not be.
          </p>
          <p>
            <strong>Key insight:</strong> Q(√2)/Q is normal because x<sup>2</sup> - 2 has both roots
            (±√2) in Q(√2). But Q(∛2)/Q is NOT normal: x<sup>3</sup> - 2 has only one root
            (the real cube root) in Q(∛2), while the other two roots ω·∛2 and
            ω<sup>2</sup>·∛2 are complex and missing.
          </p>
          <p>
            <strong>Galois extensions = normal + separable</strong> — the splitting field of a separable polynomial is always Galois
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Splitting Field Computer
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a polynomial and press Begin Splitting to factor it step by step. The end screen
          shows the splitting field, its degree, a basis, and the roots with lines linking
          conjugates.
        </p>
        <SplittingFieldComputer />
        <DeepDive title="Splitting Field Computer" accentColor="purple">
          <p>
          Select a polynomial and compute its splitting field step by step. The factorization tree
          shows how the polynomial breaks apart over successive extensions. The final result displays
          the splitting field, its degree over Q, a basis, and all roots with symmetry lines
          connecting conjugates.
          </p>
          <p>
            <strong>Key insight:</strong> The degree of the splitting field divides n! (where n is
            the degree of the polynomial), but is often much smaller. For x<sup>4</sup> - 5x<sup>2</sup> + 6 =
            (x<sup>2</sup>-2)(x<sup>2</sup>-3), the splitting field Q(√2, √3) has degree 4, not 4! = 24,
            because the roots are related by simple algebraic identities.
          </p>
          <p>
            <strong>Splitting field</strong> — the smallest field containing all roots of a polynomial; unique up to isomorphism
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Splitting field</strong> — the smallest field containing every root of a polynomial</li>
          <li><strong>Normal extension</strong> — one root in the field means all roots are</li>
          <li><strong>Free roots</strong> — for quadratics, one root always brings the other</li>
          <li><strong>Galois = normal + separable</strong></li>
        </ul>
      </section>
    </GaloisTheoryPageLayout>
  );
}
