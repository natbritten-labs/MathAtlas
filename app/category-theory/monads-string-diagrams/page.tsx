import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MonadFromAdjunction } from '@/components/CategoryTheory/MonadFromAdjunction';
import { StringDiagramBuilder } from '@/components/CategoryTheory/StringDiagramBuilder';
import { MonadLawsStringDiagrams } from '@/components/CategoryTheory/MonadLawsStringDiagrams';
import { MonadExamplesGallery } from '@/components/CategoryTheory/MonadExamplesGallery';

export const metadata: Metadata = {
  title: 'Monads & String Diagrams | Category Theory',
  description: 'Learn about monads from adjunctions, string diagram calculus, and famous examples like List and Maybe.',
};

export default function MonadsStringDiagramsPage() {
  return (
    <CategoryTheoryPageLayout slug="monads-string-diagrams">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Monads &amp; String Diagrams
        </h2>
        <p className="text-foreground/80">
          Every adjunction hides a <strong>monad</strong>, and string diagrams let you work with
          monads by sliding pictures around instead of pushing symbols.
        </p>
      </section>

      {/* Demo 1: Monad from Adjunction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Monad from Adjunction
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through T = G&#8728;F, the unit, the multiplication, and the full monad, then press
          Animate to see each piece built from the adjunction.
        </p>
        <MonadFromAdjunction />
        <DeepDive title="Monad from Adjunction" accentColor="indigo">
          <p>
            Every adjunction gives rise to a <strong>monad</strong>, and string diagrams provide
            a beautiful visual calculus for working with them. Monads unify concepts from algebra
            (free algebras), topology (compactifications), and computer science (side effects in
            functional programming).
          </p>
          <p>
            Every <strong>adjunction</strong> F &#8867; G gives rise to a <strong>monad</strong>.
            The endofunctor is T = G&#8728;F, the unit comes from the adjunction unit
            &#951; : Id &#8594; GF, and the multiplication &#956; : GFGF &#8594; GF is built using
            the counit &#949; : FG &#8594; Id applied &quot;in the middle.&quot;
          </p>
          <p>
            <strong>Key insight:</strong> Every adjunction gives a monad, and every monad arises
            from an adjunction (in fact, from at least two canonical ones: the{' '}
            <strong>Kleisli category</strong> and the <strong>Eilenberg-Moore category</strong>).
            The monad &quot;remembers&quot; the round-trip structure while forgetting which specific
            adjunction produced it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: String Diagram Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          String Diagram Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a preset and drag the nodes up and down the strings. Sliding a node changes the
          picture but not its meaning.
        </p>
        <StringDiagramBuilder />
        <DeepDive title="String Diagram Builder" accentColor="indigo">
          <p>
            In <strong>string diagrams</strong>, vertical strings represent <strong>functors</strong> and
            nodes (dots/boxes) represent <strong>natural transformations</strong>. Time flows downward.
            Drag nodes to rearrange the diagram and explore different presets.
          </p>
          <p>
            <strong>Key insight:</strong> String diagrams turn abstract algebra into topology.{' '}
            <strong>Vertical composition</strong> is stacking nodes along a string,{' '}
            <strong>horizontal composition</strong> is placing strings side by side. The{' '}
            <strong>naturality condition</strong> becomes the ability to slide nodes past each other
            freely — making equalities visible as continuous deformations.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Monad Laws as String Diagrams */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Monad Laws as String Diagrams
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a law and press Deform to watch one side of the equation smoothly deform into the
          other.
        </p>
        <MonadLawsStringDiagrams />
        <DeepDive title="Monad Laws as String Diagrams" accentColor="indigo">
          <p>
            The monad laws become <strong>topological deformations</strong> in string diagram notation.
            The unit &#951; appears as a &quot;cap&quot; node and the multiplication &#956; as a
            &quot;merge&quot; node. Watch how one side continuously deforms into the other.
          </p>
          <p>
            <strong>Key insight:</strong> In string diagrams, the monad laws become{' '}
            <strong>topological</strong>: unit laws say a &quot;cap-then-merge&quot; bump can be
            smoothed flat, and associativity says two merges can slide past each other. These are
            exactly the axioms of a <strong>monoid</strong> — a monad is a &quot;monoid in the
            category of endofunctors.&quot;
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Monad Examples Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Monad Examples Gallery
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a monad, then switch between Math View and Code View to see the same structure twice.
        </p>
        <MonadExamplesGallery />
        <DeepDive title="Monad Examples Gallery" accentColor="indigo">
          <p>
            Monads appear everywhere in mathematics and programming. Each monad packages an
            endofunctor T with unit &#951; and multiplication &#956; satisfying the monad laws.
            Toggle between the <strong>mathematical</strong> and <strong>code</strong> perspectives.
          </p>
          <p>
            <strong>Key insight:</strong> The same monad structure connects mathematics and
            programming: the mathematical (T, &#951;, &#956;) triple corresponds exactly to a type
            constructor with <strong>return</strong> and <strong>join</strong> (or equivalently,{' '}
            <strong>bind</strong>). The monad laws ensure that sequencing computations is
            well-behaved.
          </p>
          <p>
            <strong>Ubiquitous Monads</strong> — List, Maybe/Option, PowerSet: monads appear in both math and programming.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Every adjunction F &#8867; G gives a monad T = GF.</li>
          <li>In string diagrams, strings are functors and nodes are natural transformations.</li>
          <li>The monad laws become simple deformations of the picture.</li>
          <li>Monads appear in both mathematics and programming.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
