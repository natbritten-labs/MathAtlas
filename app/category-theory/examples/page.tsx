import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SetCategoryExplorer } from '@/components/CategoryTheory/SetCategoryExplorer';
import { GroupCategoryTour } from '@/components/CategoryTheory/GroupCategoryTour';
import { TopologyCategoryTour } from '@/components/CategoryTheory/TopologyCategoryTour';
import { VectorSpaceCategoryTour } from '@/components/CategoryTheory/VectorSpaceCategoryTour';
import { PosetCategoryExplorer } from '@/components/CategoryTheory/PosetCategoryExplorer';

export const metadata: Metadata = {
  title: 'A Zoo of Categories | Category Theory',
  description:
    'Explore concrete categories: Set, Grp, Top, Vect, and poset categories with interactive visualizations.',
};

export default function ExamplesPage() {
  return (
    <CategoryTheoryPageLayout slug="examples">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Zoo of Categories
        </h2>
        <p className="text-foreground/80">
          The same simple framework covers sets, groups, spaces, vector spaces, and orderings. Here
          is a tour of the most important categories.
        </p>
      </section>

      {/* Demo 1: Set Category */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Category Set
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between injection, surjection, and bijection. Only the bijection has an inverse.
        </p>
        <SetCategoryExplorer />
        <DeepDive title="The Category Set" accentColor="indigo">
          <p>
            The power of category theory lies in its universality. The same framework describes
            wildly different areas of mathematics. Let&apos;s tour the most important categories
            and see how each branch of math fits into the categorical mold.
          </p>
          <p>
            The most important category: <strong>Set</strong> has sets as objects and functions as
            morphisms. Every element in the domain maps to exactly one element in the codomain.
          </p>
          <p>
            <strong>Key insight:</strong> In Set, bijections are exactly the isomorphisms —
            morphisms with a two-sided inverse. Composition is ordinary function composition,
            and identities are identity functions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Group Category */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Category Grp
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a homomorphism and watch how it carries the group operation. Notice which elements
          land on the identity.
        </p>
        <GroupCategoryTour />
        <DeepDive title="The Category Grp" accentColor="indigo">
          <p>
            In <strong>Grp</strong>, objects are groups and morphisms are <strong>group
            homomorphisms</strong> — functions that preserve the group operation.
          </p>
          <p>
            <strong>Key insight:</strong> A homomorphism must satisfy phi(a * b) = phi(a) * phi(b) —
            it preserves the group operation. The kernel (elements mapping to the identity) measures
            how much structure the homomorphism &quot;forgets.&quot;
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Topology Category */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Category Top
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle between a continuous and a non-continuous map and see where the space tears.
        </p>
        <TopologyCategoryTour />
        <DeepDive title="The Category Top" accentColor="indigo">
          <p>
            In <strong>Top</strong>, objects are topological spaces and morphisms are{' '}
            <strong>continuous maps</strong>. A continuous map never &quot;tears&quot; the space —
            nearby points stay nearby.
          </p>
          <p>
            <strong>Key insight:</strong> In Top, the isomorphisms are homeomorphisms — continuous
            maps with continuous inverses. A coffee cup and donut are isomorphic in Top! The
            category structure captures exactly which properties are &quot;topological.&quot;
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Vector Space Category */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Category Vect
        </h2>
        <p className="text-foreground/80 mb-4">
          Try the shear, scale, rotation, and projection matrices and see which ones can be undone.
        </p>
        <VectorSpaceCategoryTour />
        <DeepDive title="The Category Vect" accentColor="indigo">
          <p>
            In <strong>Vect</strong>, objects are vector spaces and morphisms are <strong>linear
            maps</strong> (matrices). Composition is matrix multiplication!
          </p>
          <p>
            <strong>Key insight:</strong> In Vect, every morphism is a matrix. Composition is matrix
            multiplication, and isomorphisms are invertible matrices (det is not 0). Linear algebra
            is literally the study of one category!
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Poset Categories */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Poset Categories
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a poset and toggle the transitive arrows to see what the Hasse diagram leaves out.
        </p>
        <PosetCategoryExplorer />
        <DeepDive title="Poset Categories" accentColor="indigo">
          <p>
            Every <strong>partially ordered set (poset)</strong> is a category! Objects are elements,
            and there is a unique morphism a → b whenever a ≤ b. The Hasse diagram shows only the
            &quot;covering&quot; relations.
          </p>
          <p>
            <strong>Key insight:</strong> A poset-as-category has at most one morphism between any
            two objects (a ≤ b gives a unique arrow). Reflexivity gives identity morphisms, and
            transitivity gives composition. This is the simplest non-trivial class of categories!
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Set, Grp, Top, and Vect each pair a kind of object with its structure-preserving maps.</li>
          <li>Isomorphisms are bijections in Set, homeomorphisms in Top, invertible matrices in Vect.</li>
          <li>A group homomorphism&apos;s kernel measures what it forgets.</li>
          <li>Every poset is a category with at most one arrow between two objects.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
