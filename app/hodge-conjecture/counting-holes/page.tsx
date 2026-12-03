import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LoopsThatWillNotShrink } from '@/components/Hodge/Holes/LoopsThatWillNotShrink';
import { EulersCount } from '@/components/Hodge/Holes/EulersCount';
import { AddingLoops } from '@/components/Hodge/Holes/AddingLoops';

export const metadata: Metadata = {
  title: 'Counting Holes | Hodge Conjecture | MathAtlas',
  description:
    'A surface with g holes carries exactly 2g independent loops that cannot be shrunk away. Draw loops on doughnuts and pretzels and read off their classes, watch a computer find 2g loops by growing two trees, and add loops on a flat torus.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function CountingHolesPage() {
  return (
    <HodgePageLayout slug="counting-holes">
      <PageHeader title="Counting Holes" theme="cyan">
        <p>
          The holes of a shape are detected by loops that cannot be shrunk to a point without leaving the surface. On a surface
          with g holes there are exactly 2g independent such loops, and every other loop is a combination of them. This count is
          the first ingredient of the Hodge conjecture.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Loops That Will Not Shrink"
          theme="cyan"
          description={
            <p>
              Click points on a surface to draw a loop and read its class: how many times it goes round each tube and each hole.
              Then try the loop that separates two holes, which cannot be shrunk to a point yet has class 0.
            </p>
          }
        />
        <LoopsThatWillNotShrink />
        <DeepDive title="Loops up to deformation, and up to boundaries" accentColor="cyan">
          <p>
            <strong>Classes of loops.</strong> Two loops are in the same homology class when one can be deformed into the other,
            or more generally when together (one of them reversed) they make up the boundary of a piece of the surface. Loops can
            be added by going round one and then the other, so the classes form a group, the first homology group H
            <sub>1</sub>. For the closed surface with g holes it is ℤ<sup>2g</sup>: every loop has a class n<sub>1</sub>a
            <sub>1</sub> + m<sub>1</sub>b<sub>1</sub> + … + n<sub>g</sub>a<sub>g</sub> + m<sub>g</sub>b<sub>g</sub> with whole
            numbers n<sub>i</sub>, m<sub>i</sub>, and these 2g loops are independent. Its rank, 2g, is the first Betti number b
            <sub>1</sub>.
          </p>
          <p>
            <strong>The standard basis.</strong> The loops a<sub>i</sub> (round the tube of the i-th ring) and b<sub>i</sub>{' '}
            (round the i-th hole) meet in a pattern that is the same for every g: a<sub>i</sub> crosses b<sub>i</sub> once and
            misses everything else. Counted with signs, a<sub>i</sub>·b<sub>j</sub> = δ<sub>ij</sub> (1 if i = j, 0 otherwise)
            and a<sub>i</sub>·a<sub>j</sub> = b<sub>i</sub>·b<sub>j</sub> = 0. The third demo computes these signed counts on a
            torus.
          </p>
          <p>
            <strong>Homotopy is finer than homology.</strong> The waist between two holes cuts the surface into two pieces, each a
            torus with a disc removed, and it is the edge of either piece. So its class is 0. But it cannot be shrunk to a point:
            deforming loops without cutting keeps more information (the fundamental group, which for g ≥ 2 is not even
            commutative). The Hodge conjecture, like the integrals of the next lesson, sees only classes.
          </p>
          <p>
            <strong>History.</strong> Henri Poincaré introduced homology and the Betti numbers in “Analysis Situs” (1895), naming
            the numbers after Enrico Betti. The demo finds classes with
            integrals of flows rather than by cutting and gluing; why that works is the subject of{' '}
            <Link href="/hodge-conjecture/integrals-that-see-holes" className={LINK}>
              Integrals That See Holes
            </Link>
            . See also:{' '}
            <Link href="/algebraic-topology/homology" className={LINK}>
              Homology
            </Link>{' '}
            in the Algebraic Topology module, for homology of any complex built from triangles.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Euler’s Count"
          theme="cyan"
          description={
            <p>
              Choose the number of holes and the fineness of the mesh, then press Play to grow two trees on it. The edges left over
              always number 2g, the same answer Euler’s V − E + F gives, however V, E and F change.
            </p>
          }
        />
        <EulersCount />
        <DeepDive title="Euler’s formula, and why the trees leave 2g edges" accentColor="cyan">
          <p>
            <strong>Euler and L’Huilier.</strong> Leonhard Euler stated in the 1750s that a polyhedron with V corners, E edges and F
            faces has V − E + F = 2. In 1813 Simon L’Huilier noticed that polyhedra with tunnels through them break the rule, and
            that the corrected formula is V − E + F = 2 − 2g for a surface with g holes. The number V − E + F, the Euler
            characteristic, does not depend on how the surface is cut into triangles, which is why the counts in the demo stay put
            while the mesh is refined.
          </p>
          <p>
            <strong>Tree and cotree.</strong> A tree through all V vertices has V − 1 edges and no loops; shrinking it to a point
            loses nothing. A tree through all F faces, crossing only edges the first tree missed, has F − 1 edges; gluing the
            triangles along those edges builds one disc, a polygon. What is left is the polygon’s boundary with its edges glued in
            pairs and all its corners pulled to the single point the vertex tree became: a bouquet of circles joined at one point.
            Counting edges, E − (V − 1) − (F − 1) = 2 − (V − E + F) = 2g circles, one loop for each leftover edge.
          </p>
          <p>
            <strong>One polygon per surface.</strong> Every closed orientable surface is one polygon with its edges glued in pairs,
            and it can be brought to the standard form beside the surface: 4g edges read a<sub>1</sub>b<sub>1</sub>a<sub>1</sub>
            <sup>−1</sup>b<sub>1</sub><sup>−1</sup> … a<sub>g</sub>b<sub>g</sub>a<sub>g</sub><sup>−1</sup>b<sub>g</sub>
            <sup>−1</sup> (and a a<sup>−1</sup> for the sphere). This is the classification of closed orientable surfaces: two of
            them are the same, up to stretching, exactly when they have the same genus.
          </p>
          <p>
            <strong>A count that comes back.</strong> The colours are chosen for a reason. The split E = (V − 1) + (F − 1) + 2g is
            the same count as the split of a flow on the mesh into a gradient part (one number per vertex, less a constant), a
            rotation part (one number per face, less one) and a harmonic part of dimension 2g, which{' '}
            <Link href="/hodge-conjecture/splitting-a-flow" className={LINK}>
              Splitting a Flow in Three
            </Link>{' '}
            computes. See also:{' '}
            <Link href="/algebraic-topology/building-spaces" className={LINK}>
              Building Spaces
            </Link>{' '}
            in the Algebraic Topology module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Adding Loops"
          theme="cyan"
          description={
            <p>
              Set the classes of two straight loops on a flat torus and compare the crossings counted on the picture with the
              formula. Bend the second loop to add crossings, then press Play to join the two loops and straighten them into their sum.
            </p>
          }
        />
        <AddingLoops />
        <DeepDive title="Classes add like vectors, and cross like a determinant" accentColor="cyan">
          <p>
            <strong>The lattice of loops.</strong> On the torus, a loop that goes m times across and n times up has class (m, n),
            and going round one loop and then another adds their classes. So the classes of loops on a torus are the lattice ℤ²,
            and the straight loop of class (m, n) is the one that crosses the square in the direction (m, n). A class (m, n) with a
            common factor k is k times a primitive class, and its straight loop is a simple loop traversed k times.
          </p>
          <p>
            <strong>The intersection number.</strong> Two straight loops of classes (m<sub>1</sub>, n<sub>1</sub>) and (m
            <sub>2</sub>, n<sub>2</sub>) cross exactly |m<sub>1</sub>n<sub>2</sub> − m<sub>2</sub>n<sub>1</sub>| times, the area of
            the parallelogram they span, and always in the same direction. Counted with signs, the number m<sub>1</sub>n
            <sub>2</sub> − m<sub>2</sub>n<sub>1</sub> does not change when either loop is deformed: a bend can only create or
            remove crossings in pairs of opposite sign. So it is a function of the classes, bilinear and antisymmetric.
          </p>
          <p>
            <strong>On any surface.</strong> On the surface with g holes the same signed count gives a pairing on ℤ<sup>2g</sup>{' '}
            with a<sub>i</sub>·b<sub>i</sub> = 1, b<sub>i</sub>·a<sub>i</sub> = −1 and every other pair of basis loops 0: a
            symplectic form. It returns in{' '}
            <Link href="/hodge-conjecture/integrals-that-see-holes" className={LINK}>
              Integrals That See Holes
            </Link>{' '}
            as Riemann’s bilinear relation, which writes the integral of a product of two flows as a sum of products of their
            periods round a<sub>i</sub> and b<sub>i</sub>, and in{' '}
            <Link href="/hodge-conjecture/why-integers-fail" className={LINK}>
              Why Integers Are Not Enough
            </Link>
            , where whole-number classes behave differently from fractional ones.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>A loop’s class records how it winds round the holes; loops that bound a piece of the surface have class 0.</li>
          <li>A closed surface with g holes has exactly 2g independent loop classes, a₁, b₁, …, a<sub>g</sub>, b<sub>g</sub>.</li>
          <li>Euler’s V − E + F = 2 − 2g and the 2g edges a tree and a cotree leave over give the same count on every mesh.</li>
          <li>Classes add like vectors, and two classes cross m₁n₂ − m₂n₁ times counted with sign, however the loops are bent.</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
