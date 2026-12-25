import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MultiplyRaceDemo } from '@/components/Algorithms/FastMultiplication/MultiplyRaceDemo';
import { RootsOfUnityDemo } from '@/components/Algorithms/FastMultiplication/RootsOfUnityDemo';
import { ButterflyDemo } from '@/components/Algorithms/FastMultiplication/ButterflyDemo';

export const metadata: Metadata = {
  title: 'Fast Multiplication and the FFT | Algorithms | MathAtlas',
  description:
    'Multiply numbers with thousands of digits by long multiplication, Karatsuba’s method and the fast Fourier transform, counting every operation; multiply polynomials through their values at roots of unity; and step through the FFT’s butterfly network.',
};

const LINK = 'text-module hover:underline';

export default function FftPage() {
  return (
    <AlgorithmsPageLayout slug="fft">
      <div className="space-y-12">
        <PageHeader title="Fast Multiplication and the FFT">
          <p>
            Multiplying two n-digit numbers the way it is taught at school takes n² single-digit products. For centuries nobody thought it could be done with fewer. It can, by a lot:
            cryptography, computer algebra and record computations of π all multiply numbers with millions of digits, and they use methods that take not much more than n steps.
            The fastest rest on the fast Fourier transform.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Three Ways to Multiply"
            description={
              <p>Multiply random numbers of up to 4,096 digits, or your own, three ways. The counts come from running each method.</p>
            }
          />
          <ClientOnly minHeight={600}>
            <MultiplyRaceDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="Karatsuba’s method"
            statement={<>Two n-digit numbers can be multiplied with O(n<sup>log₂ 3</sup>) ≈ O(n<sup>1.585</sup>) single-digit multiplications.</>}
          >
            <p>
              Split each number into halves: x = x₁·10ᵐ + x₀ and y = y₁·10ᵐ + y₀. Then xy = x₁y₁·10²ᵐ + (x₁y₀ + x₀y₁)·10ᵐ + x₀y₀, which seems to need four half-size products. But
              x₁y₀ + x₀y₁ = (x₁ + x₀)(y₁ + y₀) − x₁y₁ − x₀y₀, so three are enough. Doing the same inside each of the three gives the recurrence T(n) = 3T(n/2) + O(n), and the
              master theorem gives T(n) = O(n<sup>log₂ 3</sup>).
            </p>
          </TheoremProof>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Anatoly Karatsuba found this in 1960, as a 23-year-old student in a seminar where Andrey Kolmogorov had conjectured that n² was the best possible; the seminar was ended,
            and the method was published in 1962. In practice the extra additions make Karatsuba slower than long multiplication for short numbers, so real libraries switch to it
            only above a few dozen machine words.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Multiplying Through Values"
            description={
              <p>
                A polynomial of degree d is fixed by its values at d + 1 points, and multiplying values is cheap. Type two polynomials and step through evaluate, multiply,
                interpolate.
              </p>
            }
          />
          <ClientOnly minHeight={600}>
            <RootsOfUnityDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            A number is a polynomial in disguise, 472 = 4·10² + 7·10 + 2, so multiplying numbers is multiplying polynomials and then carrying. The middle step costs only n
            multiplications; the work is in evaluating and interpolating, each n² if done directly. The fast Fourier transform does both in O(n log n) by choosing the points
            cleverly: the complex nth roots of unity, whose squares are the (n/2)th roots of unity. Splitting a polynomial into its even and odd coefficients turns one evaluation at n
            points into two evaluations at n/2 points.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="The Butterfly Network"
            description={<p>Step through the FFT on 8 or 16 inputs. Each stage combines pairs of transforms into transforms twice as long.</p>}
          />
          <ClientOnly minHeight={640}>
            <ButterflyDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The recursion unrolls into log₂ n stages of n/2 butterflies each, so the transform takes (n/2) log₂ n complex multiplications. James Cooley and John Tukey published the
            algorithm in 1965, and it spread at once through signal processing; it later emerged that Carl Friedrich Gauss had used the same idea around 1805, in unpublished notes on
            the orbits of asteroids. The same transform analyses sound, compresses images and solves differential equations: see{' '}
            <ModuleLink href="/fourier">Fourier</ModuleLink>.
          </p>
          <DeepDive title="How fast can multiplication go?" accentColor="indigo">
            <p>
              The FFT works with floating-point numbers, whose rounding errors grow with the length, so the record algorithms are more careful. Arnold Schönhage and Volker Strassen
              (1971) used a transform over integers modulo 2ᵏ + 1, where the roots of unity are powers of 2 and all arithmetic is exact, to multiply n-digit numbers in O(n log n log
              log n) steps, and conjectured that O(n log n) is possible. After improvements by Martin Fürer (2007) and others, David Harvey and Joris van der Hoeven reached O(n log n)
              in 2019 (published in the Annals of Mathematics in 2021). For years it was believed that no algorithm could do better; in 2026 manuscripts from OpenAI claimed, with Lean
              proofs not yet refereed, to beat it on the same multitape Turing machines (see <ModuleLink href="/fast-multiplication/multiplying-through-values">Multiplying Through Values</ModuleLink>). Harvey and van der Hoeven’s method only wins for numbers far beyond
              anything practical; libraries such as GMP use Karatsuba, its relatives and Schönhage–Strassen at different sizes.
            </p>
            <p className="mt-2">
              A transform modulo a prime, the number-theoretic transform, does the same job with exact integers: modulo 998,244,353 = 119·2²³ + 1, for example, 3 generates the
              multiplicative group, and its powers provide roots of unity of every power-of-two order up to 2²³. Programs that multiply large polynomials exactly often use it.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Long multiplication takes n² digit products; Karatsuba’s three-for-four trick gives O(n<sup>1.585</sup>).</li>
            <li>Multiplying polynomials is easy on values: evaluate, multiply pointwise, interpolate.</li>
            <li>Evaluating at the roots of unity lets each step split the problem in half, so the FFT takes O(n log n) time.</li>
            <li>Integer multiplication in O(n log n) was achieved in 2019; whether that is optimal is open.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/recurrences" className={LINK}>
              Recurrences and the Master Theorem
            </Link>{' '}
            for the recurrences behind both methods, and <ModuleLink href="/fourier">Fourier</ModuleLink> for the transform itself.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
