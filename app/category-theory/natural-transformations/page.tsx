import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { NaturalitySquareAnimator } from '@/components/CategoryTheory/NaturalitySquareAnimator';
import { DeterminantNatTrans } from '@/components/CategoryTheory/DeterminantNatTrans';
import { FunctorCategoryExplorer } from '@/components/CategoryTheory/FunctorCategoryExplorer';
import { NaturalTransformationGallery } from '@/components/CategoryTheory/NaturalTransformationGallery';

export const metadata: Metadata = {
  title: 'Natural Transformations | Category Theory',
  description: 'Learn about natural transformations: morphisms between functors, the naturality square, and functor categories.',
};

export default function NaturalTransformationsPage() {
  return (
    <CategoryTheoryPageLayout slug="natural-transformations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Natural Transformations
        </h2>
        <p className="text-foreground/80">
          Functors can themselves be connected by arrows. These <strong>natural
          transformations</strong> are the reason category theory was invented.
        </p>
      </section>

      {/* Demo 1: Naturality Square */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Naturality Square
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Animate and watch two paths travel around the square. They arrive at the same place,
          and that is naturality.
        </p>
        <NaturalitySquareAnimator />
        <DeepDive title="Naturality Square" accentColor="indigo">
          <p>
            If functors are maps between categories, natural transformations are maps between functors.
            Saunders Mac Lane, co-inventor of category theory, said: &quot;I didn&apos;t invent categories
            to study functors; I invented them to study natural transformations.&quot;
          </p>
          <p>
            A <strong>natural transformation</strong> &alpha; : F &rArr; G assigns to each object A a morphism
            &alpha;<sub>A</sub> : F(A) &rarr; G(A) such that the <strong>naturality square</strong> commutes.
            Watch both paths arrive at the same place!
          </p>
          <p>
            <strong>Key insight:</strong> The naturality condition says: <strong>&alpha;<sub>B</sub> ∘ F(f) = G(f) ∘ &alpha;<sub>A</sub></strong> for every
            morphism f. Both paths through the square give the same result — that&apos;s what makes
            the transformation &quot;natural&quot; (not dependent on arbitrary choices).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Determinant as Natural Transformation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Determinant as Natural Transformation
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a pair of matrices and check that det(AB) = det(A) &middot; det(B) holds every time.
        </p>
        <DeterminantNatTrans />
        <DeepDive title="Determinant as Natural Transformation" accentColor="indigo">
          <p>
            The determinant det : GL<sub>n</sub> &rArr; (&minus;)* is a natural transformation between functors on
            commutative rings! Each component is a group homomorphism &mdash; that is the identity{' '}
            <strong>det(AB) = det(A) &middot; det(B)</strong> &mdash; and naturality says det commutes
            with every ring homomorphism &phi;: <strong>det(&phi;(A)) = &phi;(det(A))</strong>. Verify the
            homomorphism identity with concrete matrices below.
          </p>
          <p>
            <strong>Key insight:</strong> The determinant is &quot;natural&quot; because it works uniformly
            over every coefficient ring: applying a ring homomorphism and then taking det gives the
            same answer as taking det first. This is a concrete example of the naturality square
            commuting: the two paths always give the same answer.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Functor Category [C, D] */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Functor Category [C, D]
        </h2>
        <p className="text-foreground/80 mb-4">
          Click each natural transformation to see how it connects the functors, and how two of them
          compose.
        </p>
        <FunctorCategoryExplorer />
        <DeepDive title="Functor Category [C, D]" accentColor="indigo">
          <p>
            Functors themselves form a category! In the <strong>functor category</strong> [C, D],
            objects are functors F, G, H : C &rarr; D and morphisms are natural transformations between them.
          </p>
          <p>
            <strong>Key insight:</strong> Natural transformations compose <strong>component-wise</strong>: (&beta;∘&alpha;)<sub>A</sub> = &beta;<sub>A</sub> ∘ &alpha;<sub>A</sub>.
            This gives us a whole new category whose &quot;objects&quot; are functors!
            This is one of the most powerful ideas in category theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Gallery of Natural Transformations */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gallery of Natural Transformations
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the examples. Each one works the same way everywhere, with no arbitrary
          choices.
        </p>
        <NaturalTransformationGallery />
        <DeepDive title="Gallery of Natural Transformations" accentColor="indigo">
          <p>
            Natural transformations appear throughout mathematics. Here are some famous examples
            that show why &quot;naturality&quot; is such a powerful concept.
          </p>
          <p>
            <strong>Key insight:</strong> The common thread: all these transformations work &quot;uniformly&quot; — they don&apos;t
            depend on arbitrary choices. Eilenberg and Mac Lane invented category theory precisely
            to make the word &quot;natural&quot; mathematically precise!
          </p>
          <p>
            <strong>Famous Examples</strong> — Double dual, Hurewicz, unit/counit — all are natural.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A natural transformation connects two functors, one arrow per object.</li>
          <li>The naturality square must commute for every arrow.</li>
          <li>Functors and natural transformations form a category of their own.</li>
          <li>Natural means it works uniformly, with no arbitrary choices.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
