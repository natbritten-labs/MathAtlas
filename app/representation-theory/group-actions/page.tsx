'use client';

import { RepresentationTheoryPageLayout } from '@/components/RepresentationTheory/RepresentationTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { OrbitStabilizerDemo } from '@/components/RepresentationTheory/GroupActions/OrbitStabilizerDemo';
import { PermutationActionDemo } from '@/components/RepresentationTheory/GroupActions/PermutationActionDemo';
import { BurnsideCountingDemo } from '@/components/RepresentationTheory/GroupActions/BurnsideCountingDemo';

export default function GroupActionsPage() {
  return (
    <RepresentationTheoryPageLayout slug="group-actions">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Group Actions and Orbits
        </h2>
        <p className="text-foreground/80">
          A group can shuffle the points of a shape. Track where each point can go and what holds it
          still, and you get some of the best counting tools in mathematics.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Orbit-Stabilizer Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a part of the square &mdash; vertices, edges, diagonals, or the center &mdash; and
          watch D4 move it. Notice that orbit size times stabilizer size is always 8.
        </p>
        <OrbitStabilizerDemo />
        <DeepDive title="Group Actions and Orbits" accentColor="rose">
          <p>
            A <strong>group action</strong> of G on a set X assigns to each group element g a
            bijection of X, compatibly with the group operation. Group actions provide the bridge
            between abstract groups and concrete symmetries of objects. Every representation is a
            linear group action, but group actions on finite sets are the most intuitive starting point.
          </p>
          <p>
            The <strong>orbit</strong> of a point x is the set of all points reachable from x by
            applying group elements. The <strong>stabilizer</strong> of x is the subgroup that
            fixes x.
          </p>
          <p>
            The orbit-stabilizer theorem says |G| = |Orbit(x)| times |Stabilizer(x)| for any point x.
            Explore how D4 acts on different parts of the square -- vertices, edges, diagonals,
            and the center -- and see how orbit size and stabilizer size trade off.
          </p>
          <p>
            <strong>Key insight:</strong> More symmetric points have larger stabilizers and smaller
            orbits. The center of the square is the most symmetric point (stabilizer = all of D4),
            while vertices are the least symmetric (stabilizer has 2 elements).
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Permutation Representations
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a permutation to watch it shuffle four basis vectors and build its matrix. Count the
          1s on the diagonal: the trace is the number of fixed points.
        </p>
        <PermutationActionDemo />
        <DeepDive title="Permutation Representations" accentColor="rose">
          <p>
            When a group acts on a finite set, we get a <strong>permutation representation</strong>
            by letting the group permute the standard basis vectors. The matrix has exactly one 1
            in each row and column. The trace counts fixed points.
          </p>
          <p>
            <strong>Key insight:</strong> The character of a permutation representation counts
            fixed points. This connects representation theory to combinatorics and leads directly
            to Burnside&apos;s lemma.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Burnside&apos;s Counting Lemma
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the number of beads and colors and see how many genuinely different necklaces there
          are. The count is the average number of colorings each rotation leaves fixed.
        </p>
        <BurnsideCountingDemo />
        <DeepDive title="Burnside&apos;s Counting Lemma" accentColor="rose">
          <p>
            How many distinct necklaces can you make with n beads and k colors, if two necklaces
            that differ only by rotation are considered the same? Burnside&apos;s lemma gives the
            answer: average the number of fixed colorings over all group elements.
          </p>
          <p>
            <strong>Key insight:</strong> Burnside&apos;s lemma is the trace of the permutation
            representation divided by the group order. It is one of the most useful counting
            tools in combinatorics, and it comes directly from representation theory.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Group action</strong> -- a homomorphism from G to bijections of a set X</li>
          <li><strong>Orbit-stabilizer theorem</strong> -- |G| = |Orbit(x)| * |Stabilizer(x)|</li>
          <li><strong>Permutation representation</strong> -- matrix version of a group action on a finite set</li>
          <li><strong>Burnside&apos;s lemma</strong> -- # orbits = average number of fixed points</li>
        </ul>
      </section>
    </RepresentationTheoryPageLayout>
  );
}
