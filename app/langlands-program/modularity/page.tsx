import React from 'react';
import type { Metadata } from 'next';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TwoMachines } from '@/components/Langlands/Modularity/TwoMachines';
import { FreyCurve } from '@/components/Langlands/Modularity/FreyCurve';
import { CurveFromForm } from '@/components/Langlands/Modularity/CurveFromForm';

export const metadata: Metadata = {
  title: 'The Modularity Theorem | The Langlands Program | MathAtlas',
  description:
    'Count the points of an elliptic curve modulo each prime, multiply out an infinite product, and watch the two lists agree. See why a solution to Fermat’s equation would give a curve that cannot exist, and rebuild a curve from nothing but its modular form.',
};

export default function ModularityPage() {
  return (
    <LanglandsPageLayout slug="modularity">
      <PageHeader title="The Modularity Theorem" theme="violet">
        <p>
          Take an elliptic curve and count its points modulo each prime. Separately, take a modular form of weight 2
          and read off its coefficients. The modularity theorem says the first list is always one of the second kind.
          It was the missing step in the proof of Fermat’s Last Theorem, and it is the Langlands correspondence for
          the group GL₂ over the rational numbers.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Two Machines"
          theme="violet"
          description={
            <p>
              Press Step to send the next prime through both machines: one counts points on the curve, the other
              multiplies out a product. Then press Play fast to check every prime below 10,000, and try the bad prime
              11.
            </p>
          }
        />
        <TwoMachines />
        <DeepDive title="The Statement, and Who Proved It" accentColor="violet">
          <p>
            For a prime p, let N<sub>p</sub> be the number of points of the curve E modulo p, counting the point at
            infinity, and put a<sub>p</sub>(E) = p + 1 − N<sub>p</sub>. The <em>modularity theorem</em> says: for
            every elliptic curve E over the rational numbers, of conductor N, there is a newform f of weight 2 and
            level N, with whole-number coefficients, such that a<sub>p</sub>(E) equals the coefficient of q
            <sup>p</sup> in f for every prime p. The conductor is a whole number built from the primes where the curve
            goes bad. At those primes the coefficient is +1, −1 or 0 according to the kind of singularity, and the
            demo shows that this matches too.
          </p>
          <p>
            The statement was conjectured in stages, by Taniyama (1955), Shimura, and Weil (1967). Wiles, with Taylor,
            proved it for semistable curves, those whose bad primes all give a simple crossing; the proof was
            announced in 1993, completed in 1994 and published in 1995. Breuil, Conrad, Diamond and Taylor proved it
            for every elliptic curve over the rationals in 2001. The other direction, from a weight 2 newform with
            whole-number coefficients to an elliptic curve, is older: it is due to Eichler and Shimura in the 1950s,
            and the third demo carries it out.
          </p>
          <p>
            What the demo checks is evidence, not the proof: finitely many primes for eight curves. And these eight
            are special. Their newforms happen to be products of the eta function η(z) = q<sup>1/24</sup> ∏ (1 − qⁿ),
            which is what lets machine 2 be so simple. Only a handful of curves have a newform like that (Martin and
            Ono listed them in 1997). In general the form exists, by the theorem, but has no product formula, and its
            coefficients have to be found another way.
          </p>
          <p>
            With “Composite n too” switched on, machine 1 extends its list from primes to all whole numbers by the
            rule a(mn) = a(m)a(n) for coprime m and n, together with a recurrence for prime powers. Machine 2 simply
            keeps reading coefficients. That the form’s coefficients obey the same multiplication rule is the mark of
            a Hecke eigenform; see also the lesson on Hecke operators.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Curve That Cannot Exist"
          theme="violet"
          description={
            <p>
              Pick a sum A + B = C and compare the size of the curve’s discriminant with its conductor. Then flip the
              Fermat switch, and drag across the chart to see how many modular forms each level has.
            </p>
          }
        />
        <FreyCurve />
        <DeepDive title="From Fermat to Modularity: Frey, Serre, Ribet, Wiles" accentColor="violet">
          <p>
            Given whole numbers A + B = C with no common factor, the <em>Frey curve</em> is y² = x(x − A)(x + B). Its
            discriminant is 16(ABC)². At each odd prime dividing ABC, two of the three roots 0, A, −B collide modulo
            p and the third stays apart, so the curve acquires a simple crossing, a node. For such primes the
            conductor contains p exactly once, however high the power of p in A, B or C. That part is elementary, and
            the demo verifies it by counting points.
          </p>
          <p>
            In 1984 Frey suggested that a solution of aⁿ + bⁿ = cⁿ, fed into this construction, would give a curve too
            strange to be modular. Serre made the missing step precise (it became known as the epsilon conjecture),
            and Ribet proved it in 1986; his paper appeared in 1990. Ribet’s theorem is a statement about lowering the
            level: if the curve is modular, then the piece of it seen by its n-torsion points also comes from a weight
            2 form whose level has lost every odd prime p for which the power of p in the discriminant is a multiple
            of n. For a Fermat solution with n ≥ 5 prime that is every odd prime, leaving level 2. There are no cusp
            forms of weight 2 and level 2. So modularity of semistable curves implies Fermat’s Last Theorem, and that
            is what Wiles proved. The whole story, from the margin note on, is in{' '}
            <ModuleLink href="/fermats-last-theorem">Fermat’s Last Theorem</ModuleLink>.
          </p>
          <p>
            The demo uses Ribet’s theorem as a black box, and it leaves the prime 2 out. For a Fermat solution one can
            arrange that A ≡ −1 mod 4 and B is divisible by 32, and then the Frey curve is semistable with conductor
            the product of all the primes dividing ABC. For a general sum the behaviour at 2 is more complicated, so
            the conductor and the ratio shown here use odd primes only. The dimension in the chart is the genus of the modular
            curve X₀(N), computed from g = 1 + μ/12 − ν₂/4 − ν₃/3 − ν<sub>∞</sub>/2, where μ is the index of the
            group Γ₀(N), ν₂ and ν₃ count its elliptic points and ν<sub>∞</sub> its cusps.
          </p>
          <p>
            The ratio in the gauge is a version of <em>Szpiro’s ratio</em>, log |Δ| divided by the log of the
            conductor. Szpiro’s conjecture says this ratio is bounded over all elliptic curves over the rationals. It
            is closely related to the abc conjecture. Both have had Lean proofs since December 2026, checked by computer and not
            yet refereed. Fermat’s Last Theorem did not need it: the
            argument above rules the Frey curve out by other means.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Building the Curve from the Form"
          theme="violet"
          description={
            <p>
              Press Play to integrate the form along one path after another and watch where the answers land. Then
              drag the terms slider down and up: two decimals settle on whole numbers, and those numbers are a curve.
            </p>
          }
        />
        <CurveFromForm />
        <DeepDive title="Periods, Lattices, and the Eichler–Shimura Construction" accentColor="violet">
          <p>
            A weight 2 cusp form f of level N is the same thing as a holomorphic differential f(z) dz on the modular
            curve X₀(N), the surface obtained from the upper half-plane by gluing each point z to γz for every matrix
            γ in Γ₀(N). A path from τ to γτ is therefore a closed loop on that surface, and the integral 2πi ∫ f(z) dz
            along it is a <em>period</em>. It depends on γ but not on τ, and the period of a product of two matrices
            is the sum of their periods.
          </p>
          <p>
            When f is a newform with whole-number coefficients, the periods form a lattice Λ in the complex plane,
            and the quotient of the plane by Λ is an elliptic curve defined over the rational numbers. This is
            Eichler and Shimura’s construction. The demo computes it directly: the series Σ a(n)/n · e
            <sup>2πinz</sup> is an antiderivative of 2πi f, so each period is a difference of two values of it; the
            base point τ = (−d + i)/c is chosen so that both ends sit at height 1/c, where the series converges
            quickly. The curve of a lattice with basis ω₁, ω₂ has invariants c₄ = (2π/ω₁)⁴ E₄(τ) and c₆ = (2π/ω₁)⁶
            E₆(τ), with τ = ω₂/ω₁ and E₄, E₆ the Eisenstein series.
          </p>
          <p>
            That c₄ and c₆ come out as whole numbers is the remarkable part, and here it is numerical evidence to
            about ten decimal places, not a proof. The demo samples matrices with lower-left entry N, 2N and 3N
            rather than a full set of generators of Γ₀(N); for these eight levels that is enough to reach the whole
            lattice, which the tests check against known curves. For level 11 the result is c₄ = 496, c₆ = 20008, the
            curve y² + y = x³ − x² − 10x − 20. It is not the curve y² + y = x³ − x² of the first demo, but the two are
            <em> isogenous</em>, joined by a map with finite kernel, and isogenous curves have the same point counts.
          </p>
          <p>
            The modularity theorem says every elliptic curve over the rationals arises this way, up to isogeny.
            Equivalently, there is a non-constant map from X₀(N) onto the curve, the <em>modular parametrisation</em>.
            For N = 11 the modular curve has genus 1, so X₀(11) is itself the elliptic curve.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            Every elliptic curve over the rationals has a weight 2 newform whose coefficients are its a<sub>p</sub>: a
            theorem since 2001.
          </li>
          <li>A Fermat solution would give a Frey curve whose form, by Ribet’s theorem, would have level 2, where there are none.</li>
          <li>The number of weight 2 cusp forms of level N is the genus of X₀(N): zero for N = 2, one for N = 11.</li>
          <li>Integrating a newform with whole-number coefficients gives a lattice, and the lattice gives back an elliptic curve.</li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
