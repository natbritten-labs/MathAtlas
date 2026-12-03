import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GlueDodecahedron } from '@/components/Poincare/HomologySphere/GlueDodecahedron';
import { SameHomology } from '@/components/Poincare/HomologySphere/SameHomology';
import { FillS3 } from '@/components/Poincare/HomologySphere/FillS3';

export const metadata: Metadata = {
  title: 'Poincaré’s Homology Sphere | Poincaré Conjecture | MathAtlas',
  description:
    'Glue each face of a dodecahedron to the opposite face with a one-tenth turn and fly around inside the result. Compute its homology and its fundamental group of 120 elements by coset enumeration, and watch 120 dodecahedra fill the 3-sphere: Poincaré’s 1904 counterexample to his own first guess.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function PoincaresHomologySpherePage() {
  return (
    <PoincarePageLayout slug="poincares-homology-sphere">
      <PageHeader title="Poincaré’s Homology Sphere" theme="rose">
        <p>
          In 1900 Poincaré thought that counting holes, by homology, was enough to recognise the 3-sphere. Four years later he found a space that passes every homology
          test and still is not the sphere: a loop in it cannot be shrunk. Here it is built from a single dodecahedron, and its hidden group of 120 elements is computed in
          front of you.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Glue a dodecahedron"
          theme="rose"
          description={
            <p>
              Tap a face, or a letter below, to watch it slide across and turn a tenth of a turn onto the opposite face. Colour the edges or corners by what gets glued
              together, then switch to Fly inside and steer out through a face.
            </p>
          }
        />
        <GlueDodecahedron />
        <DeepDive title="Gluing a polyhedron into a 3-manifold" accentColor="rose">
          <p>
            <strong>Face pairings.</strong> Take a solid polyhedron and pair up its faces, choosing for each pair a map that carries one face onto the other. Gluing every
            pair turns the solid into a closed space with no boundary. Points inside the solid and inside a face are fine: half a ball on one side of a face is glued to
            half a ball on the other. The questions are at the edges and corners. Several edges become one, and the copies of the solid that meet round it have to fill
            out a whole neighbourhood; several corners become one point, and the little spheres round them have to fit together into a single sphere.
          </p>
          <p>
            <strong>The Euler characteristic test.</strong> After gluing, count V corners, E edges, F faces and C solid pieces. A classical theorem says the glued space is a 3-manifold exactly when V − E + F − C = 0. For the dodecahedron with a one-tenth twist, the 20 corners become 5
            points, the 30 edges become 10 edges, the 12 faces become 6, and there is one solid: 5 − 10 + 6 − 1 = 0. The same test works for the three-tenths twist (1 − 6
            + 6 − 1) and the half twist (10 − 15 + 6 − 1). Every closed 3-manifold has Euler characteristic zero, a consequence of Poincaré duality.
          </p>
          <p>
            <strong>Why the dodecahedron must be curved.</strong> With a one-tenth twist, each class of edges has three edges, so three corners of the dodecahedron meet
            round each glued edge and their angles must add up to 360°: 120° each. A flat regular dodecahedron has dihedral angle arccos(−1/√5) ≈ 116.57°, a little too
            small. Blow the dodecahedron up inside the curved space S³ and its angles grow; at the right size they are exactly 120°, and the glued space inherits a
            round, spherical geometry. With the three-tenths twist, five edges meet and each angle must be 72°, smaller than flat: that dodecahedron lives in hyperbolic
            space, and the result is the Seifert–Weber space.
          </p>
          <p>
            <strong>Reading off the group.</strong> Give each pair of faces a letter. A path inside the space that leaves through face a comes back in through face
            a⁻¹, so any loop spells a word in the six letters, as the flying demo shows. Going once round a glued edge passes through three faces and comes back where it
            started, so the word for that trip is the identity: one relation for each class of edges. That gives a presentation of π₁ with 6 generators and 10
            relations, and coset enumeration finds that it has exactly 120 elements, while its H₁ is 0.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Same homology, different group"
          theme="rose"
          description={
            <p>
              Compare the four spaces, then pick one and press Play to watch its coset table fill in until the order of the group appears. Type a group of your own below
              and see whether homology can see it.
            </p>
          }
        />
        <SameHomology />
        <DeepDive title="Homology is π₁ made commutative" accentColor="rose">
          <p>
            <strong>H₁ from π₁.</strong> The first homology group H₁ of a connected space is its fundamental group with the order of multiplication forgotten: H₁ ≅
            π₁/[π₁, π₁], where the commutator subgroup [π₁, π₁] is generated by all products aba⁻¹b⁻¹. In practice you take a presentation, write each relation as a row of
            exponent sums, and put the matrix in Smith normal form; the diagonal gives the summands ℤ and ℤ/n. For a closed, orientable 3-manifold, H₁ = 0 forces all of
            its homology to match that of S³ (H₂ = 0 by Poincaré duality, and H₃ = ℤ), so a space with H₁ = 0 is called a <em>homology sphere</em>.
          </p>
          <p>
            <strong>Perfect groups.</strong> A group that equals its own commutator subgroup is called perfect, and its abelianisation is trivial: homology cannot see
            it at all. The binary icosahedral group is perfect. Its presentation ⟨s, t | (st)² = s³ = t⁵⟩ already shows it: making the letters commute gives 2s + 2t =
            3s = 5t, whose only solution in any abelian group is s = t = 0. It has 120 elements: it is the group of unit quaternions that double-cover the 60 rotations of
            the icosahedron, and it is isomorphic to SL(2, 5), the 2 × 2 matrices of determinant 1 with entries in the integers modulo 5.
          </p>
          <p>
            <strong>Coset enumeration.</strong> The Todd–Coxeter algorithm (J. A. Todd and H. S. M. Coxeter, 1936) builds the table of how each generator moves the
            elements of a group about, inventing new rows as needed and merging rows that turn out to be equal. If the group is finite and the table closes up, the number
            of rows is its order. If the group is infinite the table grows for ever, and no general method can always tell an infinite group from a finite one that is
            merely large: whether a presentation defines the trivial group is undecidable in general. That is why the demo says “gave up” rather than “infinite”. The
            lens space L(5, 1) has π₁ = ℤ/5 and S² × S¹ has π₁ = ℤ; their homology differs from that of S³, so homology tells them apart from the sphere.
          </p>
          <p>
            See also{' '}
            <Link href="/algebraic-topology/homology" className={LINK}>
              Homology
            </Link>{' '}
            in the Algebraic Topology module and{' '}
            <Link href="/group-theory/subgroups-and-cosets" className={LINK}>
              Subgroups and Cosets
            </Link>{' '}
            in the Group Theory module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="120 dodecahedra fill S³"
          theme="rose"
          description={
            <p>
              Press Play to add shells of dodecahedra outwards from the one around 1 until all 120 fill S³. Tap a dot to pick a cell and read off its quaternion and its
              order in the group.
            </p>
          }
        />
        <FillS3 />
        <DeepDive title="Poincaré’s counterexample, and the shape of space" accentColor="rose">
          <p>
            <strong>S³ divided by 120.</strong> The 3-sphere is the set of unit quaternions, and the binary icosahedral group G is 120 of them. Every point of S³ is
            nearest to one of the 120, so S³ splits into 120 cells, one around each element; the cell around g is g times the cell around 1, and each is a spherical
            dodecahedron with 120° dihedral angles. This is the 120-cell, a regular polytope in four dimensions. Now identify points of S³ that differ by multiplying by
            an element of G. Each cell is identified with every other, so the quotient S³/G is one dodecahedron, with each face glued to the cell next door, which is the
            opposite face after a one-tenth turn. The loops that cannot be shrunk in S³/G are the paths in S³ from 1 to another element of G, which is why π₁(S³/G) ≅ G.
          </p>
          <p>
            <strong>Poincaré’s mistake and his correction.</strong> In 1900, in the second supplement to his <em>Analysis Situs</em>, Poincaré claimed that a closed
            3-manifold with the homology of the sphere must be the sphere. In the fifth supplement, the <em>Cinquième complément à l’Analysis Situs</em> of 1904, he
            built a counterexample from a Heegaard diagram of genus 2 (two handlebodies glued along their boundary), computed its fundamental group from the gluing, and
            showed that the group is not trivial even though the homology is that of S³. At the end of the same paper he asked the sharper question with the fundamental
            group in place of homology, which became the Poincaré conjecture. The description by a twisted dodecahedron came later, in the work of Seifert and Weber in
            the 1930s, who also found the three-tenths-twist space now named after them.
          </p>
          <p>
            <strong>A dodecahedral universe?</strong> In 2003 Jean-Pierre Luminet, Jeffrey Weeks and collaborators proposed in <em>Nature</em> that the universe itself
            might be the Poincaré dodecahedral space, a finite space comparable in size to the observable universe, to explain the unexpectedly weak large-angle
            fluctuations in the cosmic microwave background measured by the WMAP satellite. A space like this would leave a signature: pairs of matching circles in the
            microwave sky, where the sphere we can see overlaps its own copies. Later searches for those matched circles did not find them, and the model is not
            favoured today; it remains a striking example of a question about the shape of space that observations could, in principle, settle.
          </p>
          <p>
            Lens spaces, Heegaard splittings and more ways of building 3-manifolds are in{' '}
            <Link href="/poincare-conjecture/building-three-manifolds" className={LINK}>
              Building 3-Manifolds
            </Link>
            ; flying through the curved dodecahedral space from inside is in{' '}
            <Link href="/poincare-conjecture/the-eight-geometries" className={LINK}>
              The Eight Geometries
            </Link>
            . See also{' '}
            <Link href="/poincare-conjecture/the-three-sphere" className={LINK}>
              The 3-Sphere
            </Link>{' '}
            for stereographic projection.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>Gluing each face of a dodecahedron to the opposite face with a one-tenth turn gives a closed 3-manifold, Poincaré’s homology sphere.</li>
          <li>Its homology is exactly that of S³, but its fundamental group has 120 elements, so loops in it can snag.</li>
          <li>The group is perfect, so H₁ = 0: homology cannot see it, which is why the conjecture asks about π₁.</li>
          <li>It is S³ divided by the 120 quaternions of the binary icosahedral group, whose 120 dodecahedral cells tile S³.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
