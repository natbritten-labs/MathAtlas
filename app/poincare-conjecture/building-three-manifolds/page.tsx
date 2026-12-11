import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ThreeTorusRoom } from '@/components/Poincare/Building/ThreeTorusRoom';
import { GlueSolidTori } from '@/components/Poincare/Building/GlueSolidTori';
import { KnotSurgery } from '@/components/Poincare/Building/KnotSurgery';

export const metadata: Metadata = {
  title: 'Building 3-Manifolds | Poincaré Conjecture | MathAtlas',
  description:
    'Fly a ship through the 3-torus, a cube room with opposite faces glued. Glue two solid tori into S³, S² × S¹ and the lens spaces, and compare lens spaces that homology cannot tell apart. Then drill out a knot and glue it back with a twist: +1 surgery on the right-handed trefoil gives Poincaré’s homology sphere.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function BuildingThreeManifoldsPage() {
  return (
    <PoincarePageLayout slug="building-three-manifolds">
      <PageHeader title="Building 3-Manifolds" theme="rose">
        <p>
          Surfaces are made by gluing the edges of polygons. Closed 3-manifolds are made the same way, one dimension up: glue the faces of a cube, glue two solid
          doughnuts along their surfaces, or cut a knot out of space and sew it back in with a twist. Every closed orientable 3-manifold can be built by each of the last two recipes.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Inside the 3-torus"
          theme="rose"
          description={
            <p>
              Press Play and steer with the sliders: the ship leaves through one wall and comes straight back in through the opposite one. Switch to the ship’s view to
              see the copies of the room in every direction, then glue the ceiling with a half turn and watch the copies alternate.
            </p>
          }
        />
        <ThreeTorusRoom />
        <DeepDive title="The 3-torus and the flat 3-manifolds" accentColor="rose">
          <p>
            <strong>The 3-torus.</strong> Glue each face of a cube to the opposite face, straight across. The result, written T³ = S¹ × S¹ × S¹, is a closed
            3-manifold. Around each glued edge four corners of the cube meet, each with a right angle, making 360°; around the single glued corner all eight corners of
            the cube fit together into a whole ball. So nothing is bent anywhere: the 3-torus is <em>flat</em>, and someone living in it would find ordinary Euclidean
            geometry in every small region. Unwrapped, it is ordinary space ℝ³ divided by the translations by whole multiples of the side lengths, which is why the
            view from inside is a lattice of copies. A loop that crosses the walls i, j and k times cannot be shrunk unless i = j = k = 0, and π₁(T³) ≅ ℤ³.
          </p>
          <p>
            <strong>Other flat rooms.</strong> Gluing the floor to the ceiling with a half turn gives a different flat 3-manifold. The half turn still makes the angles
            fit, but now the copies of the room in alternate layers are turned round. Its fundamental group is not commutative: going up through the ceiling turns the
            two sideways directions round, so the relations are c a c⁻¹ = a⁻¹ and c b c⁻¹ = b⁻¹, and its homology is H₁ = ℤ ⊕ ℤ/2 ⊕ ℤ/2 rather than ℤ³. By
            Bieberbach’s theorems every closed flat manifold is covered by a flat torus, and there are only finitely many in each dimension. In dimension three there
            are ten, six of them orientable; the 3-torus and the half-turn space are two of the six.
          </p>
          <p>
            <strong>The shape of the universe.</strong> General relativity says how space curves locally, not what its global shape is. A flat universe could be all of
            ℝ³, or it could be a 3-torus, finite in volume with no edge. If it were a 3-torus smaller than the region we can see, light would have had time to go round,
            and we would see copies of the same galaxies, and matching patterns in the cosmic microwave background, in opposite directions. Searches have found no such
            patterns so far, so if space is a 3-torus it must be at least comparable in size to the observable universe.
          </p>
          <p>
            See also{' '}
            <Link href="/poincare-conjecture/manifolds" className={LINK}>
              Manifolds
            </Link>
            , for walking in the two-dimensional flat torus, and{' '}
            <Link href="/poincare-conjecture/the-eight-geometries" className={LINK}>
              The Eight Geometries
            </Link>
            , for curved rooms.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Glue two solid tori"
          theme="rose"
          description={
            <p>
              Choose where the second doughnut’s meridian lands on the first: p times the long way and q times round the tube. Press Play to trace the curve, and read off
              the space you have built. In the second tab, compare two lens spaces: start with L(7, 1) and L(7, 2).
            </p>
          }
        />
        <GlueSolidTori />
        <DeepDive title="Heegaard splittings and lens spaces" accentColor="rose">
          <p>
            <strong>Heegaard splittings.</strong> A handlebody of genus g is a solid ball with g solid handles attached: a ball for g = 0, a solid torus for g = 1. In
            his 1898 thesis Poul Heegaard showed that every closed orientable 3-manifold splits into two handlebodies of the same genus glued along their boundary
            surfaces. The proof idea: triangulate the manifold and thicken its vertices and edges. That thickened 1-skeleton is a handlebody, and what is left, a
            thickening of the dual 1-skeleton, is a handlebody too. A splitting of genus 0 is two balls glued along a sphere, which is always S³. Genus 1 gives two solid
            tori, and this demo shows every way of gluing them.
          </p>
          <p>
            <strong>Lens spaces.</strong> Let V₁ be a solid torus, with longitude λ running once the long way round its boundary and meridian μ bounding a disc inside
            it. Glue a second solid torus V₂ so that its meridian disc has its rim on the curve p λ + q μ, which is a simple closed curve exactly when p and q have no
            common factor. The result is the lens space L(p, q). Gluing V₂ adds one relation to π₁(V₁) = ℤ, which is generated by the core: the core taken p times
            becomes trivial, so π₁ = ℤ/p. The curve λ (p = 1) gives S³, which is how the 3-sphere splits into two solid tori, and the curve μ (p = 0) gives S² × S¹. Lens
            spaces were introduced by Heinrich Tietze in 1908.
          </p>
          <p>
            <strong>Classification.</strong> In 1935 Kurt Reidemeister proved that L(p, q) and L(p, q′) are homeomorphic exactly when q′ ≡ ±q or q′ ≡ ±q⁻¹ (mod p),
            using a new invariant now called Reidemeister torsion. They are homotopy equivalent, which means they cannot be told apart by any homotopy invariant such
            as π₁ or homology, exactly when q q′ ≡ ±n² (mod p) for some n. L(7, 1) and L(7, 2) are the first pair that is homotopy equivalent but not homeomorphic,
            since 1 · 2 ≡ 3² (mod 7) while 2 is not ±1. Lens spaces were the first examples showing that homotopy equivalence does not imply homeomorphism for closed
            3-manifolds. The Poincaré conjecture is the claim that this cannot happen for the sphere: a closed 3-manifold that is homotopy equivalent to S³ is S³.
          </p>
          <p>
            See also{' '}
            <Link href="/poincare-conjecture/the-three-sphere" className={LINK}>
              The 3-Sphere
            </Link>
            , where S³ is split into two solid tori in four-dimensional space.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Surgery on a knot"
          theme="rose"
          description={
            <p>
              Pick a knot and a surgery coefficient p/q, then press Play to drill the knot out and glue a solid torus back in along the green curve. Try +1 and −1 on the
              right-handed trefoil: both give homology spheres, but only one has a finite group.
            </p>
          }
        />
        <KnotSurgery />
        <DeepDive title="Dehn surgery and the Lickorish–Wallace theorem" accentColor="rose">
          <p>
            <strong>Dehn surgery.</strong> Remove a thin open tube around a knot K in S³. What is left is a 3-manifold whose boundary is a torus, carrying two natural
            curves: the meridian μ, which bounds a disc in the tube, and the longitude λ, which runs along the knot and has linking number 0 with it. Glue in a new
            solid torus so that its meridian disc is glued to p μ + q λ. This is p/q surgery on K. Max Dehn introduced it in 1910 and used it to build homology spheres.
            Since μ generates H₁ of the knot complement and λ is zero there, the result always has H₁ = ℤ/|p|; p = ±1 gives a homology sphere for every knot, and p/q
            surgery on the unknot gives the lens space L(p, q).
          </p>
          <p>
            <strong>The trefoil.</strong> The complement of the trefoil has π₁ = ⟨x, y | x² = y³⟩. The meridian is μ = x y⁻¹, and for the right-handed trefoil the
            longitude is λ = x² μ⁻⁶, because a curve parallel to the knot on the torus it lies on links the knot six times. The demo adds the relation μ<sup>p</sup> λ<sup>q</sup> = 1 and
            runs coset enumeration. For +1 surgery on the right-handed trefoil it finds 120 elements: this is Poincaré’s homology sphere again. For −1 surgery the
            enumeration gives up; the result is the Brieskorn sphere Σ(2, 3, 7), whose fundamental group is infinite. Surgery with coefficient 6 ± 1, that is +5 or +7,
            gives lens spaces, as Louise Moser showed in 1971 for torus knots in general.
          </p>
          <p>
            <strong>Every 3-manifold, from surgery.</strong> W. B. R. Lickorish (1962) and Andrew Wallace (1960) proved that every closed orientable 3-manifold is the
            result of surgery on some link in S³, with integer coefficients (Lickorish showed ±1 coefficients on unknotted pieces suffice). Lickorish’s proof writes the
            gluing map of a Heegaard splitting as a product of twists along curves, and each twist becomes a surgery. Different links can give the same manifold; Robion
            Kirby showed in 1978 that two kinds of move are enough to pass between any two surgery descriptions of the same manifold.
          </p>
          <p>
            <strong>Why no simple list.</strong> Closed surfaces are classified by two pieces of data, orientability and genus. Surgery shows why nothing like that can
            work in dimension three: every knot, every link and every coefficient gives a 3-manifold, and they are endlessly varied. Thurston showed that for a hyperbolic knot,
            such as the figure-eight knot, all but finitely many surgeries give hyperbolic manifolds. Telling these spaces apart, and recognising S³ among them, is what geometrisation and Perelman’s proof
            eventually made possible. See also{' '}
            <ModuleLink href="/knot-theory/what-is-a-knot" className={LINK}>
              What Is a Knot?
            </ModuleLink>{' '}
            in the Knot Theory module and{' '}
            <Link href="/poincare-conjecture/poincares-homology-sphere" className={LINK}>
              Poincaré’s Homology Sphere
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>Gluing opposite faces of a cube gives the 3-torus, a flat space that, seen from inside, repeats in every direction.</li>
          <li>Two solid tori glued along their boundary give S³, S² × S¹ or a lens space L(p, q), with π₁ = ℤ/p.</li>
          <li>L(7, 1) and L(7, 2) have the same π₁ and homology and are homotopy equivalent, yet they are not homeomorphic.</li>
          <li>Every closed orientable 3-manifold comes from surgery on a link; +1 surgery on the right-handed trefoil gives Poincaré’s sphere.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
