import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { YouAreWhatYouRelateTo } from '@/components/CategoryTheory/YouAreWhatYouRelateTo';
import { YonedaEmbeddingVisualizer } from '@/components/CategoryTheory/YonedaEmbeddingVisualizer';
import { YonedaLemmaProver } from '@/components/CategoryTheory/YonedaLemmaProver';
import { PresheafVisualizer } from '@/components/CategoryTheory/PresheafVisualizer';

export const metadata: Metadata = {
  title: 'The Yoneda Lemma | Category Theory',
  description: 'Explore the Yoneda Lemma: representable functors, presheaves, and the Yoneda embedding.',
};

export default function YonedaPage() {
  return (
    <CategoryTheoryPageLayout slug="yoneda">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Yoneda Lemma
        </h2>
        <p className="text-foreground/80">
          &quot;You are what you relate to.&quot; The Yoneda Lemma says an object is completely
          pinned down by its arrows to and from everything else.
        </p>
      </section>

      {/* Demo 1: You Are What You Relate To */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          You Are What You Relate To
        </h2>
        <p className="text-foreground/80 mb-4">
          Click each object to reveal how the mystery object maps to it. Once every hom-set is
          showing, there is only one thing it can be.
        </p>
        <YouAreWhatYouRelateTo />
        <DeepDive title="You Are What You Relate To" accentColor="indigo">
          <p>
            &quot;You are what you relate to.&quot; The Yoneda Lemma says that an object is
            <strong> completely determined</strong> by the collection of all morphisms into (or out of)
            it. It is the single most important result in category theory, and once you understand it,
            you see it everywhere.
          </p>
          <p>
            Can you identify a mystery object just by knowing <strong>how it maps to other objects</strong>?
            Click each object below to reveal the hom-set Hom(?, X). Once all hom-sets are revealed,
            the mystery object&apos;s identity is uniquely determined — this is the essence of the{' '}
            <strong>Yoneda philosophy</strong>.
          </p>
          <p>
            <strong>Key insight:</strong> An object is <strong>completely determined</strong> by its
            hom-sets — that is, by how it relates to every other object. Two objects with identical
            &quot;relationship fingerprints&quot; must be isomorphic. This is the philosophical core
            of the <strong>Yoneda Lemma</strong>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Yoneda Embedding Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Yoneda Embedding
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Run Embedding to send each object to its presheaf, then click a presheaf to inspect
          it. No arrow information gets lost.
        </p>
        <YonedaEmbeddingVisualizer />
        <DeepDive title="Yoneda Embedding" accentColor="indigo">
          <p>
            The <strong>Yoneda embedding</strong> y : C &rarr; [C&#x1D52;&#x1D56;, Set] sends each object A to its
            representable presheaf Hom(&minus;, A). This embedding is <strong>full and faithful</strong>,
            meaning it perfectly preserves all morphism information.
          </p>
          <p>
            <strong>Key insight:</strong> The Yoneda embedding is <strong>full</strong> (every natural
            transformation between representable presheaves comes from a morphism) and{' '}
            <strong>faithful</strong> (different morphisms give different natural transformations).
            This means <strong>every category embeds into a functor category</strong>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Yoneda Lemma Prover */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Yoneda Lemma: Step by Step
        </h2>
        <p className="text-foreground/80 mb-4">
          Step forward and back through the proof. Watch one value, the image of the identity,
          determine everything else.
        </p>
        <YonedaLemmaProver />
        <DeepDive title="Yoneda Lemma: Step by Step" accentColor="indigo">
          <p>
            The <strong>Yoneda Lemma</strong> states: Nat(Hom(A,&minus;), F) &cong; F(A), naturally in
            both A and F. Walk through the proof in both directions using the concrete example below.
          </p>
          <p>
            <strong>Key insight:</strong> A natural transformation out of a representable functor is
            completely determined by a single value — its action on the <strong>identity morphism</strong>.
            Naturality forces all other components. The element &alpha;<sub>A</sub>(id<sub>A</sub>) &isin; F(A) is the
            &quot;DNA&quot; that uniquely encodes the entire natural transformation.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Presheaf Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Presheaf Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click an object to see its set, then show the restriction maps and notice they run
          backwards along the arrows.
        </p>
        <PresheafVisualizer />
        <DeepDive title="Presheaf Visualizer" accentColor="indigo">
          <p>
            A <strong>presheaf</strong> on a category C is a functor P : C&#x1D52;&#x1D56; &rarr; Set. It assigns
            a set (a &quot;fiber&quot;) to each object, and a <strong>restriction map</strong> to each
            morphism — going in the <em>opposite direction</em>. Think of it as a &quot;fiber bundle&quot;
            over the category.
          </p>
          <p>
            <strong>Key insight:</strong> A presheaf is a &quot;generalized object&quot; that records
            a family of sets indexed by the category, with <strong>restriction maps</strong> going
            backwards (contravariant). The <strong>representable presheaves</strong> Hom(&minus;, A)
            are the &quot;basic building blocks&quot; from which all presheaves are built.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>An object is determined by all its arrows to and from other objects.</li>
          <li>The Yoneda embedding loses no information about a category.</li>
          <li>Nat(Hom(A,&minus;), F) &cong; F(A): one element fixes the whole transformation.</li>
          <li>Presheaves assign sets to objects, with maps running backwards.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
