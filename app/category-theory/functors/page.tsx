import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FunctorMachine } from '@/components/CategoryTheory/FunctorMachine';
import { CovariantVsContravariant } from '@/components/CategoryTheory/CovariantVsContravariant';
import { ForgetfulFunctorDemo } from '@/components/CategoryTheory/ForgetfulFunctorDemo';
import { HomFunctorVisualizer } from '@/components/CategoryTheory/HomFunctorVisualizer';

export const metadata: Metadata = {
  title: 'Functors | Category Theory',
  description: 'Learn about functors: structure-preserving maps between categories, covariant vs contravariant, forgetful functors, and the hom-functor.',
};

export default function FunctorsPage() {
  return (
    <CategoryTheoryPageLayout slug="functors">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Functors
        </h2>
        <p className="text-foreground/80">
          A <strong>functor</strong> is a bridge between two categories: it carries every dot and
          every arrow across while keeping all the connections intact.
        </p>
      </section>

      {/* Demo 1: The Functor Machine */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Functor Machine
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Run Functor and watch each object and arrow travel from C into D. Notice that
          composites land on composites.
        </p>
        <FunctorMachine />
        <DeepDive title="The Functor Machine" accentColor="indigo">
          <p>
            If categories are &quot;worlds of mathematical objects,&quot; then <strong>functors</strong>{' '}
            are the bridges between them. A functor maps objects to objects and arrows to arrows, preserving
            all the structure. They are the morphisms in the &quot;category of categories.&quot;
          </p>
          <p>
            A <strong>functor</strong> F : C &rarr; D is a &quot;machine&quot; that takes an entire category
            and maps it into another, preserving all the structure: objects map to objects, arrows map
            to arrows, and composition is respected.
          </p>
          <p>
            <strong>Key insight:</strong> A functor must satisfy: <strong>F(g ∘ f) = F(g) ∘ F(f)</strong> and{' '}
            <strong>F(id<sub>A</sub>) = id<sub>F(A)</sub></strong>. It&apos;s a &quot;homomorphism of categories&quot;
            — it preserves all the categorical structure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Covariant vs Contravariant */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Covariant vs Contravariant
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between covariant and contravariant and watch the arrows keep or flip their
          direction.
        </p>
        <CovariantVsContravariant />
        <DeepDive title="Covariant vs Contravariant" accentColor="indigo">
          <p>
            A <strong>covariant</strong> functor preserves arrow direction. A{' '}
            <strong>contravariant</strong> functor reverses arrows — it&apos;s a functor from C<sup>op</sup> to D.
          </p>
          <p>
            <strong>Key insight:</strong> Contravariant functors are surprisingly common: the <strong>dual space</strong> functor
            V &rarr; V* reverses arrows, and so does the <strong>power set</strong> functor via preimage.
            A contravariant functor C &rarr; D is the same as a covariant functor C<sup>op</sup> &rarr; D.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: The Forgetful Functor */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Forgetful Functor
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the button to forget the group operation and watch the structure dissolve, leaving
          only the underlying set.
        </p>
        <ForgetfulFunctorDemo />
        <DeepDive title="The Forgetful Functor" accentColor="indigo">
          <p>
            The <strong>forgetful functor</strong> U : Grp &rarr; Set takes a group and &quot;forgets&quot;
            the group operation, leaving just the underlying set of elements. Click to see the structure
            dissolve!
          </p>
          <p>
            <strong>Key insight:</strong> Forgetful functors &quot;strip away&quot; algebraic structure. The functor
            U : Grp &rarr; Set forgets the operation, U : Top &rarr; Set forgets the topology, and
            U : Vect &rarr; Set forgets the vector space structure. Forgetful functors almost always
            have a <strong>left adjoint</strong> (the &quot;free&quot; construction) — a deep fact
            we&apos;ll explore later!
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Hom Functor Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hom Functor Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle between Hom(A, &minus;) and Hom(&minus;, A) and watch which way the arrows point.
        </p>
        <HomFunctorVisualizer />
        <DeepDive title="Hom Functor Visualizer" accentColor="indigo">
          <p>
            Fix an object A. The <strong>covariant hom-functor</strong> Hom(A, −) sends each object B
            to the set of arrows from A to B. The <strong>contravariant</strong> version Hom(−, A)
            reverses arrow direction.
          </p>
          <p>
            <strong>Key insight:</strong> The hom-functors are the most fundamental functors in category theory. They encode
            how an object relates to the rest of the category. The{' '}
            <ModuleLink href="/category-theory/yoneda">
              Yoneda lemma
            </ModuleLink>{' '}
            says that an object is <em>completely determined</em> by its hom-functor.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A functor maps objects to objects and arrows to arrows, keeping composition.</li>
          <li>Covariant functors keep arrow direction; contravariant ones flip it.</li>
          <li>Forgetful functors strip structure away.</li>
          <li>Hom-functors record how one object relates to all the others.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
