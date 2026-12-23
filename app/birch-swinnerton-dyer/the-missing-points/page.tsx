import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SelmersCurve } from '@/components/BSD/Sha/SelmersCurve';
import { TwoDescent } from '@/components/BSD/Sha/TwoDescent';
import { TheGap } from '@/components/BSD/Sha/TheGap';

export const metadata: Metadata = {
  title: 'Points That Are Not There | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Selmer’s equation 3x³ + 4y³ + 5z³ = 0 has solutions over the real numbers and modulo every prime power, but none in fractions. Run a descent via 2-isogeny live, see the Selmer groups bound the rank from above, and watch the gap they leave, the Tate–Shafarevich group Sha.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheMissingPointsPage() {
  return (
    <BsdPageLayout slug="the-missing-points">
      <PageHeader title="Points That Are Not There" theme="amber">
        <p>
          Some equations have solutions over the real numbers and modulo every power of every prime, and yet no solutions in fractions. Selmer found one in 1951. On
          elliptic curves these “points that are not there” form the Tate–Shafarevich group, Sha, and they are exactly what makes the rank hard to compute: descent
          bounds the rank from above, and Sha is the gap.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Selmer’s Curve"
          theme="amber"
          description={
            <p>
              Watch every tile find a solution, over ℝ or modulo a prime, and select one to see it. Then search for whole-number solutions in a box as large as 200,
              and drag the point along the real curve.
            </p>
          }
        />
        <SelmersCurve />
        <DeepDive title="The Hasse principle and where it fails" accentColor="amber">
          <p>
            <strong>Local and global.</strong> A solution in fractions gives a solution over the real numbers and, clearing denominators, a solution modulo every
            power of every prime: a point in ℝ and in every field of p-adic numbers ℚ<sub>p</sub>. These are the local conditions. Checking one prime is a finite
            computation: by Hensel’s lemma a solution modulo p<sup>2e+1</sup>, where e counts the factors of p in a partial derivative, lifts to a p-adic
            solution. See also{' '}
            <Link href="/p-adic-numbers/hensels-lemma" className={LINK}>
              Hensel’s lemma in the p-adic Numbers module
            </Link>
            .
          </p>
          <p>
            <strong>Quadrics obey it.</strong> For equations of degree 2 the local conditions are enough. Legendre proved it for conics ax² + by² + cz² = 0 in the
            1780s, and Hasse extended it to quadratic forms in any number of variables in the 1920s (the Hasse–Minkowski theorem). This is the Hasse principle:
            soluble everywhere locally implies soluble globally.
          </p>
          <p>
            <strong>Cubics do not.</strong> Selmer showed in 1951 that 3x³ + 4y³ + 5z³ = 0 has non-trivial solutions over ℝ and in every ℚ<sub>p</sub>, but none in
            whole numbers. Only 2, 3 and 5 take real work: at every other prime the cubic stays smooth modulo p, a smooth cubic modulo p always has a point (by
            Hasse’s bound on the number of points), and Hensel’s lemma lifts it. The tiles check the primes up to 50 one by one.
          </p>
          <p>
            <strong>Sha.</strong> Shafarevich and Tate, in the late 1950s, defined a group to measure this failure for an elliptic curve E: its
            elements are the curves of genus 1 on which E acts, its principal homogeneous spaces, that have points over ℝ and every ℚ<sub>p</sub>; the trivial
            element is E itself, and a non-trivial one is a curve with points everywhere locally and no rational point. Cassels developed its theory in a series of
            papers in the early 1960s. It is written with the symbol Ш, and called Sha. Selmer’s curve is a non-trivial element of Sha for its Jacobian, the
            elliptic curve x³ + y³ + 60z³ = 0.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two-Descent"
          theme="amber"
          description={
            <p>
              Read each table row by row: a value d fails a local test, is certified by a rational point, or passes every test with no point found. Try the
              presets, then step a and b to make a curve of your own.
            </p>
          }
        />
        <TwoDescent />
        <DeepDive title="Descent via 2-isogeny" accentColor="amber">
          <p>
            <strong>The weak Mordell–Weil theorem.</strong> Mordell proved in 1922 that the rational points of an elliptic curve are generated by finitely many. The
            proof has two halves: heights show that a descent stops, and the weak theorem shows that E(ℚ)/2E(ℚ) is finite. Descent makes the second half
            computational, and it is how ranks are found in practice.
          </p>
          <p>
            <strong>The descent shown here</strong> (Silverman and Tate, <em>Rational Points on Elliptic Curves</em>, chapter III; Silverman, chapter X) works on
            curves with a point of order 2, written y² = x(x² + ax + b), and on the 2-isogenous curve E′: y² = x(x² − 2ax + a² − 4b). The map α sends a point (x, y)
            to x up to squares, (0, 0) to b and O to 1; its values are squarefree divisors d of b, and d is a value exactly when the quartic N² = dM⁴ + aM²e² +
            (b/d)e⁴ has a rational point, from which (dM²/e², dMN/e³) is a point of E. Silverman and Tate prove 2<sup>r</sup> = #α(E(ℚ)) · #α′(E′(ℚ)) / 4. The
            Selmer group is the set of d whose quartic has points over ℝ and every ℚ<sub>p</sub> (only p dividing 2b(a² − 4b) need checking), so if the Selmer
            groups have 2<sup>s</sup> and 2<sup>s′</sup> elements,
          </p>
          <p className="text-center font-mono">
            log₂ #α + log₂ #α′ − 2 = r ≤ s + s′ − 2.
          </p>
          <p>
            <strong>Where Sha enters.</strong> With φ̂: E′ → E the dual isogeny, the first table’s Selmer group sits in an exact sequence 0 → E(ℚ)/φ̂(E′(ℚ)) →
            Sel<sup>(φ̂)</sup>(E′) → Sha(E′)[φ̂] → 0, and the second table’s likewise with Sha(E)[φ]. A Selmer element with no rational point is a quartic with points
            everywhere locally and none globally: an element of Sha. So the bounds meet unless Sha has elements of this kind, or the search simply missed a large
            point. The surplus came out even in every example computed here.
          </p>
          <p>
            <strong>Higher descents.</strong> When the bounds disagree, a 4-descent, 8-descent or 3-descent refines the upper bound. If Sha is finite, which is part
            of the conjecture, then going far enough the upper bound meets the points found and the rank is determined. No published theorem says that this
            always happens. Cremona’s program mwrank does 2-descent this way, and it computed the ranks in his tables of elliptic curves.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Gap"
          theme="amber"
          description={
            <p>
              Let the table fill, then select a curve: solid blocks are generators, dashed red blocks the elements of Sha a descent cannot tell from them. Switch to
              a 3-descent to see the Sha of 182b3 appear.
            </p>
          }
        />
        <TheGap />
        <DeepDive title="What is known about Sha" accentColor="amber">
          <p>
            <strong>Finiteness.</strong> Sha is conjectured to be finite for every elliptic curve over ℚ; the formula of{' '}
            <Link href="/birch-swinnerton-dyer/the-full-formula" className={LINK}>
              The Full Formula
            </Link>{' '}
            needs it. It is proved when the analytic rank is 0 or 1: Kolyvagin’s Euler systems (1988–89), with the Gross–Zagier formula and modularity, show that Sha
            is finite and the rank equals the analytic rank (see{' '}
            <Link href="/birch-swinnerton-dyer/heegner-points" className={LINK}>
              Heegner Points
            </Link>
            ). For analytic rank 2 or more no published theorem shows Sha finite for even one curve. A Lean proof posted in December 2026, independently checked but not yet
            refereed, shows it for all of them; see{' '}
            <Link href="/birch-swinnerton-dyer/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
          <p>
            <strong>A square.</strong> Cassels constructed an alternating pairing on Sha in 1962, non-degenerate when Sha is finite. A finite abelian group with such
            a pairing is A × A, so its order is a square, and its ℓ-torsion Sha[ℓ] has even dimension over 𝔽<sub>ℓ</sub>. That is why the dashed blocks come in
            pairs. Order 4 forces two copies of ℤ/2 and order 9 two copies of ℤ/3; order 16 allows two copies of ℤ/4 or four of ℤ/2, which the order alone does not
            decide.
          </p>
          <p>
            <strong>What an ℓ-descent sees.</strong> The ℓ-Selmer group has dimension r + dim E(ℚ)[ℓ] + dim Sha[ℓ]: the rank, the points of order ℓ, and the part of
            Sha killed by ℓ. A 2-descent on 182b3, whose Sha is predicted to have order 9, sees only the rank; a 3-descent would see two phantom generators. The
            orders used here are the analytic orders from the formula, predictions of the conjecture.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Selmer’s 3x³ + 4y³ + 5z³ = 0 has solutions over ℝ and modulo every prime power but none in fractions.</li>
          <li>A descent tests curves locally: the Selmer groups bound the rank from above, the points found from below.</li>
          <li>When the bounds disagree the surplus comes from Sha, curves with points everywhere locally but not globally.</li>
          <li>Published theorems prove Sha finite for analytic rank 0 or 1; a Lean proof of December 2026, not yet refereed, covers every curve. Its predicted order is still conjecture in general.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
