import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AClassTriesToStay } from '@/components/Hodge/Rare/AClassTriesToStay';
import { TheHodgeLocusInASlice } from '@/components/Hodge/Rare/TheHodgeLocusInASlice';
import { ExoticClasses } from '@/components/Hodge/Rare/ExoticClasses';

export const metadata: Metadata = {
  title: 'Hodge Classes Are Rare | Hodge Conjecture | MathAtlas',
  description:
    'Move a product of elliptic curves and watch its Hodge classes survive only at special points, map the Hodge locus in a slice where it is dense but thin, and compute the exotic Weil classes on abelian fourfolds that no divisor explains.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function HodgeClassesAreRarePage() {
  return (
    <HodgePageLayout slug="hodge-classes-are-rare">
      <PageHeader title="Hodge Classes Are Rare" theme="cyan">
        <p>
          Change a variety’s shape a little and most of its Hodge classes stop being Hodge classes: they survive only on special families,
          which are dense but thin. Sometimes the special families carry Hodge classes that no divisor explains, and these exotic classes are
          where the conjecture is hardest.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Class Tries to Stay"
          theme="cyan"
          description={
            <p>
              Press Play and watch τ travel along the path: the diagonal’s residual stays at exactly zero, while every other class touches
              zero only at the gold points. Try the arc and the free path too, and drag across the plot to scrub.
            </p>
          }
        />
        <AClassTriesToStay />
        <DeepDive title="Hodge loci: where a class stays of type (p, p)" accentColor="cyan">
          <p>
            <strong>Carrying a class along.</strong> Let X<sub>t</sub> be a family of smooth projective varieties over a connected base. The
            topology does not change with t, so a class in H<sup>2p</sup>(X<sub>t₀</sub>, ℚ) can be carried to every nearby fibre by
            continuity (flat transport in cohomology; the integer lattice moves rigidly). What changes is the Hodge decomposition, which tilts
            as the complex structure moves. The Hodge locus of the class is the set of t where its transport is still of type (p, p). Near
            t₀ it is cut out by the vanishing of the components of other types, which vary holomorphically with t, so it is a complex-analytic
            subset; globally it is a countable union of such pieces, one for each rational class.
          </p>
          <p>
            <strong>On E<sub>τ</sub> × E<sub>τ</sub>.</strong> Here the class (n<sub>00</sub>, n<sub>01</sub>, n<sub>10</sub>,
            n<sub>11</sub>) is of type (1, 1) exactly when n<sub>00</sub> + (n<sub>01</sub> + n<sub>10</sub>)τ + n<sub>11</sub>τ² = 0. The
            diagonal, (0, 1, −1, 0), satisfies this identically: its Hodge locus is the whole family, as it must be, since the diagonal is a
            curve in every member. Any class independent of it needs τ to be a root of an integer quadratic Cτ² + Bτ + A = 0 with
            B² − 4AC &lt; 0, an imaginary quadratic number: a CM point. The graph of multiplication by i, (1, 0, 0, 1), has Hodge locus the
            single point τ = i. The demo’s search is over the classes with A, B, C at most 4 in size; each dip is refined and then confirmed
            with exact arithmetic in the quadratic field.
          </p>
          <p>
            <strong>Algebraicity.</strong> The Hodge conjecture predicts more than analyticity: a Hodge class on X<sub>t₀</sub> would be a
            combination of subvarieties, and subvarieties deform along algebraic families, so Hodge loci should be algebraic. Cattani, Deligne
            and Kaplan proved exactly this in 1995: Hodge loci are countable unions of algebraic subvarieties of the base. It is one of the
            strongest pieces of evidence for the conjecture, because it is a consequence that could have failed and did not. The conjecture
            also predicts that these subvarieties are defined over number fields when the family is; that is still unknown in general.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Hodge Locus in a Slice"
          theme="cyan"
          description={
            <p>
              Drag the point and watch the search find a relation only on the fuchsia curves; turn on Snap for exact counts, and raise H to see
              the curves fill the square while the shares near them stay small for small distances.
            </p>
          }
        />
        <TheHodgeLocusInASlice />
        <DeepDive title="Why the locus is lines and hyperbolas, and why the picture is typical" accentColor="cyan">
          <p>
            <strong>The two equations.</strong> Put τ₁ = i·y₁ and τ₂ = i·y₂ with y₁, y₂ &gt; 0. Then τ₁τ₂ = −y₁y₂ is real and τ₁, τ₂ are
            imaginary, so the condition n<sub>00</sub> + n<sub>01</sub>τ₂ + n<sub>10</sub>τ₁ + n<sub>11</sub>τ₁τ₂ = 0 splits into a real part
            and an imaginary part: n<sub>00</sub> = n<sub>11</sub>·y₁y₂ and n<sub>01</sub>·y₂ = −n<sub>10</sub>·y₁. A nonzero integer
            solution of the first exists exactly when y₁y₂ is a positive rational r, and of the second exactly when y₂/y₁ is a positive
            rational q. The two equations involve disjoint coefficients, so the integer solutions form the direct sum of the two pieces, and
            the number of curve classes on E₁ × E₂ is 2, plus 1 if y₁y₂ is rational, plus 1 if y₂/y₁ is rational.
          </p>
          <p>
            <strong>Curves meeting in points.</strong> So the Hodge locus in this slice is a countable union of curves: the rays y₂ = q·y₁,
            where τ₂ = q·τ₁, and the hyperbolas y₁y₂ = r, where τ₂ = −r/τ₁. In both cases τ₂ is τ₁ moved by an integer matrix, so the two
            curves are isogenous and the graph of the isogeny is the extra curve. Along each the count is 3. Where a ray meets a hyperbola both hold, y₁² = r/q is rational,
            τ₁ is a CM point, and the count is 4. Every ray and every hyperbola has area zero, so the whole locus, a countable union, has area
            zero; yet the rationals are dense, so it comes arbitrarily close to every point. For a fixed height the share of the square within
            ε of the curves falls to zero with ε; for a fixed ε it creeps up as the height grows. The demo estimates those shares on a grid.
          </p>
          <p>
            <strong>Typical.</strong> This is the general shape of the theory. For quartic surfaces in ℙ³ the Noether–Lefschetz theorem says
            that a very general one has Néron–Severi rank 1 (only the hyperplane class), while the surfaces with more curve classes form a
            countable union of subvarieties of the space of quartics, the Noether–Lefschetz locus, which is dense. The Hodge loci of
            Cattani, Deligne and Kaplan follow the same pattern in every degree: Hodge classes beyond the obvious ones live on a dense but thin
            set of special varieties. See also{' '}
            <Link href="/hodge-conjecture/the-lefschetz-theorem" className={LINK}>
              The Case Lefschetz Proved
            </Link>
            , whose map of special points shows the same thing in the τ-plane, and{' '}
            <Link href="/beautiful-varieties/curves-are-doughnuts" className={LINK}>
              Curves Are Doughnuts
            </Link>{' '}
            in Beautiful Varieties.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Exotic Classes"
          theme="cyan"
          description={
            <p>
              Choose a field and a signature and watch where the two Weil classes land: all in the gold (2, 2) column for signature (2, 2),
              nowhere near it otherwise. Press Random coordinates to recompute in a scrambled basis and get the same answer.
            </p>
          }
        />
        <ExoticClasses />
        <DeepDive title="Weil classes, and how they were finally shown to be algebraic" accentColor="cyan">
          <p>
            <strong>Weil’s classes.</strong> In “Abelian varieties and the Hodge ring” (1977) André Weil looked at abelian varieties A of
            dimension 2n whose rational cohomology H<sup>1</sup>(A, ℚ) is a vector space of dimension 2n over an imaginary quadratic field
            K = ℚ(√−d) acting by endomorphisms. The K-linear determinant, the wedge of the 2n K-linear coordinates, lies in
            ∧<sup>2n</sup>H<sup>1</sup> = H<sup>2n</sup>(A) and spans, with its conjugate, a 2-dimensional ℚ-space of classes: the Weil
            classes. If K acts on the holomorphic tangent space with eigenvalue i√d a times and −i√d b times, each K-linear coordinate is of
            type (1, 0) or (0, 1) accordingly, so the determinant has type (a, b) and its conjugate (b, a). For signature (n, n) both have
            type (n, n): rational classes of type (n, n), Hodge classes. The demo does this for n = 2 by brute force on the 70 coordinates of
            a 4-form.
          </p>
          <p>
            <strong>Why divisors miss them.</strong> For a general abelian fourfold of Weil type with signature (2, 2), the Néron–Severi
            group has rank 1, spanned by the polarisation θ. Products of divisor classes in H<sup>4</sup> are then just multiples of θ², a
            1-dimensional space, while the Hodge classes in H<sup>4</sup> form a 3-dimensional space: θ² and the two Weil classes. So the
            Weil classes are Hodge classes that cannot be explained by intersecting divisors, the kind Lefschetz’s theorem does not reach.
            Whether they are classes of surfaces in A was open for decades, and abelian fourfolds of Weil type became a standard test case
            for the conjecture.
          </p>
          <p>
            <strong>Markman’s theorem.</strong> In February 2025 Eyal Markman posted “Cycles on abelian 2n-folds of Weil type from secant
            sheaves on abelian n-folds” (arXiv 2502.03415). It proves that the Weil classes on abelian sixfolds of Weil type of discriminant
            −1 are algebraic, and, through a degeneration argument of Chad Schoen, that the Weil classes on all abelian fourfolds of Weil type
            are algebraic. Since earlier work had reduced the Hodge conjecture for abelian fourfolds to these classes, the Hodge conjecture
            holds for all abelian fourfolds. (The discriminant here is an invariant of the Hermitian form attached to the action of K, not
            the d of the demo.) Salvatore Floccari and Lie Fu gave a second proof for fourfolds of Weil type of discriminant 1, using
            singular hyper-Kähler varieties of OG6 type (J. Math. Pures Appl., 2026). This settles one family of exotic classes; it does
            not settle the conjecture, which remains open in general. See also{' '}
            <Link href="/hodge-conjecture/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Deform a variety and a Hodge class survives only on its Hodge locus, where its relation keeps holding.</li>
          <li>On products of elliptic curves the locus is a countable union of curves meeting at CM points: dense, but of area zero.</li>
          <li>Cattani, Deligne and Kaplan (1995) proved Hodge loci are algebraic, as the conjecture predicts.</li>
          <li>Weil classes on abelian fourfolds are Hodge classes no divisor explains; Markman proved them algebraic in 2025.</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
