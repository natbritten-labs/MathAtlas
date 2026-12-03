import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { AdjunctionBijection } from '@/components/CategoryTheory/AdjunctionBijection';
import { FreeForgetfulAdjunction } from '@/components/CategoryTheory/FreeForgetfulAdjunction';
import { UnitCounitVisualizer } from '@/components/CategoryTheory/UnitCounitVisualizer';
import { AdjunctionGallery } from '@/components/CategoryTheory/AdjunctionGallery';

export const metadata: Metadata = {
  title: 'Adjunctions | Category Theory',
  description: 'Learn about adjunctions: hom-set bijections, free-forgetful pairs, unit/counit, and the triangle identities.',
};

export default function AdjunctionsPage() {
  return (
    <CategoryTheoryPageLayout slug="adjunctions">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Adjunctions
        </h2>
        <p className="text-foreground/80">
          Some pairs of functors are not inverses, but are as close as they can be. These pairs are
          called <strong>adjunctions</strong>, and they turn up everywhere.
        </p>
      </section>

      {/* Demo 1: Adjunction Bijection */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Adjunction Bijection
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over an arrow on either side to light up its partner across the bijection. Add or
          remove pairs to see that they always match one to one.
        </p>
        <AdjunctionBijection />
        <DeepDive title="The Adjunction Bijection" accentColor="indigo">
          <p>
            Adjunctions are <strong>the most important concept in category theory</strong>. An adjunction
            F &#8867; G says that F and G are &quot;optimally approximate inverses&quot; &mdash; not actual inverses,
            but as close as possible. They encode a natural bijection: Hom(F(A), B) &cong; Hom(A, G(B)).
          </p>
          <p>
            An <strong>adjunction</strong> F &#8867; G between categories C and D gives a natural
            bijection: <strong>Hom(F(A), B) &cong; Hom(A, G(B))</strong>. Every morphism F(A) &rarr; B on
            the left has a unique <strong>adjunct</strong> (mate) A &rarr; G(B) on the right, and vice
            versa. Hover over a morphism to highlight its adjunct!
          </p>
          <p>
            <strong>Key insight:</strong> The adjunction bijection Hom(F(A), B) &cong; Hom(A, G(B)) is
            <strong> natural in both A and B</strong>. This means the correspondence is not just a set
            bijection &mdash; it varies coherently as you change A and B. This single equation encodes
            the entire adjunction.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Free-Forgetful Adjunction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Free &#8867; Forgetful Adjunction
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between Free Construction and Forget Structure to watch a set become a group and
          back again.
        </p>
        <FreeForgetfulAdjunction />
        <DeepDive title="Free ⊣ Forgetful Adjunction" accentColor="indigo">
          <p>
            The <strong>free functor</strong> F : Set &rarr; Grp builds the &quot;most general&quot; group
            from a set. The <strong>forgetful functor</strong> U : Grp &rarr; Set strips away the group
            operation. Together they form an adjunction: F &#8867; U.
          </p>
          <p>
            <strong>Key insight:</strong> The Free &#8867; Forgetful adjunction says: giving a group
            homomorphism F(S) &rarr; G is the same as giving a set function S &rarr; U(G). The free
            functor is the <strong>best approximation</strong> from the left &mdash; it adds exactly
            enough structure and nothing more.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Unit & Counit */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Unit &amp; Counit
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the unit, the counit, and the triangle identity to see how the round trips
          fit together.
        </p>
        <UnitCounitVisualizer />
        <DeepDive title="Unit & Counit" accentColor="indigo">
          <p>
            Every adjunction F &#8867; G comes with two natural transformations: the
            <strong> unit</strong> &#951; : Id &#8658; GF and the <strong>counit</strong> &#949; : FG &#8658; Id.
            They satisfy the <strong>triangle identities</strong> (zig-zag equations), which ensure the
            adjunction is coherent.
          </p>
          <p>
            <strong>Key insight:</strong> The <strong>triangle identities</strong> state that
            &#949;F &#8728; F&#951; = id<sub>F</sub> and G&#949; &#8728; &#951;G = id<sub>G</sub>. These ensure
            the unit and counit are &quot;inverse enough&quot; to make the adjunction work. An adjunction
            can be equivalently <em>defined</em> as a pair (&#951;, &#949;) satisfying these two equations.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Adjunction Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gallery of Famous Adjunctions
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through four famous adjunctions from different parts of mathematics. Look for the
          free side and the forgetful side in each.
        </p>
        <AdjunctionGallery />
        <DeepDive title="Gallery of Famous Adjunctions" accentColor="indigo">
          <p>
            Adjunctions are everywhere in mathematics. Saunders Mac Lane wrote: &quot;Adjoint functors
            arise, it seems, everywhere.&quot; Here are four famous examples that illustrate the breadth
            of this concept.
          </p>
          <p>
            <strong>Key insight:</strong> Every adjunction tells the same story: the left adjoint is the
            &quot;free&quot; or &quot;best approximation&quot; from one side, and the right adjoint is the
            &quot;forgetful&quot; or &quot;underlying&quot; construction from the other. When you see a
            natural bijection between hom-sets, you&apos;ve found an adjunction.
          </p>
          <p>
            <strong>Ubiquity</strong> &mdash; Adjunctions appear everywhere: currying, limits, quantifiers, tensor products
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>An adjunction F &#8867; G matches arrows F(A) &rarr; B with arrows A &rarr; G(B).</li>
          <li>Free constructions are left adjoint to forgetful functors.</li>
          <li>The unit and counit satisfy the triangle identities.</li>
          <li>Adjunctions turn up all over mathematics.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
