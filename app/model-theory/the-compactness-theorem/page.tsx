'use client';

import { ModelTheoryPageLayout } from '@/components/ModelTheory/ModelTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CompactnessVisualizer } from '@/components/ModelTheory/TheCompactnessTheorem/CompactnessVisualizer';
import { NonStandardModels } from '@/components/ModelTheory/TheCompactnessTheorem/NonStandardModels';
import { GraphColoringCompactness } from '@/components/ModelTheory/TheCompactnessTheorem/GraphColoringCompactness';

export default function TheCompactnessTheoremPage() {
  return (
    <ModelTheoryPageLayout slug="the-compactness-theorem">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Compactness Theorem
        </h2>
        <p className="text-foreground/80">
          If every finite piece of an infinite list of axioms can be satisfied, so can the whole
          list. That one fact conjures up infinitely large numbers and colors infinite graphs.
        </p>
      </section>

      {/* Demo 1: Compactness Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Finite Consistency Implies Consistency
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Add Axiom to grow a theory of dense linear orders one axiom at a time. Watch the
          models column: every finite batch of axioms so far still has a model.
        </p>
        <CompactnessVisualizer />
        <DeepDive title="The Compactness Theorem" accentColor="emerald">
          <p>
            The Compactness Theorem is one of the most powerful results in model theory: a set of
            first-order sentences has a model if and only if every finite subset has a model. In
            other words, if you cannot derive a contradiction from any finite collection of your
            axioms, then the entire infinite collection is consistent -- it has a structure that
            makes all the sentences simultaneously true.
          </p>
          <p>
            The name &quot;compactness&quot; comes from topology: the space of all complete theories
            (the Stone space) is compact, and the theorem is equivalent to this topological fact.
            But its consequences are purely algebraic and combinatorial. It lets us build exotic
            structures -- non-standard models of arithmetic with infinitely large numbers,
            infinitesimal elements in analysis, and colorings of infinite graphs -- by reducing
            infinite consistency to finite consistency.
          </p>
          <p>
            The theorem can be proved via the Completeness Theorem (G&ouml;del) or via
            ultraproducts. Either way, the key insight is the same: first-order logic cannot
            &quot;see&quot; the difference between a very large finite set and an infinite one,
            and this blindness is precisely what gives the theorem its power.
          </p>
          <p>
            <strong>Key insight:</strong> You never need to check infinitely many axioms at once.
            The Compactness Theorem tells us that if no finite subset leads to a contradiction,
            neither does the whole theory. This shifts the burden of proof from the infinite to
            the finite.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Non-Standard Models */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Non-Standard Models of Arithmetic
        </h2>
        <p className="text-foreground/80 mb-4">
          Keep pressing Add axiom to demand c &gt; 0, c &gt; 1, c &gt; 2, and so on; each time a
          big enough number works. Once all the axioms are in, drag the zoom slider across the
          infinite gap to the non-standard part.
        </p>
        <NonStandardModels />
        <DeepDive title="Non-Standard Models of Arithmetic" accentColor="emerald">
          <p>
            Add a new constant c to the language of arithmetic, together with axioms c &gt; 0,
            c &gt; 1, c &gt; 2, and so on. Every finite subset of these axioms has a model in the
            standard naturals -- just interpret c as a large enough number. By compactness, the
            full theory has a model containing a &quot;non-standard&quot; element larger than every
            standard number.
          </p>
          <p>
            <strong>Key insight:</strong> The non-standard model satisfies every first-order
            sentence that the standard naturals satisfy, yet it contains elements that are
            &quot;infinitely large.&quot; This shows that first-order logic cannot pin down the
            natural numbers uniquely -- there are always non-standard models lurking, and
            compactness is what conjures them into existence.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Graph Coloring */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Graph Coloring of Infinite Graphs
        </h2>
        <p className="text-foreground/80 mb-4">
          Add vertices, click one vertex and then another to join them with an edge, choose the
          number of colors k, and press Color Graph to see a proper coloring.
        </p>
        <GraphColoringCompactness />
        <DeepDive title="Graph Coloring of Infinite Graphs" accentColor="emerald">
          <p>
            Compactness has a beautiful application to combinatorics: if every finite subgraph of
            an infinite graph can be properly colored with k colors, then the entire infinite graph
            can be k-colored.
          </p>
          <p>
            <strong>Key insight:</strong> This result -- sometimes called the De Bruijn-Erdős
            theorem -- reduces an infinite combinatorial problem to finitely many finite ones.
            The trick is to encode &quot;vertex v has color i&quot; and &quot;adjacent vertices
            have different colors&quot; as first-order sentences, then invoke compactness.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A theory has a model exactly when every finite part of it does.</li>
          <li>Compactness forces models with &quot;ideal&quot; elements, like infinitely large numbers.</li>
          <li>Coloring an infinite graph reduces to coloring its finite subgraphs.</li>
          <li>First-order logic cannot tell &quot;very large finite&quot; from &quot;infinite.&quot;</li>
        </ul>
      </section>
    </ModelTheoryPageLayout>
  );
}
