import React from 'react';
import type { Metadata } from 'next';
import { IntegralCalculusPageLayout } from '@/components/Calculus/Integral/IntegralCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TaylorBuilder } from '@/components/Calculus/Integral/Taylor/TaylorBuilder';
import { RadiusOfConvergence } from '@/components/Calculus/Integral/Taylor/RadiusOfConvergence';
import { EulersFormula } from '@/components/Calculus/Integral/Taylor/EulersFormula';

export const metadata: Metadata = {
  title: 'Taylor Series | Integral Calculus | MathAtlas',
  description:
    'Build the Taylor polynomials of any function term by term, see why a series stops converging by looking at the complex plane, and assemble Euler’s formula e^(iθ) = cos θ + i sin θ one vector at a time.',
};

export default function TaylorSeriesPage() {
  return (
    <IntegralCalculusPageLayout slug="taylor-series">
      <PageHeader title="Taylor Series" theme="indigo">
        <p>
          A calculator cannot know what sin(0.3) is. It knows how to add and multiply, so it uses a polynomial that agrees
          with the sine function so closely that the difference never reaches the screen. Taylor polynomials are those
          stand-ins: built from the derivatives of a function at a single point, they hug it more and more tightly as
          terms are added, until, for many functions, the infinite series simply is the function.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Building a Taylor Polynomial"
          theme="indigo"
          description={
            <p>
              Type a function or pick one, then press Add terms and watch the polynomial wrap itself around it. Drag the
              centre a and the probe x; the strip underneath shows the error on a log scale.
            </p>
          }
        />
        <TaylorBuilder />
        <DeepDive title="Matching Derivatives, One at a Time" accentColor="indigo">
          <p>
            The tangent line matches f and its slope at a. Asking for more, a polynomial that matches f and its first n
            derivatives at a, gives exactly one answer:
          </p>
          <p className="font-mono text-sm">Pₙ(x) = f(a) + f′(a)(x − a) + f″(a)(x − a)²/2! + … + f⁽ⁿ⁾(a)(x − a)ⁿ/n!</p>
          <p>
            The factorials appear because differentiating (x − a)ᵏ k times leaves k!, so dividing by k! makes the k-th
            derivative of Pₙ at a come out to exactly f⁽ᵏ⁾(a). About a = 0 this gives the familiar series: eˣ = 1 + x +
            x²/2! + …, sin x = x − x³/3! + x⁵/5! − …, ln(1 + x) = x − x²/2 + x³/3 − ….
          </p>
          <p>
            How good is Pₙ? Taylor’s theorem with Lagrange’s remainder says that for some ξ between a and x,
          </p>
          <p className="font-mono text-sm">f(x) − Pₙ(x) = f⁽ⁿ⁺¹⁾(ξ)(x − a)ⁿ⁺¹/(n + 1)!,</p>
          <p>
            so the error is at most max|f⁽ⁿ⁺¹⁾|·|x − a|ⁿ⁺¹/(n + 1)!. For sin x every derivative is bounded by 1, and
            the factorial wins for every x: the series converges to sin x on the whole line. The bound also explains the
            V-shaped valley in the error strip: near a, |x − a|ⁿ⁺¹ is tiny.
          </p>
          <p>
            Smoothness alone is not enough. The function e<sup>−1/x²</sup> (with value 0 at 0) has derivatives of every order,
            and each one is a polynomial in 1/x times e<sup>−1/x²</sup>, which tends to 0 as x → 0. So every Taylor coefficient
            at 0 is 0 and the series is identically 0, yet the function is positive everywhere else. Cauchy pointed out
            this example in the 1820s. Functions that do equal their Taylor series near every point are called analytic;
            most formulas built from the usual functions are, away from points where they break down.
          </p>
          <p>
            Brook Taylor published the general series in 1715, and Colin Maclaurin used the case a = 0 so heavily in his
            1742 Treatise of Fluxions that it carries his name. Long before either, Madhava of Sangamagrama and the
            Kerala school in India had found the series for sine, cosine and arctangent, around 1400.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Hidden Reason a Series Stops"
          theme="indigo"
          description={
            <p>
              The series for 1/(1 + x²) diverges beyond |x| = 1, though the function is perfectly smooth there. Drag the
              centre along the real axis and watch the disc of convergence grow until it touches a pole off the line.
            </p>
          }
        />
        <RadiusOfConvergence />
        <DeepDive title="The Radius Lives in the Complex Plane" accentColor="indigo">
          <p>
            A power series ∑ cₖ(x − a)ᵏ always converges on an interval centred at a, |x − a| &lt; R, and diverges for
            |x − a| &gt; R. The radius R is fixed by how fast the coefficients grow (Cauchy, and later Hadamard):
          </p>
          <p className="font-mono text-sm">1/R = lim sup |cₖ|<sup>1/k</sup>.</p>
          <p>
            The interval is really a disc. The same series makes sense for complex z, and it converges on the disc
            |z − a| &lt; R and diverges outside it. For a function given by a formula, the series about a converges in the
            largest disc that avoids every point where the function breaks down. So R is the distance from a to the
            nearest singularity, real or not.
          </p>
          <p>
            For 1/(1 + x²) the trouble is at z = ±i, where 1 + z² = 0. About a = 0 the series is the geometric series
            1 − x² + x⁴ − x⁶ + …, with ratio −x², so it stops at |x| = 1. About a the distance to ±i is √(a² + 1), and
            that is the radius. The function is smooth on the real line; the real line just cannot see the poles. The
            same poles are behind Runge’s phenomenon (Carl Runge, 1901): polynomials fitted to 1/(1 + 25x²) at equally
            spaced points swing wildly near the ends.
          </p>
          <p>
            At the boundary anything can happen. ln(1 + x) has R = 1 about 0; at x = 1 its series becomes 1 − 1/2 + 1/3 −
            …, which converges to ln 2, while at x = −1 it is the negative harmonic series, which diverges. eˣ, sin x and
            cos x have no singularities at all, so their series converge everywhere.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Euler’s Formula, Term by Term"
          theme="indigo"
          description={
            <p>
              Put iθ into the series for eˣ. Each term is the last one turned a quarter turn, and the arrows spiral in on a
              point of the unit circle. Try θ = π.
            </p>
          }
        />
        <EulersFormula />
        <DeepDive title="Why e^(iθ) Lands on the Circle" accentColor="indigo">
          <p>
            The exponential series converges for every complex number, so e<sup>iθ</sup> = ∑ (iθ)ᵏ/k! makes sense. The powers of
            i cycle: i⁰ = 1, i¹ = i, i² = −1, i³ = −i, i⁴ = 1. Gather the real terms and the imaginary terms (allowed
            because the series converges absolutely):
          </p>
          <p className="font-mono text-sm">e<sup>iθ</sup> = (1 − θ²/2! + θ⁴/4! − …) + i(θ − θ³/3! + θ⁵/5! − …) = cos θ + i sin θ.</p>
          <p>
            The two brackets are exactly the Taylor series of cosine and sine, which is what the right-hand plots show
            converging. With θ = π the formula gives e<sup>iπ</sup> = −1, the relation e<sup>iπ</sup> + 1 = 0 that links the five
            constants 0, 1, π, e and i.
          </p>
          <p>
            There is a calculus reason too. z(θ) = e<sup>iθ</sup> satisfies z′ = iz: the velocity is the position turned 90°,
            and its length is |z|. Starting from z(0) = 1 the point therefore moves at unit speed at right angles to its
            radius, which is to say round the unit circle, and after time θ it has gone an arc of length θ.
          </p>
          <p>
            Roger Cotes found an equivalent statement, in logarithmic form, in 1714. Leonhard Euler wrote it down as
            e<sup>ix</sup> = cos x + i sin x and made it central to analysis in his Introductio in analysin infinitorum of 1748.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>The Taylor polynomial Pₙ matches f and its first n derivatives at a; its coefficients are f⁽ᵏ⁾(a)/k!.</li>
          <li>The error is governed by the next derivative: |f − Pₙ| ≤ max|f⁽ⁿ⁺¹⁾|·|x − a|ⁿ⁺¹/(n + 1)!.</li>
          <li>A series converges out to the nearest complex singularity, which explains limits that are invisible on the real line.</li>
          <li>Feeding iθ into the series for eˣ splits it into the cosine and sine series: e<sup>iθ</sup> = cos θ + i sin θ.</li>
        </ul>
      </SummaryCard>
    </IntegralCalculusPageLayout>
  );
}
