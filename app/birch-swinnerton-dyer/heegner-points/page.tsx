import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheModularParametrisation } from '@/components/BSD/Heegner/TheModularParametrisation';
import { APointFromCM } from '@/components/BSD/Heegner/APointFromCM';
import { GrossZagier } from '@/components/BSD/Heegner/GrossZagier';

export const metadata: Metadata = {
  title: 'Heegner Points | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Because every elliptic curve is modular, a modular form’s series maps the upper half plane onto the curve. Sum it at Heegner points and an exact rational point appears; Gross, Zagier and Kolyvagin used these points to prove the conjecture when L(E, s) vanishes at most once at s = 1.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function HeegnerPointsPage() {
  return (
    <BsdPageLayout slug="heegner-points">
      <PageHeader title="Heegner Points" theme="amber">
        <p>
          Because every elliptic curve is modular, a modular form’s series maps the upper half plane onto the curve. Feed it special points, ones fixed by a quadratic
          number field, and add up what comes out: an exact rational point appears from a sum of complex numbers. Gross, Zagier and Kolyvagin used these Heegner points
          to prove the conjecture’s rank statement when L(E, s) vanishes at most once at s = 1.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Modular Parametrisation"
          theme="amber"
          description={
            <p>
              Drag τ around the upper half plane and watch z(τ) move in the torus and the point move on the curve 37a1; choose “Keep the image on the real curve” to slide
              it round the egg or the branch. Then press “Another γ”: a far-away point γτ needs hundreds more terms but lands on exactly the same spot.
            </p>
          }
        />
        <TheModularParametrisation />
        <DeepDive title="Modularity, the Eichler–Shimura integral and the degree" accentColor="amber">
          <p>
            <strong>Modularity.</strong> The coefficients a<sub>n</sub> of L(E, s), found by counting points modulo primes, are the coefficients of a weight 2 newform
            f(τ) = Σ a<sub>n</sub>q<sup>n</sup> of level N, the conductor, with q = e<sup>2πiτ</sup>. Wiles and Taylor–Wiles proved this in 1995 for semistable curves (the
            case that settled Fermat’s Last Theorem), and Breuil, Conrad, Diamond and Taylor completed it for every elliptic curve over ℚ in 2001. Geometrically it says
            that every elliptic curve over ℚ is a quotient of the modular curve X<sub>0</sub>(N), the upper half plane folded up by the group Γ<sub>0</sub>(N) of
            whole-number matrices with determinant 1 and lower-left entry divisible by N, with its cusps added. See also{' '}
            <Link href="/langlands-program/modularity" className={LINK}>
              modularity in the Langlands Program module
            </Link>
            .
          </p>
          <p>
            <strong>The integral.</strong> Because f(τ)dτ is unchanged by Γ<sub>0</sub>(N), the integral φ(τ) = 2πi∫ f(w)dw from i∞ to τ depends on τ only up to a
            period: integrating from τ to γτ gives the same number for every τ, and these numbers form a lattice Λ<sub>f</sub>. Integrating term by term, 2πi∫ q
            <sup>n</sup>dτ = q<sup>n</sup>/n, which is why the series is Σ (a<sub>n</sub>/n)q<sup>n</sup>. This is the Eichler–Shimura construction: ℂ/Λ<sub>f</sub> is
            an elliptic curve over ℚ with the same L-function as E. For the optimal curve of an isogeny class, Λ<sub>f</sub> is c times the period lattice of the
            invariant differential, with c the Manin constant; for 37a1, which is optimal, c = 1, and the demo checks the consequence: the raw sums at τ and at γτ always
            differ by a whole combination of ω<sub>1</sub> and ω<sub>2</sub>.
          </p>
          <p>
            <strong>From the torus to the curve.</strong> The Weierstrass function ℘ of Λ satisfies ℘′² = 4℘³ − g<sub>2</sub>℘ − g<sub>3</sub>, and for y² + y = x³ − x
            the point is x = ℘(z), y = (℘′(z) − 1)/2. The real points are the z fixed by complex conjugation up to a period: Im z = 0 (the branch, which holds O) and Im
            z = |ω<sub>2</sub>|/2 (the egg). The series converges like |q|<sup>n</sup> = e<sup>−2πn Im τ</sup>, so a point near the real axis needs many terms; for 16
            digits it takes about 5.9/Im τ terms.
          </p>
          <p>
            <strong>The degree.</strong> The map X<sub>0</sub>(37) → E has degree 2: each point of 37a1 comes from two points of X<sub>0</sub>(37). The third demo checks
            this number indirectly, since the Gross–Zagier constant contains it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Point From CM"
          theme="amber"
          description={
            <p>
              Pick a discriminant D, press Reset and then Play: the series at the h(D) Heegner points are added head to tail, and as terms accumulate the x-coordinate of
              the sum settles until it is recognised as an exact fraction, a multiple of (0, 0). Try D = −95 for a sum that comes to nothing.
            </p>
          }
        />
        <APointFromCM />
        <DeepDive title="Heegner points and complex multiplication" accentColor="amber">
          <p>
            <strong>The construction.</strong> Take a negative fundamental discriminant D such that every prime dividing N splits in K = ℚ(√D) (the Heegner hypothesis;
            for N = 37 it means D is a square modulo 148 and not divisible by 37), and fix β with β² ≡ D (mod 4N). The quadratic forms [a, b, c] with N dividing a, b ≡
            β (mod 2N) and b² − 4ac = D fall into exactly h(D) classes under Γ<sub>0</sub>(N), one for each class of forms of discriminant D, and the roots τ = (−b +
            √D)/2a are the Heegner points on X<sub>0</sub>(N). Both τ and Nτ are roots of quadratics of discriminant D, so the two lattices ⟨1, τ⟩ and ⟨1, Nτ⟩ have
            complex multiplication by the same ring: multiplying by √D maps each into itself.
          </p>
          <p>
            <strong>Why the sum is rational.</strong> The theory of complex multiplication says the j-invariant of a lattice with CM by the ring of integers of K
            generates the Hilbert class field H of K, and the h(D) Heegner points are permuted by Gal(H/K). So each φ(τ) is a point of E defined over H, and their sum y
            <sub>K</sub> is fixed by the whole Galois group: it is a point of E(K). Complex conjugation sends y<sub>K</sub> to −ε·y<sub>K</sub> up to torsion, with ε
            the root number of E. For 37a1, ε = −1, so y<sub>K</sub> is fixed by conjugation and is already a rational point (37a1 has no torsion), and the trace to ℚ is
            2y<sub>K</sub>. The demo sees this numerically: y<sub>K</sub> minus its conjugate is a period to 15 digits.
          </p>
          <p>
            <strong>History.</strong> Kurt Heegner introduced these special values in a 1952 paper, using modular functions at quadratic irrationalities to solve
            Gauss’s class number one problem and to show that many primes are congruent numbers. The paper was long thought incomplete, and its solution was accepted
            only after Baker and Stark found proofs of their own in the late 1960s. Bryan Birch developed Heegner points on elliptic curves in the 1970s, and the theorems
            in the next demo grew out of that work.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Gross–Zagier"
          theme="amber"
          description={
            <p>
              Let the run fill the chart: for every Heegner discriminant up to 200, the bar is the square predicted from L-values alone and the dot is the square read off
              the actual point. Tap a column for its numbers, and look at the red dots, where both sides are zero.
            </p>
          }
        />
        <GrossZagier />
        <DeepDive title="What Gross–Zagier and Kolyvagin prove" accentColor="amber">
          <p>
            <strong>Gross–Zagier (1986).</strong> In “Heegner points and derivatives of L-series” (Inventiones Mathematicae), Benedict Gross and Don Zagier proved that
            L′(E/K, 1) = 8π²‖f‖² ĥ(y<sub>K</sub>) / (u²√|D|), where L(E/K, s) = L(E, s)·L(E<sub>D</sub>, s), ‖f‖² = ∬ |f|² dx dy over a fundamental domain for Γ
            <sub>0</sub>(N), and u is half the number of units of K. When L(E, 1) = 0, L′(E/K, 1) = L′(E, 1)·L(E<sub>D</sub>, 1). Pulling back the area of ℂ/Λ along φ
            gives 4π²‖f‖² = deg φ × area(Λ), so for 37a1 the constant is 4 × area(Λ) ≈ 29.35, and the demo confirms the identity to about 12 digits for every D, with
            heights normalised as everywhere in this module. Choosing D with L(E<sub>D</sub>, 1) ≠ 0 (theorems on quadratic twists guarantee one exists), the formula shows
            y<sub>K</sub> has infinite order exactly when L′(E, 1) ≠ 0.
          </p>
          <p>
            <strong>Kolyvagin (1988–89).</strong> Victor Kolyvagin used Heegner points over the larger ring class fields of K, which fit together in what he called an
            Euler system, to bound the Selmer group. If y<sub>K</sub> has infinite order, then E(K) has rank 1 and Sha of E over K is finite. Together: if L(E, s)
            vanishes to order 1 at s = 1, the rank of E(ℚ) is 1 and Sha is finite; if L(E, 1) ≠ 0, the rank is 0 and Sha is finite (choosing a D where the twist
            vanishes to order 1 instead). Coates and Wiles had proved the rank 0 statement in 1977 for curves with complex multiplication.
          </p>
          <p>
            <strong>Modularity, and what remains.</strong> Both arguments start from the parametrisation by X<sub>0</sub>(N), so at first they applied only to curves
            known to be modular; since 2001 that is every elliptic curve over ℚ. They prove the rank part of the conjecture in analytic rank 0 and 1, not the full formula.
            Later work, including Skinner and Urban’s on the Iwasawa main conjecture, proved the part of the formula for Sha at individual primes p for many such curves,
            and for some curves the whole formula has been checked prime by prime. When L vanishes to order 2 or more, L′(E/K, 1) = 0, the Heegner point has finite
            order, and nothing in this method applies. A Lean proof posted in December 2026, not yet refereed, covers the rank in that case too (see{' '}
            <Link href="/birch-swinnerton-dyer/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            ). See also{' '}
            <Link href="/birch-swinnerton-dyer/the-full-formula" className={LINK}>
              the Full Formula
            </Link>{' '}
            and the{' '}
            <Link href="/langlands-program/l-functions" className={LINK}>
              L-functions lesson of the Langlands Program module
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Modularity gives a map from the upper half plane to the curve: τ ↦ Σ (a<sub>n</sub>/n)q<sup>n</sup> in ℂ/Λ, unchanged by Γ<sub>0</sub>(N).</li>
          <li>At Heegner points, roots of quadratics of discriminant D, the values sum to a rational point, recognised exactly from a float.</li>
          <li>Gross–Zagier: the height of that point is L′(E, 1)·L(E<sub>D</sub>, 1) times explicit factors, so it is non-zero exactly when L′(E, 1) ≠ 0.</li>
          <li>With Kolyvagin this proves rank = analytic rank and Sha finite when the analytic rank is 0 or 1; rank 2 and beyond is out of this method’s reach.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
