'use client';

import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClosureVisualizer } from '@/components/GroupTheory/WhatMakesAGroup/ClosureVisualizer';
import { IdentityInverseFinder } from '@/components/GroupTheory/WhatMakesAGroup/IdentityInverseFinder';
import { AssociativityChecker } from '@/components/GroupTheory/WhatMakesAGroup/AssociativityChecker';

export default function WhatMakesAGroupPage() {
  return (
    <GroupTheoryPageLayout slug="what-makes-a-group">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Makes a Group
        </h2>
        <p className="text-foreground/80">
          Symmetries obey four simple rules. Anything else that obeys them, from
          clock arithmetic to shuffling cards, is a group too.
        </p>
      </section>

      {/* Demo 1: Closure */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Closure
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick any two symmetries of the triangle from the menus. Whatever you
          choose, the result is one of the same six symmetries.
        </p>
        <ClosureVisualizer />
        <DeepDive title="What Makes a Group" accentColor="teal">
          <p>
            You have seen symmetries of polygons and how to compose them. Now let&apos;s formalize
            exactly what properties these symmetries satisfy. A <strong>group</strong> is a set
            with an operation that satisfies four axioms: <em>closure</em>, the existence of an
            <em> identity</em>, the existence of <em>inverses</em>, and <em>associativity</em>.
          </p>
          <p>
            These axioms capture the essence of symmetry in the most general way. Any
            mathematical system satisfying them is a group -- from number systems to
            shuffling cards to quantum mechanics.
          </p>
        </DeepDive>
        <DeepDive title="Closure" accentColor="teal">
          <p>
            Compose any two symmetries of the triangle. The result is always another symmetry
            in the group -- never something &quot;outside&quot; the set. This is the closure
            property.
          </p>
          <p>
            <strong>Key insight:</strong> Closure means the group is self-contained. No
            matter which two elements you combine, you stay within the group.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Identity & Inverses */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Identity & Inverses
        </h2>
        <p className="text-foreground/80 mb-4">
          First click the &quot;do nothing&quot; symmetry. Then click an element
          and the one that undoes it, until every element has its inverse.
        </p>
        <IdentityInverseFinder />
        <DeepDive title="Identity & Inverses" accentColor="teal">
          <p>
            Every group has a special &quot;do nothing&quot; element (the identity) and every
            element has an inverse that undoes it. Can you find them all?
          </p>
          <p>
            <strong>Key insight:</strong> The identity element composed with anything gives
            that thing back. An element composed with its inverse gives the identity.
            Rotations are undone by rotating the other way; reflections are their own inverses.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Associativity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Associativity
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick three symmetries a, b and c, and compare (a · b) · c with a · (b
          * c). However you choose, the two sides match.
        </p>
        <AssociativityChecker />
        <DeepDive title="Associativity" accentColor="teal">
          <p>
            Pick three symmetries a, b, c and verify that (a · b) · c = a · (b · c). The
            grouping does not matter -- only the order does. This lets us write products
            without parentheses.
          </p>
          <p>
            <strong>Key insight:</strong> Associativity always holds for composition of
            functions (and permutations). This is why symmetry groups are automatically
            associative -- no need to check every triple.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Closure</strong> -- combining any two group elements gives another element in the group
          </li>
          <li>
            <strong>Identity</strong> -- there is exactly one &quot;do nothing&quot; element
          </li>
          <li>
            <strong>Inverses</strong> -- every element can be undone
          </li>
          <li>
            <strong>Associativity</strong> -- grouping does not matter, only order
          </li>
        </ul>
      </section>
    </GroupTheoryPageLayout>
  );
}
