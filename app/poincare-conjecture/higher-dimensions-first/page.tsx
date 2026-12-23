import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { KnotUndone } from '@/components/Poincare/HigherDimensions/KnotUndone';
import { WhitneyTrick } from '@/components/Poincare/HigherDimensions/WhitneyTrick';
import { CuttingIntoHandles } from '@/components/Poincare/HigherDimensions/CuttingIntoHandles';

export const metadata: Metadata = {
  title: 'Higher Dimensions First | Poincaré Conjecture | MathAtlas',
  description:
    'Undo a trefoil by lifting one strand into the fourth dimension, push a sheet across a Whitney disc and watch the trick fail when the disc is pierced, and cut surfaces into handles with a height function. Why the Poincaré conjecture fell in dimensions five and up in 1961 and in dimension four in 1982, long before dimension three.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function HigherDimensionsFirstPage() {
  return (
    <PoincarePageLayout slug="higher-dimensions-first">
      <PageHeader title="Higher Dimensions First" theme="rose">
        <p>
          The question makes sense in every dimension: is a space that looks like a sphere to every loop and every map really a sphere? Strangely, the high dimensions
          were settled first, five and up in 1961 and four in 1982, while dimension three waited for Perelman. The reason is room: with more dimensions there is space to
          move things out of each other’s way.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A knot comes undone in 4D"
          theme="rose"
          description={
            <p>
              Pick a crossing and press Play: one strand lifts into the fourth direction (it turns orange), passes straight through the other strand and comes back down.
              Watch the distance in ℝ⁴ stay well above zero while the ℝ³ picture shows the strands passing through each other.
            </p>
          }
        />
        <KnotUndone />
        <DeepDive title="Knots, dimensions and homotopy spheres" accentColor="rose">
          <p>
            <strong>Why circles cannot knot in ℝ⁴.</strong> Two curves in ℝ³ meet only by accident, but a curve moving through time sweeps out a surface, and a surface and
            a curve in ℝ³ meet in points that you cannot avoid: that is why one strand of a knot gets in the way of another. In ℝ⁴ a moving curve still sweeps out only a
            surface, and a surface and a curve in four dimensions miss each other unless you aim them (2 + 1 &lt; 4). So almost any way of moving a knotted circle avoids
            collisions, and every circle in ℝ⁴ can be pulled round into a round one. The demo shows one crossing change, done by lifting a strand to w = 1.5, sliding it
            past and lowering it. Knotting moves up with the dimension: 2-spheres can be knotted in ℝ⁴, as Emil Artin showed in 1925 by spinning a knotted arc round a
            plane.
          </p>
          <p>
            <strong>Telling knots apart.</strong> A Fox 3-colouring paints each arc of a knot diagram with one of three colours so that at every crossing the three arcs
            are all the same colour or all different. Sliding the knot about changes the diagram but not the number of colourings, so it is an invariant. The unknot has
            only the three one-colour colourings, the trefoil has 9, so the trefoil is really knotted. The figure eight has 3, but its determinant (built from the same
            equations) is 5 rather than 1. After one crossing change both knots become the unknot: 3 colourings and determinant 1.
          </p>
          <p>
            <strong>The generalised conjecture.</strong> In dimension n the statement is: a closed n-manifold that is homotopy equivalent to the n-sphere (a{' '}
            <em>homotopy sphere</em>) is the n-sphere. In dimension three, being closed and simply connected already forces homotopy equivalence to S³, so this is
            Poincaré’s question. There are three versions, depending on what “is” means: homeomorphic (the topological version), piecewise-linearly equivalent (PL), or
            diffeomorphic (smooth). They can differ. John Milnor found in 1956 that there are spheres in dimension 7 that are homeomorphic but not diffeomorphic to S⁷,
            exotic spheres; see{' '}
            <Link href="/poincare-conjecture/what-remains" className={LINK}>
              What Remains
            </Link>
            .
          </p>
          <p>
            See also{' '}
            <ModuleLink href="/knot-theory/colourings" className={LINK}>
              Colourings
            </ModuleLink>{' '}
            in the Knot Theory module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Whitney trick"
          theme="rose"
          description={
            <p>
              Press Play to push sheet B across the shaded disc and watch both intersection points vanish together. Then switch to a pierced disc, where another part of A
              runs through it, and push again.
            </p>
          }
        />
        <WhitneyTrick />
        <DeepDive title="Smale, Freedman, and the room to cancel" accentColor="rose">
          <p>
            <strong>The trick.</strong> Two surfaces in a 4-manifold, or more generally a p- and a q-dimensional piece in a (p + q)-dimensional manifold, meet in isolated
            points, each with a sign. The algebraic count, the sum of the signs, does not change when the pieces are moved; the geometric count, the number of points, can.
            Hassler Whitney showed in 1944 how to remove a + and − pair: join them by an arc in each piece, fill the loop that the two arcs make with a disc, and push one
            piece across the disc. The catch is the disc itself. It is 2-dimensional, so in a manifold of dimension 5 or more it can be moved off everything else and off
            itself (2 + 2 &lt; 5). In dimension 4 a disc and a surface generically meet in points (2 + 2 = 4), and pushing across a pierced disc only trades the old pair for
            a new one, as the second mode shows.
          </p>
          <p>
            <strong>Dimensions five and up, 1961.</strong> Stephen Smale proved the generalised Poincaré conjecture for n ≥ 5 in 1961. He cut the manifold into handles
            and used the Whitney trick to arrange that the handles cancel in pairs, until all that was left was a ball and a cap: a sphere. Soon afterwards he proved the
            h-cobordism theorem, which packages the same method and became a basic tool of high-dimensional topology. Smale received the Fields Medal in 1966. John
            Stallings (for n ≥ 7) and Christopher Zeeman (who extended that approach to dimensions 5 and 6) gave other proofs at about the same time.
          </p>
          <p>
            <strong>Dimension four, 1982.</strong> In dimension 4 the Whitney trick fails, and the topological version of the conjecture held out for another twenty years.
            Michael Freedman proved it in 1982 by building the missing discs from an infinite construction, Casson handles, named after Andrew Casson, who introduced them:
            a tower of kinked discs, each stage patching the problems of the last, which Freedman showed is, topologically, an ordinary open handle. The result is topological
            only, and Freedman received the Fields Medal in 1986. Whether every smooth homotopy 4-sphere is the standard smooth S⁴ is the smooth
            4-dimensional Poincaré conjecture. Lean proofs posted in December 2026, not yet refereed, say that it is false; see{' '}
            <Link href="/poincare-conjecture/what-remains" className={LINK}>
              What Remains
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Cutting a manifold into handles"
          theme="rose"
          description={
            <p>
              Slide the cutting height up the torus, or press Play, and watch a disc, two bands and a cap appear as the slice passes each level point. Try the sphere and
              the two-holed surface and compare the final count.
            </p>
          }
        />
        <CuttingIntoHandles />
        <DeepDive title="Morse theory, handles, and why three and four are special" accentColor="rose">
          <p>
            <strong>Height functions.</strong> Stand a surface on end and look at its height. At most points the surface slopes; at a few, the critical points, it is level.
            Near a critical point the height looks like x² + y² (a minimum, index 0), x² − y² (a saddle, index 1) or −x² − y² (a maximum, index 2). Marston Morse
            developed this theory in the 1920s and 1930s. Its first lesson is that the shape changes only at critical points: between them, the slices just slide along.
            Passing a critical point of index i glues on an i-handle, and counting critical points with signs gives the Euler characteristic, Σ(−1)<sup>i</sup>c
            <sub>i</sub> = χ, where c<sub>i</sub> is the number of critical points of index i. For the torus, 1 − 2 + 1 = 0; for the sphere, 1 + 1 = 2; for the two-holed
            surface, 1 − 4 + 1 = −2.
          </p>
          <p>
            <strong>Handles in every dimension.</strong> The same works for an n-manifold: a height function cuts it into handles, an i-handle being a ball of dimension i
            thickened out to dimension n. An i-handle and an (i + 1)-handle cancel when the attaching sphere of one meets the belt sphere of the other in exactly one point.
            Making “exactly one” true where the algebra only promises “one, counted with signs” is the job of the Whitney trick. Smale’s proof cancels handles this way,
            in pairs, until a homotopy sphere is reduced to one 0-handle and one n-handle: two balls glued along their boundary, which is the sphere.
          </p>
          <p>
            <strong>Why three and four are hard.</strong> In dimensions three and four the discs that the Whitney trick needs cannot be pushed out of the way, so handles
            cannot be cancelled at will. Yet these dimensions also have too much room for the methods that work for surfaces, where every closed surface can be listed by
            its genus. Dimension four was settled topologically by Freedman’s infinite constructions. Dimension three needed a different idea altogether: not cutting and
            rearranging, but letting the geometry of the space flow, which is the story of the rest of this module. See also{' '}
            <Link href="/algebraic-topology/higher-homotopy" className={LINK}>
              Higher Homotopy
            </Link>{' '}
            in the Algebraic Topology module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>The conjecture makes sense in every dimension: a homotopy n-sphere should be the n-sphere.</li>
          <li>In ℝ⁴ a strand can pass another through the fourth direction, so no circle stays knotted.</li>
          <li>The Whitney trick cancels intersection points in pairs, and works when there are at least five dimensions.</li>
          <li>Smale (1961, n ≥ 5) and Freedman (1982, n = 4) found the room they needed; dimension three needed Perelman.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
