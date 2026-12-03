'use client';

import { ModelTheoryPageLayout } from '@/components/ModelTheory/ModelTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DownwardLS } from '@/components/ModelTheory/LowenheimSkolemTheorems/DownwardLS';
import { UpwardLS } from '@/components/ModelTheory/LowenheimSkolemTheorems/UpwardLS';
import { SkolemParadox } from '@/components/ModelTheory/LowenheimSkolemTheorems/SkolemParadox';

export default function LowenheimSkolemTheoremsPage() {
  return (
    <ModelTheoryPageLayout slug="lowenheim-skolem-theorems">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          L&ouml;wenheim-Skolem Theorems
        </h2>
        <p className="text-foreground/80">
          First-order logic cannot pin down the size of an infinite structure. Shrink a model to a
          countable one, inflate it past any size, and meet a countable universe that believes in
          uncountable sets.
        </p>
      </section>

      {/* Demo 1: Downward Löwenheim-Skolem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Downward L&ouml;wenheim-Skolem
        </h2>
        <p className="text-foreground/80 mb-4">
          Click elements to pick seeds, then press Build Skolem Hull. Watch witnesses join the hull
          until it closes, and notice how small it stays next to the whole structure.
        </p>
        <DownwardLS />
        <DeepDive title="Löwenheim-Skolem Theorems" accentColor="emerald">
          <p>
            The L&ouml;wenheim-Skolem theorems reveal a surprising fact about first-order logic:
            it cannot pin down the size of infinite structures. If a countable first-order theory
            has any infinite model at all, then it has models of <em>every</em> infinite
            cardinality. The downward direction builds small elementary substructures via Skolem
            hulls; the upward direction inflates models using compactness and new constants.
          </p>
          <p>
            More precisely, given any structure M and any subset A of its domain, the downward
            theorem produces an elementary substructure N containing A with |N| = |A| + |L|
            + &alefsym;<sub>0</sub>. The construction proceeds by iteratively adding witness
            elements: for every existential formula satisfied in M, we throw a witnessing element
            into the hull. After countably many steps the hull closes, and the Tarski-Vaught test
            guarantees it is an elementary substructure.
          </p>
          <p>
            <strong>Key insight:</strong> No matter how large the original structure is, the
            Skolem hull construction always produces an elementary substructure whose size is
            controlled by the number of seed elements and the size of the language. For a
            countable language, you always get a countable elementary substructure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Upward Löwenheim-Skolem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Upward L&ouml;wenheim-Skolem
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a target cardinality and press Expand Model. Watch the new constants, each
          required to differ from the others, push the model up to the size you asked for.
        </p>
        <UpwardLS />
        <DeepDive title="Upward Löwenheim-Skolem" accentColor="emerald">
          <p>
            The upward theorem uses the Compactness Theorem. To build a model of cardinality
            &kappa;, we add &kappa;-many new constant symbols with axioms saying they are all
            distinct. Every finite subset of the expanded theory is satisfiable in the original
            model (finitely many constants can always be mapped to distinct elements), so by
            compactness the whole theory has a model -- one of size at least &kappa;.
          </p>
          <p>
            <strong>Key insight:</strong> The upward theorem is a direct consequence of
            compactness. The trick is to demand distinctness of enough new constants: any finite
            fragment of these demands is trivially satisfiable, so the full set of demands is
            satisfiable too -- giving a model as large as you want.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Skolem's Paradox */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Skolem&apos;s Paradox
        </h2>
        <p className="text-foreground/80 mb-4">
          A countable model of set theory still contains sets it calls uncountable. Switch between
          Internal View and External View and pick a set to see how both can be true.
        </p>
        <SkolemParadox />
        <DeepDive title="Skolem's Paradox" accentColor="emerald">
          <p>
            If ZFC is consistent, the downward L&ouml;wenheim-Skolem theorem gives it a countable
            model. But ZFC proves that uncountable sets exist. How can a countable universe contain
            an uncountable set? Explore the internal vs. external perspective to resolve the
            paradox.
          </p>
          <p>
            <strong>Key insight:</strong> &quot;Uncountable&quot; is not an absolute property --
            it means there is no bijection <em>within the model</em> between the set and the
            natural numbers. A countable model simply lacks the bijections that would witness
            countability, so it honestly believes certain sets are uncountable. Skolem&apos;s
            paradox is not a contradiction but a lesson in the relativity of set-theoretic
            concepts.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Downward: every structure has a small elementary substructure, its Skolem hull.</li>
          <li>Upward: a theory with an infinite model has models as large as you like.</li>
          <li>No first-order theory with an infinite model can fix the size of its models.</li>
          <li>&quot;Uncountable&quot; is relative: a countable model of ZFC still has uncountable sets.</li>
        </ul>
      </section>
    </ModelTheoryPageLayout>
  );
}
