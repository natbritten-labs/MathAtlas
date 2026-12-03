import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GlueASquare } from '@/components/Poincare/Surfaces/GlueASquare';
import { AnyWordAnySurface } from '@/components/Poincare/Surfaces/AnyWordAnySurface';
import { ReduceToNormalForm } from '@/components/Poincare/Surfaces/ReduceToNormalForm';

export const metadata: Metadata = {
  title: 'Surfaces, Classified | Poincaré Conjecture | MathAtlas',
  description:
    'Glue the edges of a square into a torus, a Klein bottle, a Möbius band and a sphere; type any gluing word and read off V − E + F, orientability and the surface; then watch the cut-and-paste proof reduce the word to its normal form, the complete list of closed surfaces.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SurfacesClassifiedPage() {
  return (
    <PoincarePageLayout slug="surfaces-classified">
      <PageHeader title="Surfaces, Classified" theme="rose">
        <p>
          Every closed surface can be made by gluing the edges of a polygon in pairs, and the gluing can be written as a word such as aba⁻¹b⁻¹, the torus. Two numbers
          read off the word, the Euler characteristic χ and whether the surface is orientable, say exactly which surface it is. That complete list, with the sphere as
          the only surface on which every loop shrinks, is what Poincaré hoped to find again one dimension up.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Glue a square"
          theme="rose"
          description={
            <p>
              Pick a gluing and press Play to watch the square close up, one pair of edges at a time. Then press Walk and see where the walker comes back when it walks
              off an edge, and whether its flag has swapped sides.
            </p>
          }
        />
        <GlueASquare />
        <DeepDive title="Gluing words, and why every surface has one" accentColor="rose">
          <p>
            <strong>Surfaces.</strong> A surface is a space that looks like a piece of the plane near each of its points; it is closed if it is finite in extent and has
            no edge, like a sphere or the surface of a doughnut, and unlike a disc or the whole plane. Two surfaces count as the same (homeomorphic) if one can be
            deformed into the other, stretching but not tearing, with points that start close staying close.
          </p>
          <p>
            <strong>Gluing words.</strong> Label the edges of a polygon with letters, each letter on exactly two edges, and give each edge an arrow. Gluing every pair so
            that the arrows match gives a closed surface: points inside an edge get a neighbourhood from the two half-discs on either side, and the corners glue up
            into points with a neighbourhood made of wedges. Reading round the boundary and writing x for an edge whose arrow follows the reading direction and x⁻¹ for
            one against it records the surface as a word. The square gives the four classic examples above: aba⁻¹b⁻¹ the torus, abab⁻¹ the Klein bottle, abab the
            projective plane, and abb⁻¹a⁻¹ the sphere.
          </p>
          <p>
            <strong>Every closed surface has a word.</strong> Tibor Radó proved in 1925 that every surface can be triangulated: cut into finitely many triangles, any two
            meeting along a whole edge, at a single corner, or not at all. Lay the triangles of a closed surface out in the plane one at a time, each glued to an earlier
            one along an edge; the result is a single polygon, and the edges still left unglued come in pairs, which is exactly a gluing word. So nothing is lost by
            studying words.
          </p>
          <p>
            <strong>Mirrors.</strong> Walking off edge x and back in through its partner, a walker keeps its handedness when the two copies of x point opposite ways
            round the boundary (x … x⁻¹), and comes back mirrored when they point the same way (x … x). A surface on which some walk returns mirrored is called
            non-orientable; the Möbius band is the smallest picture of this, and every non-orientable surface contains one. In ordinary three-dimensional space a closed
            non-orientable surface cannot sit without passing through itself, which is why the Klein bottle above crosses itself and the projective plane stops at the
            Möbius band.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Any word, any surface"
          theme="rose"
          description={
            <p>
              Type a gluing word, tap letters, or try a preset. Watch how the corners colour themselves by the point they become, and how χ = V − E + F and orientability
              pick out the surface.
            </p>
          }
        />
        <AnyWordAnySurface />
        <DeepDive title="The classification theorem" accentColor="rose">
          <p>
            <strong>Euler characteristic.</strong> Glue a polygon up and count V (the corners, counting corners glued together once), E (the edges, half the number of
            letters) and F = 1. The number χ = V − E + F does not depend on how the surface was cut up: any two triangulations of a surface have a common refinement, and
            adding a corner on an edge or an edge across a face leaves V − E + F unchanged. For the sphere χ = 2, which is Euler’s polyhedron formula, published in 1758:
            a cube has 8 − 12 + 6 = 2, and so does every convex polyhedron.
          </p>
          <p>
            <strong>Theorem (classification of closed surfaces).</strong> Every closed surface is homeomorphic to exactly one of: the sphere; a connected sum of g ≥ 1
            tori (a surface with g handles); or a connected sum of k ≥ 1 projective planes (a surface with k cross-caps). The orientable ones have χ = 2 − 2g and the
            others χ = 2 − k, so χ and orientability together decide which surface it is. Here a connected sum S # T removes a small disc from each and joins the two
            circles; on words it writes one word after the other with fresh letters, and it gives χ(S # T) = χ(S) + χ(T) − 2, since the joined discs take one face
            away from each and the shared circle adds as many corners as edges.
          </p>
          <p>
            <strong>Homology tells them apart too.</strong> The first homology group H₁ in the readouts is the fundamental group with its letters allowed to commute. It
            is ℤ<sup>2g</sup> for g handles and ℤ<sup>k−1</sup> ⊕ ℤ/2 for k cross-caps, so different surfaces on the list really are different. See also{' '}
            <Link href="/topology/surfaces" className={LINK}>
              Surfaces
            </Link>{' '}
            in the Topology module.
          </p>
          <p>
            <strong>History.</strong> August Möbius and Camille Jordan classified the orientable closed surfaces in the 1860s, by arguments that took for granted
            facts nobody yet knew how to prove, such as that every surface can be cut into triangles. Max Dehn and Poul Heegaard gave a proof by cutting and pasting
            polygons in an encyclopaedia article of 1907, and Henry Brahana’s paper of 1921 is often cited for the first complete combinatorial proof. With Radó’s 1925
            theorem the classification of all closed surfaces was finished.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reduce to normal form"
          theme="rose"
          description={
            <p>
              Press Play or Step to run the cut-and-paste proof on your word: each move cuts the polygon along a dashed line and glues the pieces back another way. The
              word changes at every step, but χ and orientability never do.
            </p>
          }
        />
        <ReduceToNormalForm />
        <DeepDive title="The proof, and the two-dimensional Poincaré question" accentColor="rose">
          <p>
            <strong>The cut-and-paste proof.</strong> Cutting a polygon along a diagonal and gluing the two pieces back along another pair of edges changes the word but
            not the surface. The proof uses this to tidy any word in stages. First, an adjacent pair xx⁻¹ simply zips shut, so it can be cancelled. Second, cutting off
            the triangle at a corner and regluing it elsewhere removes one corner of a given point at a time, until all corners are a single point (V = 1). Third, two
            edges xx pointing the same way can be brought together, making a cross-cap. Fourth, with one corner left, any letter a with a⁻¹ elsewhere is interleaved
            with another letter b as a … b … a⁻¹ … b⁻¹ (otherwise the corners between a and a⁻¹ could not meet those outside), and two cuts gather them into a handle
            cdc⁻¹d⁻¹. Finally, a handle next to a cross-cap can be traded for two more cross-caps (torus # projective plane is three projective planes, a fact known as
            Dyck’s theorem), so a word never needs both kinds. What is left is a normal form.
          </p>
          <p>
            <strong>Why the moves are safe.</strong> Each cut adds a new pair of edges and each regluing removes one, so the number of edges stays the same and so does
            V, apart from the cancellations, which remove one edge and one corner together. That is why χ and orientability stay fixed in the readouts: they are
            properties of the surface, not of the word.
          </p>
          <p>
            <strong>The two-dimensional Poincaré question.</strong> The fundamental group π₁ of a glued polygon with one corner has a generator for each letter and the
            word itself as its one relation. For a handle that relation is a commutator, and for a cross-cap it is a square, so every surface on the list except the
            sphere has a loop that cannot shrink: its H₁ is not zero. The only closed surface with trivial π₁ is the sphere, with χ = 2. Poincaré asked whether the same
            is true one dimension up: is every closed three-dimensional space on which every loop shrinks the 3-sphere S³? The surfaces made it look as if a similar
            neat list of three-dimensional spaces might exist. It turned out to be far richer, as{' '}
            <Link href="/poincare-conjecture/building-three-manifolds" className={LINK}>
              Building 3-Manifolds
            </Link>{' '}
            and{' '}
            <Link href="/poincare-conjecture/the-eight-geometries" className={LINK}>
              The Eight Geometries
            </Link>{' '}
            show. See also{' '}
            <Link href="/poincare-conjecture/the-fundamental-group" className={LINK}>
              The Fundamental Group
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>Every closed surface is a polygon with its edges glued in pairs, recorded as a word such as aba⁻¹b⁻¹.</li>
          <li>Two copies of a letter pointing the same way round make the surface non-orientable: a walker comes back mirrored.</li>
          <li>Every closed surface is a sphere, g handles or k cross-caps, and χ = V − E + F with orientability says which.</li>
          <li>The sphere is the only closed surface on which every loop shrinks, the two-dimensional answer to Poincaré’s question.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
