import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FundamentalGroupVisualizer } from '@/components/Topology/FundamentalGroupVisualizer';
import { KnotGroupCalculator } from '@/components/Topology/KnotGroupCalculator';
import { GroupPresentations } from '@/components/Topology/GroupPresentations';
import { ConnectionToGroupTheory } from '@/components/Topology/ConnectionToGroupTheory';

export const metadata: Metadata = {
  title: 'Fundamental Group | Topology & Knot Theory',
  description:
    'Explore the fundamental group of knot complements and its connection to group theory.',
};

export default function FundamentalGroupPage() {
  return (
    <TopologyPageLayout slug="fundamental-group">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Fundamental Group
        </h2>
        <p className="text-foreground/80">
          Remove a knot from space and study the loops that wind around the hole it leaves.
          Those loops form a group that captures how the knot is tangled.
        </p>
      </section>

      {/* Demo 1: Fundamental Group Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Loops in the Knot Complement
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a loop and check whether it can shrink to a point without crossing the knot.
          Around the trefoil, the order in which you follow loops matters.
        </p>
        <FundamentalGroupVisualizer />
        <DeepDive title="Loops in the Knot Complement" accentColor="purple">
          <p>
            The <strong>fundamental group</strong> is one of the most powerful knot invariants.
            By the Gordon-Luecke theorem the knot complement determines the knot, and for{' '}
            <strong>prime knots</strong> the fundamental group alone distinguishes them — though
            composite knots, like the square and granny knots, can share a group. It captures the
            essential topological information about the knot complement.
          </p>
          <p>
            This module covers how to visualize loops in the knot complement, compute knot groups
            from diagrams using the Wirtinger method, work with group presentations and Tietze
            transformations, and discover the deep connections between knot theory and group theory.
          </p>
          <p>
            The fundamental group consists of equivalence classes of loops in 3D space that avoid
            the knot. Two loops are equivalent if one can be continuously deformed into the other
            without crossing the knot. The group operation is concatenation of loops.
          </p>
          <p>
            <strong>Key insight:</strong> The unknot has fundamental group isomorphic to the
            integers (every loop wraps around some number of times), while the trefoil has a
            non-abelian group. The non-commutativity of the trefoil group reflects the genuine
            complexity of its knotting.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Knot Group Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Knot Group Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see its Wirtinger presentation: one generator per arc and one
          relation per crossing.
        </p>
        <KnotGroupCalculator />
        <DeepDive title="Knot Group Calculator" accentColor="purple">
          <p>
            For each knot K, we can compute its knot group as a group presentation with generators
            and relations. The Wirtinger method gives one generator per arc and one relation per
            crossing in the knot diagram.
          </p>
          <p>
            <strong>Key insight:</strong> For prime knots the fundamental group is a complete
            invariant -- two prime knots are equivalent if and only if their groups are
            isomorphic (composite knots can share a group). However,
            determining whether two group presentations give isomorphic groups is undecidable
            in general, so in practice we extract computable invariants from the group.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Group Presentations */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Group Presentations Workshop
        </h2>
        <p className="text-foreground/80 mb-4">
          Select an example and step through the Tietze transformations. Watch the
          trefoil&apos;s three generators shrink to &lang;a, b | aba = bab&rang;.
        </p>
        <GroupPresentations />
        <DeepDive title="Group Presentations Workshop" accentColor="purple">
          <p>
            Learn how to simplify group presentations using Tietze transformations. These
            operations preserve the isomorphism class while reducing the number of generators
            and relations, transforming a raw Wirtinger presentation into a clean, minimal form.
          </p>
          <p>
            <strong>Key insight:</strong> The trefoil&apos;s 3-generator Wirtinger presentation
            simplifies to the elegant 2-generator form &lang;a, b | aba = bab&rang;, which is
            the braid group B&#x2083;. Tietze transformations are the algebraic analogue of
            Reidemeister moves in topology.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Connection to Group Theory */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Connection to Group Theory
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a connection to see a group theory idea, such as presentations, quotients, or
          abelianization, matched with its knot picture.
        </p>
        <ConnectionToGroupTheory />
        <DeepDive title="Connection to Group Theory" accentColor="purple">
          <p>
            The fundamental group connects knot theory to group theory. Every concept from group
            theory -- presentations, homomorphisms, quotients, abelianization, free groups -- appears
            naturally in the study of knots. This demonstrates the deep unity of mathematics.
          </p>
          <p>
            <strong>Key insight:</strong> Every knot gives you an infinite non-abelian group
            (except the unknot, whose group is cyclic). Group presentations have concrete
            geometric meaning via knot diagrams, and techniques from each field cross-pollinate:
            Tietze transformations in algebra correspond to Reidemeister moves in topology.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The fundamental group distinguishes prime knots.</li>
          <li>The Wirtinger method reads a knot group straight off a diagram.</li>
          <li>Tietze transformations simplify presentations without changing the group.</li>
          <li>Knot theory and group theory turn geometric questions into algebraic ones and back.</li>
        </ul>
      </section>
    </TopologyPageLayout>
  );
}
