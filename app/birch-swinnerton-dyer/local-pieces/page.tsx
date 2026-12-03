import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheRealPeriod } from '@/components/BSD/Local/TheRealPeriod';
import { GausssMean } from '@/components/BSD/Local/GausssMean';
import { AtABadPrime } from '@/components/BSD/Local/AtABadPrime';

export const metadata: Metadata = {
  title: 'The Local Pieces | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'The real period measures an elliptic curve over the real numbers and the Tamagawa numbers measure it at its bad primes. Fill the period integral along the curve and in its lattice, compute it with Gauss’s arithmetic–geometric mean, and see the cycle of components at a bad prime.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function LocalPiecesPage() {
  return (
    <BsdPageLayout slug="local-pieces">
      <PageHeader title="The Local Pieces" theme="amber">
        <p>
          Two terms of the formula measure the curve one place at a time. The real period Ω is the size of the curve over the real numbers, an integral that
          Gauss’s arithmetic–geometric mean computes in a few steps. The Tamagawa numbers measure what happens at each prime where the curve breaks.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Real Period"
          theme="amber"
          description={
            <p>
              Press Play and watch the integral fill the curve piece by piece while the counter climbs to Ω, and the same fill runs along the real segment of the
              lattice. Then switch between 11a1, 11a2 and 11a3: Ω changes by factors of 5, and L(E, 1) does not change at all.
            </p>
          }
        />
        <TheRealPeriod />
        <DeepDive title="The period, the lattice, and why isogenous curves balance" accentColor="amber">
          <p>
            <strong>The integral.</strong> The real period is Ω = ∫<sub>E(ℝ)</sub> |dx/(2y + a<sub>1</sub>x + a<sub>3</sub>)|, taken over every real point of the
            curve. The differential ω = dx/(2y + a<sub>1</sub>x + a<sub>3</sub>) is the invariant differential: translating by any point of the curve leaves it
            unchanged, so it measures every part of the curve the same way, as dθ does on a circle. Since (2y + a<sub>1</sub>x + a<sub>3</sub>)² = 4x³ + b
            <sub>2</sub>x² + 2b<sub>4</sub>x + b<sub>6</sub>, the integrand is 1/√(4x³ + b<sub>2</sub>x² + 2b<sub>4</sub>x + b<sub>6</sub>) on each half of the
            curve. It blows up where the curve turns vertical but stays integrable, and it decays like x<sup>−3/2</sup> along the branch, so a small share of Ω lies
            far out towards O.
          </p>
          <p>
            <strong>Why the equation matters.</strong> A change of coordinates x = u²x′ + r, y = u³y′ + … multiplies ω by u, so Ω depends on the equation. The
            formula uses a global minimal equation, whose discriminant is as small as possible. That fixes ω up to sign and Ω exactly. Every curve in this module is
            given by its minimal equation.
          </p>
          <p>
            <strong>The lattice.</strong> Over the complex numbers the curve is a torus ℂ/Λ, and z ↦ (℘(z) − b<sub>2</sub>/12, …) identifies the two, with dz
            matching ω. Each real piece of the curve is the image of a horizontal segment of length ω<sub>1</sub>, so the integral over one piece is ω<sub>1</sub>.
            When the discriminant is positive there are two pieces and Λ is a rectangle. When it is negative there is one piece and ω<sub>2</sub> sits over the
            midpoint of ω<sub>1</sub>. The LMFDB’s Ω, used here, is the integral over the whole real curve, ω<sub>1</sub> times the number of pieces. Some older
            tables list ω<sub>1</sub> and put the number of pieces into the formula separately, and the products agree. The demo checks the lattice by computing its
            own invariants c<sub>4</sub> = (2π/ω<sub>1</sub>)⁴E<sub>4</sub>(τ) and c<sub>6</sub> = (2π/ω<sub>1</sub>)⁶E<sub>6</sub>(τ) from Eisenstein series, which
            give back the curve’s c<sub>4</sub> and c<sub>6</sub>. See also{' '}
            <Link href="/beautiful-varieties/curves-are-doughnuts" className={LINK}>
              curves as doughnuts in the Beautiful Varieties module
            </Link>
            .
          </p>
          <p>
            <strong>Isogenous curves.</strong> The three curves of conductor 11 are linked by isogenies, maps of degree 5 that respect addition. Isogenous curves have
            the same number of points modulo every prime, so they have the same L-function. Everything else in the formula can differ: here Ω is 1, 1/5 and 5
            times that of 11a1, the torsion is 5, 1 or 5, and c<sub>11</sub> is 5, 1 or 1. The conjecture predicts that these changes cancel, and in the demo’s
            table they do. Cassels proved that whether the formula holds does not depend on which curve of an isogeny class is used. The{' '}
            <Link href="/birch-swinnerton-dyer/the-full-formula" className={LINK}>
              Full Formula
            </Link>{' '}
            lesson assembles every term.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Gauss’s Mean"
          theme="amber"
          description={
            <p>
              Drag a and b apart and press Step: each step replaces them by their average and their geometric mean, and the shared digits in the table roughly double.
              Then choose a curve to see Ω come out of the same few steps and agree with a slow integral.
            </p>
          }
        />
        <GausssMean />
        <DeepDive title="The arithmetic–geometric mean" accentColor="amber">
          <p>
            <strong>The iteration.</strong> Start with a, b &gt; 0 and repeat a ↦ (a + b)/2, b ↦ √(ab). The arithmetic mean is never smaller than the geometric
            mean, so after the first step the two numbers bracket a common limit, AGM(a, b). The gap shrinks quadratically: (a + b)/2 − √(ab) = (√a − √b)²/2 =
            (a − b)²/(2(√a + √b)²). The new gap is about the square of the old one, so the number of correct digits roughly doubles at every step, and five or six
            steps give full double precision.
          </p>
          <p>
            <strong>Gauss’s discovery.</strong> In 1799 Gauss observed numerically that 1/AGM(1, √2) agrees with ϖ/π to many decimal places, where ϖ = 2.62205…
            is the lemniscate constant, half the arc length of the lemniscate (x² + y²)² = x² − y². Behind the coincidence is the identity ∫<sub>0</sub>
            <sup>π/2</sup> dθ/√(a² cos²θ + b² sin²θ) = π/(2 AGM(a, b)). A change of variable shows that the integral is unchanged by one AGM step, and when a = b it is simply π/(2a),
            so it equals π/(2 AGM(a, b)). The free mode of the demo computes both sides.
          </p>
          <p>
            <strong>The period.</strong> With three real roots e<sub>1</sub> &lt; e<sub>2</sub> &lt; e<sub>3</sub> of 4x³ + b<sub>2</sub>x² + 2b<sub>4</sub>x + b
            <sub>6</sub>, a change of variable turns the integral over each piece into an elliptic integral of this kind, and Ω = 2π / AGM(√(e<sub>3</sub> − e<sub>1</sub>), √(e<sub>3</sub> − e<sub>2</sub>)). With one real root e and complex roots α ± iβ, put ρ = |e −
            (α + iβ)|; then Ω = π / AGM(√ρ, √((ρ + e − α)/2)). These are the formulas the module’s period library uses. The tests check them against direct
            integration and against the LMFDB to ten decimal places.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="At a Bad Prime"
          theme="amber"
          description={
            <p>
              Pick a curve and one of its bad primes to see the singular point mod p and the cycle of components above it. Step through the multiples of T on 11a1
              at p = 11: each lands on a different lit line, and the lit lines count c<sub>p</sub>.
            </p>
          }
        />
        <AtABadPrime />
        <DeepDive title="Néron models, Kodaira types and Tamagawa numbers" accentColor="amber">
          <p>
            <strong>Nodes.</strong> At a prime p dividing the discriminant of a minimal equation, the reduced curve has exactly one singular point. If two
            distinct tangent lines cross there, it is a node and the reduction is multiplicative. Its smooth points form a group isomorphic to the multiplicative
            group 𝔽<sub>p</sub>
            <sup>×</sup>, with p − 1 elements, when the tangent slopes lie in 𝔽<sub>p</sub> (split). When the slopes are conjugate in 𝔽<sub>p²</sub> (non-split),
            the group is the norm-one elements of 𝔽<sub>p²</sub>, with p + 1. Counting the singular point once gives p or p + 2 points, so a<sub>p</sub> = +1 or −1.
            If the tangent lines coincide it is a cusp, the reduction is additive, and a<sub>p</sub> = 0. A curve whose reduction is never additive is called
            semistable, and its conductor is squarefree. Every curve in this module’s catalogue is semistable. See also{' '}
            <Link href="/langlands-program/curves-over-finite-fields" className={LINK}>
              curves over finite fields in the Langlands Program module
            </Link>
            .
          </p>
          <p>
            <strong>The Néron model.</strong> The reduced equation forgets too much. Néron (1964) built the best model of the curve over the p-adic integers
            and classified what its fibre at p can look like; Kodaira had found the same list for elliptic fibrations of complex surfaces. For multiplicative reduction with n = v
            <sub>p</sub>(Δ), the special fibre is type I<sub>n</sub>, a cycle of n lines. The components form the group ℤ/n, with the identity component, numbered 0, holding the points that reduce smoothly. Frobenius fixes every line when the reduction is split and reflects the cycle, i ↦ −i, when it is not. So the lines
            carrying points over 𝔽<sub>p</sub> number n (split), 2 (non-split, n even) or 1 (non-split, n odd).
          </p>
          <p>
            <strong>The Tamagawa number.</strong> c<sub>p</sub> = [E(ℚ<sub>p</sub>) : E⁰(ℚ<sub>p</sub>)], where E⁰ is the subgroup of points that reduce to
            smooth points. The quotient is the group of lit components, which explains the count above. A rational point P that does not reduce smoothly lands on
            component ±min(v<sub>p</sub>(2y + a<sub>1</sub>x + a<sub>3</sub>), ⌊n/2⌋). That is the formula Silverman used (1988) to compute heights, and the demo
            uses it to place the points. For additive reduction, Tate’s algorithm (1975) finds the Kodaira type from the equation, and c<sub>p</sub> is at most 4:
            types II and II* give 1, III and III* give 2, IV and IV* give 1 or 3, I<sub>0</sub>* gives 1, 2 or 4, and I<sub>n</sub>* gives 2 or 4. Because this
            module’s catalogue is semistable, only the types I<sub>n</sub> appear in the demos. See also the{' '}
            <Link href="/p-adic-numbers" className={LINK}>
              p-adic Numbers module
            </Link>{' '}
            for ℚ<sub>p</sub> itself.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The real period Ω is the integral of the invariant differential over the real curve: ω₁ for each real piece.</li>
          <li>Gauss’s arithmetic–geometric mean computes Ω in a handful of square roots, matching slow numerical integration.</li>
          <li>Isogenous curves share one L-function but differ in Ω, torsion and Tamagawa numbers, and the formula balances them.</li>
          <li>At a bad prime the Néron model is a cycle of v<sub>p</sub>(Δ) lines, and c<sub>p</sub> counts the lines that carry points.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
