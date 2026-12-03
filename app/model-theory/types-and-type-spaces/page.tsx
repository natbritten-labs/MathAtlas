'use client';

import { ModelTheoryPageLayout } from '@/components/ModelTheory/ModelTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TypeCalculator } from '@/components/ModelTheory/TypesAndTypeSpaces/TypeCalculator';
import { StoneSpaceVisualizer } from '@/components/ModelTheory/TypesAndTypeSpaces/StoneSpaceVisualizer';
import { OmittingTypes } from '@/components/ModelTheory/TypesAndTypeSpaces/OmittingTypes';

export default function TypesAndTypeSpacesPage() {
  return (
    <ModelTheoryPageLayout slug="types-and-type-spaces">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Types and Type Spaces
        </h2>
        <p className="text-foreground/80">
          Everything first-order logic can say about an element is called its type. Compute types,
          watch them become points of a space, and build a model that leaves one out on purpose.
        </p>
      </section>

      {/* Demo 1: Type Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Computing Complete Types
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a structure and click an element to compute its complete type. Elements with the
          same color share a type; in the dense order, that type is just the element&apos;s cut.
        </p>
        <TypeCalculator />
        <DeepDive title="Types and Type Spaces" accentColor="emerald">
          <p>
            A <strong>type</strong> over a parameter set A in a structure M is a consistent set of
            formulas with parameters from A. The <strong>complete type</strong> tp(a/A) of an
            element a collects every formula &phi;(x) with parameters from A that M satisfies at a.
            Types capture everything a structure &quot;knows&quot; about an element, and two elements
            with the same type are indistinguishable by first-order properties.
          </p>
          <p>
            <strong>Key insight:</strong> The complete type of an element captures all
            first-order information about it. Two elements realize the same type precisely
            when no formula can distinguish them -- they are &quot;twins&quot; from the
            perspective of the theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Stone Space Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Stone Space of Types
        </h2>
        <p className="text-foreground/80 mb-4">
          Click formulas to add them and watch the space split into the pieces [&phi;] and
          [&not;&phi;]. Each region is a type that the formulas so far can tell apart.
        </p>
        <StoneSpaceVisualizer />
        <DeepDive title="Stone Space of Types" accentColor="emerald">
          <p>
            The set of all complete n-types of a theory T forms a topological space S<sub>n</sub>(T),
            called the <strong>Stone space</strong>. This space is compact, Hausdorff, and totally
            disconnected -- a Stone space in the sense of Stone duality. Its topology is generated
            by clopen sets of the form [&phi;] = &#123;p : &phi; &isin; p&#125;, one for each formula &phi;.
          </p>
          <p>
            <strong>Key insight:</strong> The Stone space is compact and totally disconnected.
            Every type is an intersection of clopen sets, and the topology encodes which types
            are &quot;close&quot; to each other -- types that agree on many formulas are
            topologically near.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Omitting Types */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Omitting Types Construction
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Next Step to build a countable model one witness at a time. Watch each witness get
          chosen so that the omitted type, the right endpoint, is never realized.
        </p>
        <OmittingTypes />
        <DeepDive title="The Omitting Types Construction" accentColor="emerald">
          <p>
            The <strong>Omitting Types Theorem</strong> gives a remarkable converse to realization:
            if T is a countable complete theory and p(x) is a non-isolated type (not determined by
            a single formula), then T has a countable model that omits p entirely -- no element in
            that model realizes the type. This is a cornerstone of constructing models with
            precisely controlled properties.
          </p>
          <p>
            <strong>Key insight:</strong> A non-isolated type can always be omitted in a
            countable model. The key is that at each construction step, there is room to
            choose witnesses that avoid the type -- precisely because no single formula
            forces the type to be realized.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>An element&apos;s complete type lists every formula it satisfies.</li>
          <li>The complete types form a compact, totally disconnected Stone space.</li>
          <li>A type fixed by a single formula is realized in every model.</li>
          <li>A type not fixed by any single formula can be omitted in some countable model.</li>
        </ul>
      </section>
    </ModelTheoryPageLayout>
  );
}
