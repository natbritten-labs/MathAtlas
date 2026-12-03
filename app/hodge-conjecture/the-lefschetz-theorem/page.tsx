import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CountingCurves } from '@/components/Hodge/Lefschetz/CountingCurves';
import { MapOfSpecialPoints } from '@/components/Hodge/Lefschetz/MapOfSpecialPoints';
import { DivisorsToCurves } from '@/components/Hodge/Lefschetz/DivisorsToCurves';

export const metadata: Metadata = {
  title: 'The Case Lefschetz Proved | Hodge Conjecture | MathAtlas',
  description:
    'For classes of degree 2 the Hodge conjecture is a theorem, proved by Lefschetz in 1924. Drag two lattices and count the curve classes on a product of elliptic curves as it jumps from 2 to 3 to 4, map the dense but thin set where they appear, and see why every threefold follows by hard Lefschetz.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheLefschetzTheoremPage() {
  return (
    <HodgePageLayout slug="the-lefschetz-theorem">
      <PageHeader title="The Case Lefschetz Proved" theme="cyan">
        <p>
          For classes of degree 2 — the classes of divisors, hypersurfaces inside the variety — the Hodge conjecture is a theorem, proved by
          Solomon Lefschetz in 1924. On a product of two elliptic curves the Hodge classes in degree 2 can be counted exactly, and the count
          jumps as the curves change shape.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Counting Curves on E × E′"
          theme="cyan"
          description={
            <p>
              Pick a preset and compare the curve classes the search finds with the exact count, then drag τ₁ or τ₂ a hair and watch the
              extra classes vanish and the residual jump from rounding level, 10⁻¹⁵ or less, to something visible.
            </p>
          }
        />
        <CountingCurves />
        <DeepDive title="The Lefschetz (1,1) theorem, and curves on a product of elliptic curves" accentColor="cyan">
          <p>
            <strong>The theorem.</strong> On a smooth projective variety X, every integral class in H<sup>2</sup>(X, ℤ) whose image in
            H<sup>2</sup>(X, ℂ) has type (1, 1) is the class of a divisor, an integer combination of hypersurfaces in X. Lefschetz proved
            this in 1924. Kodaira and Spencer gave the proof now usually taught in 1953, using the exponential sequence of sheaves
            0 → ℤ → 𝒪 → 𝒪* → 0, where 𝒪 → 𝒪* sends f to e<sup>2πif</sup>. Its long exact sequence contains H<sup>1</sup>(X, 𝒪*) →
            H<sup>2</sup>(X, ℤ) → H<sup>2</sup>(X, 𝒪). The first group is the group of line bundles, and the connecting map sends a line
            bundle to its first Chern class. The second map is the projection of a class to its (0, 2) part, so the image of the first
            map, the classes of line bundles, is exactly the set of integral classes with no (0, 2) part, which for a real class means no
            (2, 0) part either: the integral (1, 1)-classes. On a projective variety every line bundle comes from a divisor, which finishes
            the proof. Over ℚ this is the Hodge conjecture in degree 2.
          </p>
          <p>
            <strong>On E₁ × E₂.</strong> Here H<sup>2</sup> has rank 6: the two fibre classes E₁ × point and point × E₂, and the four
            classes of H<sup>1</sup>(E₁) ⊗ H<sup>1</sup>(E₂) with integer coefficients n<sub>00</sub>, n<sub>01</sub>, n<sub>10</sub>,
            n<sub>11</sub>. Such a class has type (1, 1) exactly when it pairs to zero with the holomorphic 2-form dz₁ ∧ dz₂, whose
            periods are products of the periods 1, τ₁ of dz₁ and 1, τ₂ of dz₂; the condition is n<sub>00</sub> + n<sub>01</sub>τ₂ +
            n<sub>10</sub>τ₁ + n<sub>11</sub>τ₁τ₂ = 0, as in{' '}
            <Link href="/hodge-conjecture/algebraic-cycles" className={LINK}>
              Cycles Cut Out by Equations
            </Link>
            . Each solution says τ₂ = M·τ₁ for an integer matrix M, that is, an isogeny E₁ → E₂ of degree |det M|, and the class is that
            of its graph (up to fibre classes). So the Néron–Severi rank, the number of independent curve classes, is 2 + rank
            Hom(E₁, E₂), which is 2, 3 or 4.
          </p>
          <p>
            <strong>Complex multiplication.</strong> E<sub>τ</sub> has endomorphisms beyond multiplication by integers exactly when τ is
            imaginary quadratic: τ satisfies Aτ² + Bτ + C = 0 with integers and B² − 4AC &lt; 0. Then Hom(E₁, E₂) has rank 2 when E₂ is
            isogenous to E₁, which happens exactly when τ₂ lies in the same quadratic field, and the rank of E₁ × E₂ reaches 4. For
            τ₁ = i and τ₂ = √2·i the fields ℚ(i) and ℚ(√−2) differ and the rank is 2. In the demo the quadratic presets are counted with
            exact arithmetic in the field; the search, by contrast, only tries coefficients up to N and can never show that no relation
            exists.
          </p>
          <p>
            See also{' '}
            <Link href="/beautiful-varieties/curves-are-doughnuts" className={LINK}>
              Curves Are Doughnuts
            </Link>{' '}
            in Beautiful Varieties, which builds the curve from the lattice, and{' '}
            <Link href="/algebraic-geometry/elliptic-curves" className={LINK}>
              Elliptic Curves
            </Link>{' '}
            in Algebraic Geometry.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Map of Special Points"
          theme="cyan"
          description={
            <p>
              Press Grow N and watch the points where E₁ × E₂ gains a curve class spread through the whole domain; then turn on the ε-discs
              and shrink ε to see how little room they take. Choose τ₁ = i and every point gets a gold ring.
            </p>
          }
        />
        <MapOfSpecialPoints />
        <DeepDive title="Hecke correspondences and where Hodge classes live" accentColor="cyan">
          <p>
            <strong>The images of τ under matrices of determinant m.</strong> Every integer matrix of determinant m is γ·H with γ in
            SL₂(ℤ) and H a unique Hermite normal form [[a, b], [0, d]], ad = m, 0 ≤ b &lt; d. There are σ(m) of these, the sum of the
            divisors of m, and the map sending τ to the set of their images is the Hecke correspondence T<sub>m</sub>. Geometrically, the
            images list the curves E′ that receive an isogeny E<sub>τ</sub> → E′ of degree m, that is, the quotients of E<sub>τ</sub> by
            its subgroups of order m. A matrix k·H moves τ exactly as H does, so the demo keeps the primitive forms, ψ(m) = m ∏ (1 + 1/p)
            of them, and reports each point with the smallest degree that reaches it.
          </p>
          <p>
            <strong>Dense but thin.</strong> The points isogenous to τ₁ are its images under all rational matrices of positive
            determinant. Those matrices are dense among all real matrices of positive determinant, which move τ₁ to any point of the upper
            half-plane, so the set of τ₂ isogenous to a fixed τ₁ is dense. Yet it is countable, so for any ε the discs of radius ε round the points of degree at most
            N cover area at most (number of points) × πε², which goes to zero as ε does, and the whole set has measure zero. For a CM
            point such as i the isogenous points are exactly the points of ℚ(i) in the upper half-plane, and at each of them the
            curve-class count is 4, computed in the demo with exact arithmetic.
          </p>
          <p>
            <strong>Hodge loci.</strong> The pattern is general. In a family of varieties, the parameters at which a given class becomes
            a Hodge class form the Hodge locus; Cattani, Deligne and Kaplan proved in 1995 that it is a countable union of algebraic
            subvarieties of the parameter space, as the Hodge conjecture predicts it should be. The next lesson,{' '}
            <Link href="/hodge-conjecture/hodge-classes-are-rare" className={LINK}>
              Hodge Classes Are Rare
            </Link>
            , follows this theme.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="From Divisors to Curves"
          theme="cyan"
          description={
            <p>
              Choose a dimension and a variety, then press Build up to watch which degrees each theorem reaches. Up to dimension 3 every
              gold cell turns fuchsia; from dimension 4 the middle is left open.
            </p>
          }
        />
        <DivisorsToCurves />
        <DeepDive title="The hard Lefschetz theorem, and why it stops at the middle" accentColor="cyan">
          <p>
            <strong>The statement.</strong> Let X be a smooth projective variety of dimension n and L the class of a hyperplane section,
            in H<sup>2</sup>. Cupping with L k times, L<sup>k</sup>: H<sup>n−k</sup>(X) → H<sup>n+k</sup>(X), is an isomorphism for every
            k. Lefschetz stated this in 1924, but his topological proof was incomplete; Hodge proved it with harmonic forms: L
            becomes the wedge with the Kähler form, which sends harmonic forms to harmonic forms, and the statement becomes one about
            harmonic forms alone. Pierre Deligne proved the analogue for varieties over finite fields in 1980, as part of his work on the Weil
            conjectures.
          </p>
          <p>
            <strong>From divisors to curves.</strong> L is the class of a hypersurface, so cupping with it is intersecting with a
            hyperplane: it sends algebraic classes to algebraic classes, and it raises the type (p, q) to (p + 1, q + 1). Take k = n − 2:
            L<sup>n−2</sup>: H<sup>2</sup> → H<sup>2n−2</sup> is an isomorphism defined over ℚ that carries type (1, 1) onto type
            (n − 1, n − 1), so it carries Hodge classes in degree 2 onto all the Hodge classes in degree 2n − 2. By Lefschetz (1,1) the
            first are divisor classes, so the second are divisors cut by n − 2 hyperplanes: classes of curves. With degrees 0 and 2n
            trivial, every even degree is covered when n ≤ 3, and the Hodge conjecture holds for every smooth projective variety of
            dimension at most 3.
          </p>
          <p>
            <strong>Why it stops.</strong> The same argument shows that the conjecture in degree 2k gives it in degree 2n − 2k: knowing the
            lower half of the diamond would give the upper half. But nothing like Lefschetz (1,1) is known in degree 4, and for n = 4 the
            degree-4 classes, of type (2, 2), sit in the middle, where L<sup>0</sup> is the identity and there is nothing to carry
            across. This is the first case open in general, and it is where the next lessons look.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Lefschetz (1924): every integral (1, 1)-class is the class of a divisor, so the conjecture holds in degree 2.</li>
          <li>On E₁ × E₂ the curve classes number 2, 3 or 4: two fibres, plus one for each independent isogeny.</li>
          <li>The values of τ where the count jumps are dense but thin: countable, and of measure zero.</li>
          <li>Hard Lefschetz carries divisors to curves, so the conjecture holds in dimension at most 3 and first opens at type (2, 2).</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
