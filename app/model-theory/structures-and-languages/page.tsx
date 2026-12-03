'use client';

import { ModelTheoryPageLayout } from '@/components/ModelTheory/ModelTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { StructureBuilder } from '@/components/ModelTheory/StructuresAndLanguages/StructureBuilder';
import { SignatureComparison } from '@/components/ModelTheory/StructuresAndLanguages/SignatureComparison';
import { SubstructureExplorer } from '@/components/ModelTheory/StructuresAndLanguages/SubstructureExplorer';

export default function StructuresAndLanguagesPage() {
  return (
    <ModelTheoryPageLayout slug="structures-and-languages">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Structures and Languages
        </h2>
        <p className="text-foreground/80">
          Every mathematical world has two layers: a list of symbols, and a structure that gives
          each symbol a meaning. Build one yourself, then watch the same set change character as
          the symbols change.
        </p>
      </section>

      {/* Demo 1: Structure Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Building a Structure from Scratch
        </h2>
        <p className="text-foreground/80 mb-4">
          Add elements, declare a relation symbol with an arity, and add tuples to it. Watch the
          graph draw an arrow for each pair you put in a relation.
        </p>
        <StructureBuilder />
        <DeepDive title="Structures and Languages" accentColor="emerald">
          <p>
            Model theory begins with a deceptively simple question: how do we describe a
            mathematical world? The answer involves two layers. First, we fix a{' '}
            <em>signature</em> (or language) -- a collection of constant symbols, function
            symbols, and relation symbols, each with a specified arity. Then we build a{' '}
            <em>structure</em>: a nonempty domain of elements together with an interpretation
            that assigns a concrete meaning to every symbol in the signature.
          </p>
          <p>
            This separation of syntax (the signature) from semantics (the structure) is the
            engine that drives all of model theory. The same signature can be interpreted in
            wildly different domains, and the same domain can carry many different signatures.
            A substructure arises when we restrict to a subset of the domain that is
            &quot;self-contained&quot; -- closed under all the operations and inheriting all
            the relations of the parent structure.
          </p>
          <p>
            <strong>Key insight:</strong> A structure is more than just a set of elements -- it
            is a set together with specific interpretations of every symbol in the signature.
            Two structures with the same domain but different relation interpretations are
            genuinely different mathematical objects, even though they share the same
            underlying set.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Signature Comparison */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One Domain, Many Signatures
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick structures to compare side by side: the same small set as a group, a ring, a linear
          order, a graph, and more. Notice how each signature gives the set a different shape.
        </p>
        <SignatureComparison />
        <DeepDive title="One Domain, Many Signatures" accentColor="emerald">
          <p>
            <strong>Key insight:</strong> The signature determines what questions you can even
            ask about a structure. In the language of groups you can ask &quot;is every element
            its own inverse?&quot; but in the language of graphs that question is meaningless.
            Model theory studies what is expressible in a given language and what properties
            are preserved across different interpretations.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Substructure Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Finding Substructures
        </h2>
        <p className="text-foreground/80 mb-4">
          Click elements of the group to select a subset and see whether it is closed under
          addition. When it isn&apos;t, the explorer shows the pair whose sum escapes. Try subsets
          whose size does not divide the group order.
        </p>
        <SubstructureExplorer />
        <DeepDive title="Finding Substructures" accentColor="emerald">
          <p>
            <strong>Key insight:</strong> Substructures preserve the &quot;shape&quot; of the
            parent structure on a smaller scale. In a group, the substructures are exactly
            the subgroups. In Z/nZ, Lagrange&apos;s theorem tells us the size of every
            subgroup must divide n -- try to find subsets whose size does not divide the
            group order, and you will see the closure check fail every time.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A signature lists the symbols; a structure gives each one a meaning.</li>
          <li>The same set can be a group, an order, or a graph, depending on the signature.</li>
          <li>The signature decides which questions you can even ask.</li>
          <li>A substructure is a subset closed under every operation of its parent.</li>
        </ul>
      </section>
    </ModelTheoryPageLayout>
  );
}
