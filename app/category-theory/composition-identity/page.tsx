import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CompositionPipeline } from '@/components/CategoryTheory/CompositionPipeline';
import { IdentityMorphismDemo } from '@/components/CategoryTheory/IdentityMorphismDemo';
import { AssociativityChecker } from '@/components/CategoryTheory/AssociativityChecker';
import { CommutativeDiagramBuilder } from '@/components/CategoryTheory/CommutativeDiagramBuilder';

export const metadata: Metadata = {
  title: 'Composition & Identity | Category Theory',
  description:
    'Learn how morphisms compose, why associativity matters, and what identity morphisms do — the three axioms of a category.',
};

export default function CompositionIdentityPage() {
  return (
    <CategoryTheoryPageLayout slug="composition-identity">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Composition & Identity
        </h2>
        <p className="text-foreground/80">
          Arrows that meet end to end can be joined into one. Three simple rules about that joining
          are all it takes to make a category.
        </p>
      </section>

      {/* Demo 1: Composition Pipeline */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Composition Pipeline
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play and watch the particle run along f, then g. The shortcut it reveals is the
          composite g &#8728; f.
        </p>
        <CompositionPipeline />
        <DeepDive title="Composition Pipeline" accentColor="indigo">
          <p>
            The <strong>three axioms</strong> of a category are deceptively simple: (1) morphisms
            compose, (2) composition is associative, and (3) every object has an identity morphism.
            These three rules are enough to build an entire universe of mathematics.
          </p>
          <p>
            Composition is the heartbeat of category theory. When we have f : A → B and g : B → C,
            we can form the composite g ∘ f : A → C. This seemingly simple idea turns out to be
            the foundation for functors, natural transformations, and everything else.
          </p>
          <p>
            <strong>Composition</strong> is the fundamental operation: given f : A → B and g : B → C,
            the composite g ∘ f : A → C goes from A directly to C. Watch the particle travel along
            both arrows to reveal the composite!
          </p>
          <p>
            <strong>Key insight:</strong> Composition is written right-to-left: g ∘ f means
            &quot;first apply f, then apply g.&quot; The composite morphism g ∘ f
            &quot;short-circuits&quot; through B, going directly from A to C.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Identity Morphisms */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Identity Morphisms
        </h2>
        <p className="text-foreground/80 mb-4">
          Show the identity loops and pick a side of the law. Composing with an identity leaves f
          unchanged.
        </p>
        <IdentityMorphismDemo />
        <DeepDive title="Identity Morphisms" accentColor="indigo">
          <p>
            Every object in a category has a special <strong>identity morphism</strong> that
            acts as a &quot;do nothing&quot; arrow. For any morphism f : A → B, composing with
            identity changes nothing: f ∘ id<sub>A</sub> = f = id<sub>B</sub> ∘ f.
          </p>
          <p>
            <strong>Key insight:</strong> Identity morphisms are the categorical analog of the
            number 0 for addition or 1 for multiplication — they are the neutral element for
            composition.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Associativity Checker */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Associativity Checker
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between h &#8728; (g &#8728; f) and (h &#8728; g) &#8728; f. Both groupings end at
          the same arrow from A to D.
        </p>
        <AssociativityChecker />
        <DeepDive title="Associativity Checker" accentColor="indigo">
          <p>
            Composition must be <strong>associative</strong>: for arrows f, g, h in sequence,
            it doesn&apos;t matter which pair we compose first. The result is always the same
            morphism from A to D.
          </p>
          <p>
            <strong>Key insight:</strong> Associativity means we can write h ∘ g ∘ f without
            parentheses — the grouping doesn&apos;t matter. This is one of the three axioms every
            category must satisfy.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Commutative Diagram Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Commutative Diagram Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a diagram, then click each path between the same two objects. If every path gives the
          same composite, the diagram commutes.
        </p>
        <CommutativeDiagramBuilder />
        <DeepDive title="Commutative Diagram Builder" accentColor="indigo">
          <p>
            A diagram <strong>commutes</strong> when all paths between the same two objects compose
            to the same morphism. This is the single most important concept in category theory —
            &quot;diagram chasing&quot; is how proofs work!
          </p>
          <p>
            <strong>Key insight:</strong> When category theorists draw a diagram and say it
            &quot;commutes,&quot; they mean every pair of paths with the same start and end compose
            to the same morphism. Most theorems in category theory are expressed this way.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Arrows that meet end to end compose: g &#8728; f : A &rarr; C.</li>
          <li>Every object has an identity arrow that changes nothing.</li>
          <li>Composition is associative, so parentheses don&apos;t matter.</li>
          <li>A diagram commutes when all paths between two objects agree.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
