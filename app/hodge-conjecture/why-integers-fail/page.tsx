import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HolesIntegralsCannotSee } from '@/components/Hodge/Integers/HolesIntegralsCannotSee';
import { DoubleIsAlgebraic } from '@/components/Hodge/Integers/DoubleIsAlgebraic';
import { WithoutAlgebra } from '@/components/Hodge/Integers/WithoutAlgebra';

export const metadata: Metadata = {
  title: 'Why Integers Are Not Enough | Hodge Conjecture | MathAtlas',
  description:
    'Hodge first stated his conjecture with integer coefficients, and that version is false. Glue squares into surfaces and find holes no integral can see, follow Kollár’s classes that are not algebraic although a multiple is, and build a complex torus where the analogue of the conjecture fails.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function WhyIntegersFailPage() {
  return (
    <HodgePageLayout slug="why-integers-fail">
      <PageHeader title="Why Integers Are Not Enough" theme="cyan">
        <p>
          Hodge first stated his conjecture with integer coefficients, and that version is false. Some holes are invisible to every integral, and some
          classes are not themselves made of subvarieties although a multiple of them is. And without the polynomial equations — on shapes that are
          complex but not algebraic — the conjecture’s analogue fails outright.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Holes Integrals Cannot See"
          theme="cyan"
          description={
            <p>
              Choose a surface and step through the reduction of its boundary matrices to find its holes. On the projective plane, press Play to watch
              the loop once across fail to bound, then bound when taken twice; ask for another closed flow and its integral round the loop stays 0.
            </p>
          }
        />
        <HolesIntegralsCannotSee />
        <DeepDive title="Torsion, and the integral Hodge conjecture" accentColor="cyan">
          <p>
            <strong>Homology from a square.</strong> Gluing the sides of a square gives a surface built from one face, the distinct edge labels and the
            classes of corners. The boundary maps ∂₂ (face to edges) and ∂₁ (edges to vertices) are integer matrices, and H₁ = ker ∂₁ / im ∂₂. Integer
            row and column operations bring a matrix to its Smith normal form, diagonal with d₁ | d₂ | …; the rank of ker ∂₁ and the factors dᵢ of ∂₂ then
            give H₁ ≅ ℤ<sup>r</sup> ⊕ ℤ/d₁ ⊕ …. For the projective plane the face has boundary 2a + 2b, so the loop a + b is not a boundary but twice it
            is: H₁ = ℤ/2. For the Klein bottle the boundary is 2b and H₁ = ℤ ⊕ ℤ/2. A class of finite order is a <em>torsion</em> class.
          </p>
          <p>
            <strong>Why integrals miss it.</strong> If k·c bounds, the integral of any closed form round c is 1/k times its integral over a boundary,
            which is 0. In the language of coefficients: H<sup>n</sup>(X, ℚ) = H<sup>n</sup>(X, ℤ) ⊗ ℚ, and tensoring with ℚ kills every element of
            finite order, so de Rham cohomology, built from integrals of forms, sees only the free part. One consequence for the Hodge conjecture:
            a torsion class maps to zero in H<sup>2p</sup>(X, ℂ), so it is trivially of type (p, p), an integral Hodge class, whatever it is. The
            surfaces in the demo are not complex varieties, but complex projective varieties have torsion too: an Enriques surface has first homology ℤ/2.
          </p>
          <p>
            <strong>The integral version fails.</strong> Hodge’s original question asked for integer coefficients: is every integral class of type
            (p, p) the class of an integer combination of subvarieties? Michael Atiyah and Friedrich Hirzebruch (“Analytic cycles on complex manifolds”,
            Topology 1, 1962) showed that it is not. Using topological K-theory they found a condition that the class of every algebraic cycle must satisfy,
            and projective varieties with torsion classes, automatically Hodge classes, that violate it. The conjecture is now stated with rational
            coefficients. In Pierre Deligne’s description of the problem for the Clay Mathematics Institute: “When Hodge formulated his conjecture, he
            had not realized it could hold only rationally.”
          </p>
          <p>
            See also{' '}
            <Link href="/algebraic-topology/homology" className={LINK}>
              Homology
            </Link>{' '}
            and{' '}
            <Link href="/algebraic-topology/cohomology" className={LINK}>
              Cohomology
            </Link>{' '}
            in Algebraic Topology, and{' '}
            <Link href="/hodge-conjecture/counting-holes" className={LINK}>
              Counting Holes
            </Link>{' '}
            for loops on surfaces without torsion.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Class Whose Multiple Is Algebraic"
          theme="cyan"
          description={
            <p>
              Choose a degree d and drag along the strip of classes: for d = 125 every class not divisible by 5 is a Hodge class that no curve
              reaches, though d times it is algebraic. Then switch on rational coefficients and watch every class become algebraic.
            </p>
          }
        />
        <DoubleIsAlgebraic />
        <DeepDive title="Kollár’s examples: failure without torsion" accentColor="cyan">
          <p>
            <strong>The set-up.</strong> Let X be a smooth hypersurface of degree d in ℙ⁴, a threefold. By the Lefschetz hyperplane theorem and
            Poincaré duality, H<sup>4</sup>(X, ℤ) ≅ ℤ, generated by a class α of degree 1 (it maps to the class of a line in ℙ⁴). Everything in
            H<sup>4</sup> has type (2, 2), since h<sup>3,1</sup> = h<sup>1,3</sup> = 0 for such X, so every integral class is a Hodge class. The square
            h² of the hyperplane class is the class of the curve where two hyperplanes cut X, a plane curve of degree d, so h² = d·α. Over ℚ that settles
            it: α = (1/d)·h² is algebraic, as the rational conjecture requires (it is a theorem here, by Lefschetz, since X has dimension 3).
          </p>
          <p>
            <strong>Kollár’s theorem.</strong> János Kollár (in “Trento examples”, Classification of Irregular Varieties, Lecture Notes in Mathematics
            1515, 1992) showed, in the form given in Claire Voisin’s survey of the conjecture: if X is very general and p³ divides d for some p coprime
            to 6, then every curve on X has degree divisible by p. The class of a curve of degree m is m·α, so α itself, a Hodge class of infinite order,
            is not the class of any integer combination of curves. This is a counterexample to the integral version with no torsion in sight. When the
            condition fails, as for d = 64, 27 or 100, the theorem says nothing, and the demo says “not decided”; when d ≤ 5, X contains lines and α is
            algebraic.
          </p>
          <p>
            <strong>Later work, and why ℚ is right.</strong> Burt Totaro and Claire Voisin later explained these examples in other terms and extended
            them. In both kinds of example on this page the failure disappears once a multiple is allowed: torsion classes become zero, and Kollár’s α
            becomes (1/d)·h². That is why the conjecture, as the Clay Institute
            states it, asks for rational coefficients: a Hodge class is predicted to be a combination of subvarieties with coefficients in ℚ.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Without Algebra, It Fails"
          theme="cyan"
          description={
            <p>
              Start on the torus built with one negative class: its chain closes, so E is a Hodge class, yet no curve can have it. Then try the
              abelian surface, set the link to free and move Ω₂₁: the gold ring breaks and the positive class vanishes.
            </p>
          }
        />
        <WithoutAlgebra />
        <DeepDive title="Complex tori, Riemann’s conditions, and the Kähler analogue" accentColor="cyan">
          <p>
            <strong>Tori and their (1,1) classes.</strong> Every quotient ℂ²/Λ by a lattice is a compact complex surface, and H<sub>2</sub> has
            rank 6, spanned by the real 2-tori T<sub>ij</sub> through pairs of lattice vectors. The holomorphic 2-form dz₁ ∧ dz₂ integrates over
            T<sub>ij</sub> to the 2 × 2 minor p<sub>ij</sub> of the period matrix (a Plücker coordinate), and an integral class E = Σ e<sub>ij</sub>T<sub>ij</sub> is
            of type (1, 1) exactly when Σ e<sub>ij</sub>p<sub>ij</sub> = 0: one complex equation in six integers, which generically has no solution.
            The intersection number is E·E = 2s(e<sub>12</sub>e<sub>34</sub> − e<sub>13</sub>e<sub>24</sub> + e<sub>14</sub>e<sub>23</sub>), where
            s = ±1 compares the orientation of the lattice basis with the complex one; for (I | Ω) with Im Ω positive definite, s = −1. On E × E′ the
            two fibres then have square 0 and meet once, as they must.
          </p>
          <p>
            <strong>Riemann’s conditions.</strong> A complex torus ℂ<sup>g</sup>/Λ is projective, an abelian variety, exactly when there is a positive
            definite Hermitian form H on ℂ<sup>g</sup> whose imaginary part takes integer values on Λ. The imaginary part of such a form is an integral
            (1, 1) class, and on a surface the form is definite exactly when the class has positive square. For a period matrix (I | Ω) the standard
            choice works when Ω is symmetric with Im Ω positive definite: T₁₃ + T₂₄ is then (1, 1) with square 2, the class of a genus-2 theta curve. With
            Ω₂₁ = −Ω₁₂ instead, T₁₃ − T₂₄ is (1, 1) with square −2, and for generic entries there is no other class. Curves on a 2-torus have
            non-negative square (there are no rational curves on a torus, and adjunction gives C·C = 2g − 2 ≥ 0), so this torus has no curves at all,
            and the Hodge class E is the class of no combination of them.
          </p>
          <p>
            <strong>The analogue fails off projective varieties.</strong> Steven Zucker (1977) showed complex tori on which the analogue of the
            Hodge conjecture fails for analytic cycles. Claire Voisin (2002) showed that on compact Kähler manifolds it fails even when Chern classes
            of coherent sheaves are allowed alongside subvarieties. So a proof of the Hodge conjecture must use that the variety is projective, cut
            out by polynomial equations, and not only its complex and Kähler structure. Lefschetz’s (1,1) theorem does survive on these tori, but it
            gives line bundles, not curves: E is the first Chern class of a holomorphic line bundle that has no divisor to show for it. See also{' '}
            <Link href="/hodge-conjecture/the-lefschetz-theorem" className={LINK}>
              The Case Lefschetz Proved
            </Link>{' '}
            and{' '}
            <Link href="/beautiful-varieties/curves-are-doughnuts" className={LINK}>
              Curves Are Doughnuts
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>A torsion class, one with a multiple that bounds, is invisible to every integral, yet counts as an integral Hodge class.</li>
          <li>Atiyah and Hirzebruch (1962) found torsion Hodge classes that are not algebraic, so the integral conjecture fails.</li>
          <li>Kollár’s threefolds carry a Hodge class α that is not algebraic over ℤ, although d·α is: over ℚ the failure vanishes.</li>
          <li>On non-algebraic complex tori a Hodge class can miss every curve, so any proof must use the polynomial equations.</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
