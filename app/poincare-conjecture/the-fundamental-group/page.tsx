import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CountTheWindings } from '@/components/Poincare/FundamentalGroup/CountTheWindings';
import { TwoHoles } from '@/components/Poincare/FundamentalGroup/TwoHoles';
import { GluingWordGroup } from '@/components/Poincare/FundamentalGroup/GluingWordGroup';

export const metadata: Metadata = {
  title: 'The Fundamental Group | Poincaré Conjecture | MathAtlas',
  description:
    'Draw loops round a puncture and watch winding numbers add, see the commutator aba⁻¹b⁻¹ snag round two holes although it winds zero times round each, and read the fundamental group π₁ of a surface straight off its gluing word.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function FundamentalGroupPage() {
  return (
    <PoincarePageLayout slug="the-fundamental-group">
      <PageHeader title="The Fundamental Group" theme="rose">
        <p>
          Poincaré’s question is about loops: in which spaces can every loop be shrunk to a point? Count loops that can be deformed into each other as the same, join them
          end to end, and they form a group, the fundamental group π₁. Below you draw loops and watch that group appear, from the whole numbers to words where order matters.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Count the windings"
          theme="rose"
          description={
            <p>
              Draw a loop from the base point and watch its winding number change as you go round the puncture. Press Deform to slide each loop to the standard loop of its
              colour, then join loop 1 and loop 2 to see their numbers add.
            </p>
          }
        />
        <CountTheWindings />
        <DeepDive title="Loops, deformations, and why they make a group" accentColor="rose">
          <p>
            <strong>Based loops.</strong> Fix a point x<sub>0</sub> in a space X. A loop based at x<sub>0</sub> is a continuous path γ : [0, 1] → X with γ(0) = γ(1) = x
            <sub>0</sub>. Two loops are <em>homotopic</em> if one can be deformed into the other through loops based at x<sub>0</sub>: there is a continuous H : [0, 1] ×
            [0, 1] → X with H(t, 0) = γ(t), H(t, 1) = δ(t), and H(0, s) = H(1, s) = x<sub>0</sub> for every s. The slider in the demo is the s of such a deformation. Being
            homotopic is an equivalence relation, and the classes are written [γ].
          </p>
          <p>
            <strong>The group.</strong> To compose γ and δ, run γ at double speed and then δ at double speed. This is not associative on the nose (the timings differ), but it
            is up to homotopy, so composition of classes is associative. The constant loop is the identity, and running γ backwards gives the inverse: γ followed by its
            reverse can be pulled back along itself to the base point. So the classes form a group, π₁(X, x<sub>0</sub>), the <em>fundamental group</em>.
          </p>
          <p>
            <strong>Base points and invariance.</strong> If X is path-connected, a path α from x<sub>0</sub> to x<sub>1</sub> turns a loop at x<sub>1</sub> into a loop at x
            <sub>0</sub> (go along α, round the loop, back along α), and this gives an isomorphism between the two groups, so one often writes π₁(X). A continuous map
            carries loops to loops and homotopies to homotopies, so it induces a homomorphism of fundamental groups; a homeomorphism induces an isomorphism. Spaces with
            different fundamental groups are therefore different spaces, which is what makes π₁ a tool for telling shapes apart.
          </p>
          <p>
            <strong>History.</strong> Poincaré introduced the fundamental group in “Analysis Situs” (1895), the paper that founded algebraic topology, as the group of
            loops in a manifold up to deformation. He used it from the start to distinguish spaces that his other invariants could not.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two holes: order matters"
          theme="rose"
          description={
            <p>
              Draw a loop round the two punctures and watch it write a word, one letter for each cut it crosses. Try the ready-made loops ab, ba and aba⁻¹b⁻¹: the last
              winds zero times round each hole, and still its word will not cancel.
            </p>
          }
        />
        <TwoHoles />
        <DeepDive title="The circle, the torus and the figure eight" accentColor="rose">
          <p>
            <strong>π₁(circle) = ℤ.</strong> Wrap the real line round the circle by t ↦ (cos 2πt, sin 2πt). Any loop on the circle starting at (1, 0) lifts uniquely to a
            path on the line starting at 0, and because the loop ends at (1, 0) the lift ends at a whole number k: the winding number. A homotopy of loops lifts to a
            homotopy of paths with both ends fixed, so k depends only on the class, and two loops with the same k are homotopic, because their lifts can be slid into each
            other along the line. Composition adds the k’s. A plane with one puncture deforms onto a circle round it, so it has the same group, and that is what the first
            demo computes: it lifts the angle of the loop continuously and blends it with the angle of the standard loop, which is exactly this proof.
          </p>
          <p>
            <strong>The torus, ℤ².</strong> The torus is a product of two circles, and the fundamental group of a product is the product of the groups, so π₁(torus) = ℤ × ℤ:
            a loop is recorded by two winding numbers (p, q), and those commute. The third demo shows this in the plane that covers the torus.
          </p>
          <p>
            <strong>The figure eight, a free group.</strong> A plane with two punctures deforms onto a figure eight, two circles joined at a point. The Seifert–van Kampen
            theorem says that if X is the union of open, path-connected sets U and V whose intersection is path-connected and contains the base point, then π₁(X) is built
            from π₁(U) and π₁(V) by gluing along the image of π₁(U ∩ V). For the figure eight the intersection is simply connected, so the result is the free product ℤ ∗ ℤ:
            the free group on a and b, whose elements are the reduced words, multiplied by writing one after the other and cancelling. In a free group ab ≠ ba, and
            aba⁻¹b⁻¹ ≠ 1. Its winding numbers are the exponent sums of a and b, which only see the abelianisation ℤ², so they cannot tell aba⁻¹b⁻¹ from the trivial loop.
          </p>
          <p>
            <strong>Why the cuts work.</strong> Removing the two rays leaves a region with no holes, in which any two paths with the same ends are homotopic. So a loop is
            determined up to homotopy by the order and direction in which it crosses the rays, and cancelling a letter against its inverse is pushing a little arc back
            across a ray. See also{' '}
            <Link href="/algebraic-topology/covering-spaces" className={LINK}>
              Covering Spaces
            </Link>{' '}
            in Algebraic Topology for lifting in general.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="π₁ from a gluing word"
          theme="rose"
          description={
            <p>
              Pick a surface or type a gluing word, and read π₁ off the polygon: its generators, its one relation, and the group’s size. Then open Loops on the torus and pull
              the loop aba⁻¹b⁻¹ tight to watch the relation shrink it to a point.
            </p>
          }
        />
        <GluingWordGroup />
        <DeepDive title="Presentations, simply connected, and what H₁ misses" accentColor="rose">
          <p>
            <strong>Reading π₁ from a polygon.</strong> A surface glued from a polygon is a graph (the glued edges and corners) with one disc (the inside of the polygon)
            attached along the boundary word. The fundamental group of a connected graph is free: choose a spanning tree, a set of edges joining all the vertices with no
            loops; each edge outside the tree gives a generator. Attaching a disc along a loop w makes w shrinkable, and by Seifert–van Kampen it adds exactly the relation w
            = 1. So π₁ = ⟨edge letters outside the tree | the boundary word⟩. For the torus this gives ⟨a, b | aba⁻¹b⁻¹⟩, which says ab = ba, so the group is ℤ²; for the
            projective plane ⟨a | a²⟩ = ℤ/2; for the sphere written aa⁻¹, the edge a joins two different corners, lies in the tree, and the group is trivial. The same
            recipe works in any dimension for spaces built from cells: generators from the edges, relations from the 2-cells, and higher cells change nothing.
          </p>
          <p>
            <strong>Simply connected.</strong> A path-connected space is <em>simply connected</em> if π₁ is trivial: every loop shrinks to a point. Among closed surfaces only
            the sphere is simply connected. The Poincaré conjecture asks whether the same is true one dimension up: is every closed, simply connected 3-manifold the
            3-sphere S³? That is the hypothesis Perelman’s proof starts from.
          </p>
          <p>
            <strong>Computing it.</strong> Given a presentation, Todd–Coxeter coset enumeration builds the group’s multiplication table one coset at a time, and finishes
            exactly when the group is finite. When it runs on and on, that alone proves nothing, so the demo also computes the abelianisation H₁ (make every pair of
            generators commute, then solve the integer linear algebra): H₁ is a quotient of π₁, so if H₁ contains ℤ, π₁ is infinite. In general there is no algorithm
            that decides from a presentation whether two words are equal, or even whether the group is trivial: the word problem was proved undecidable in the 1950s by
            Pyotr Novikov and, independently, William Boone. For a free group it is easy: reduce and compare, as the second demo does.
          </p>
          <p>
            <strong>Why not just H₁?</strong> H₁ is π₁ made commutative, and it is much easier to compute. Poincaré at first believed that a 3-manifold with the homology of
            S³ must be S³, and then found a counterexample: a space with trivial H₁ but a fundamental group of 120 elements, a group equal to its own commutator subgroup.
            That is why the conjecture is stated with π₁. See{' '}
            <Link href="/poincare-conjecture/poincares-homology-sphere" className={LINK}>
              Poincaré’s Homology Sphere
            </Link>
            , and see also{' '}
            <Link href="/poincare-conjecture/surfaces-classified" className={LINK}>
              Surfaces, Classified
            </Link>{' '}
            for the gluing words themselves,{' '}
            <Link href="/topology/fundamental-group" className={LINK}>
              The Fundamental Group
            </Link>{' '}
            in Topology, and the{' '}
            <Link href="/group-theory" className={LINK}>
              Group Theory
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>Loops at a base point, counted up to deformation and joined end to end, form the fundamental group π₁.</li>
          <li>Round one puncture π₁ = ℤ, measured by the winding number; on the torus it is ℤ², two windings that commute.</li>
          <li>Round two punctures π₁ is the free group on a and b: ab ≠ ba, and aba⁻¹b⁻¹ snags although it winds zero times round each hole.</li>
          <li>π₁ can be read off a gluing word and computed; simply connected means π₁ is trivial, the hypothesis of the Poincaré conjecture.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
