import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GibbsOvershoot } from '@/components/Fourier/ConvergenceGibbs/GibbsOvershoot';
import { Kernels } from '@/components/Fourier/ConvergenceGibbs/Kernels';
import { ParsevalBasel } from '@/components/Fourier/ConvergenceGibbs/ParsevalBasel';

export const metadata: Metadata = {
  title: 'Convergence and the Gibbs Phenomenon | Fourier | MathAtlas',
  description:
    'Watch the 9% overshoot of a Fourier series at a jump refuse to shrink, computed to its exact limit, compare the Dirichlet and Fejér kernels, remove the ringing with Cesàro means, and get π²/6 from Parseval’s identity.',
};

const LINK = 'text-module hover:underline';

export default function ConvergenceAndGibbsPage() {
  return (
    <FourierPageLayout slug="convergence-and-gibbs">
      <PageHeader title="Convergence and the Gibbs Phenomenon" theme="purple">
        <p>
          Does a Fourier series actually add up to the function it came from? Usually, and in the right sense always, but the details are subtle. At a jump
          the partial sums overshoot by about 9% of the jump, and the overshoot never goes away however many terms are added. There are continuous functions
          whose Fourier series diverge at a point, and integrable ones whose series diverge everywhere. Yet the energy of the series always matches the energy of
          the function, and averaging the partial sums removes the overshoot completely. This lesson computes each of these.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Overshoot That Never Shrinks"
          theme="purple"
          description={
            <p>
              Add more and more harmonics of a square wave. The amber sum hugs the wave more tightly everywhere except just beside the jump, where it rises to
              about 1.18 before settling. The close-up follows the bump as it narrows; the bottom chart plots its height against the number of terms, settling
              on 8.95% of the jump. Switch to Fejér means and the overshoot is gone.
            </p>
          }
        />
        <ClientOnly minHeight={860}>
          <GibbsOvershoot />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="the Gibbs constant"
          statement={
            <>
              The partial sums S<sub>N</sub> of the square wave sign(x) reach their maximum near 0 at x = π/(N + 1), and S<sub>N</sub>(π/(N + 1)) → (2/π)
              Si(π) = 1.178979…, where Si(π) = ∫<sub>0</sub>
              <sup>π</sup> (sin t)/t dt. The overshoot is (1/π)Si(π) − ½ ≈ 0.0895 of the jump.
            </>
          }
        >
          <p>
            Take N = 2m − 1, so S<sub>N</sub>(x) = (4/π) Σ<sub>k=1</sub>
            <sup>m</sup> sin((2k − 1)x)/(2k − 1). At x = π/2m, put t<sub>k</sub> = (2k − 1)π/2m, the midpoints of m equal pieces of [0, π], each of width
            π/m. Then 1/(2k − 1) = (π/2m)/t<sub>k</sub>, and
          </p>
          <Formula>
            S<sub>N</sub>(π/2m) = (2/π) Σ<sub>k=1</sub>
            <sup>m</sup> (sin t<sub>k</sub>/t<sub>k</sub>) · (π/m),
          </Formula>
          <p>
            which is (2/π) times a midpoint Riemann sum for ∫<sub>0</sub>
            <sup>π</sup> (sin t)/t dt. As m grows it converges to (2/π)Si(π). The square wave jumps from −1 to 1, a jump of 2, so the overshoot above 1 is (2/π)Si(π) − 1,
            or (1/π)Si(π) − ½ of the jump. Any function with a jump behaves the same way near it, since it differs from a scaled square wave by a function
            that is continuous there.
          </p>
        </TheoremProof>
        <DeepDive title="Wilbraham, Michelson and Gibbs" accentColor="purple">
          <p>
            The overshoot was first described by Henry Wilbraham, a 22-year-old Cambridge graduate, in the <em>Cambridge and Dublin Mathematical Journal</em> in
            1848. His paper went almost unnoticed for decades.
          </p>
          <p>
            Fifty years later, Albert Michelson and Samuel Stratton built a mechanical harmonic analyser in which 80 springs and levers added up 80 Fourier
            terms and drew the result (1898). Michelson wrote to <em>Nature</em> in October 1898 asking how a series of continuous functions could converge to a
            discontinuous one, prompting an exchange with the mathematician Augustus Love. Josiah Willard Gibbs joined in with a letter in December 1898 that
            described the limit of the graphs incorrectly, and corrected himself in a second letter in April 1899, describing the overshoot. Maxime Bôcher
            analysed it fully and named it the Gibbs phenomenon in 1906, unaware of Wilbraham’s paper.
          </p>
          <p>
            The phenomenon is still visible today: ringing beside sharp edges in compressed images and audio, and the ripples of a filter cut off too sharply,
            are Gibbs overshoots. See <Link href="/fourier/filtering" className={LINK}>Filtering</Link>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Kernels: Dirichlet and Fejér"
          theme="purple"
          description={
            <p>
              The N-th partial sum of a wave is the wave averaged against the Dirichlet kernel D<sub>N</sub>, in violet. The average of the first N + 1 partial
              sums, Fejér’s mean, is the wave averaged against the Fejér kernel F<sub>N</sub>, in amber. Both are tall spikes with total area 1. Look at what
              each does below zero, and at the total size of each, plotted underneath.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <Kernels />
        </ClientOnly>
        <Formula>
          S<sub>N</sub>f(x) = (1/2π)∫ f(x − t) D<sub>N</sub>(t) dt,    σ<sub>N</sub>f(x) = (1/2π)∫ f(x − t) F<sub>N</sub>(t) dt
        </Formula>
        <DeepDive title="When Fourier series converge: from Dirichlet to Carleson" accentColor="purple">
          <p>
            <strong>Dirichlet (1829)</strong> gave the first rigorous proof: if f is bounded with finitely many maxima, minima and jumps in a period, its Fourier
            series converges at every point, to f(x) where f is continuous and to the midpoint of a jump. The demo above shows the midpoint value at x = 0.
          </p>
          <p>
            Continuity is not enough. Paul du Bois-Reymond constructed a continuous function whose Fourier series diverges at a point in 1873. The Lebesgue
            constants in the second chart explain why such a function can exist: they grow without bound, so S<sub>N</sub> can magnify a function of size 1 by
            more and more as N grows, and the uniform boundedness principle turns that growth into a continuous counterexample.
          </p>
          <p>
            <strong>Fejér (1900)</strong>, still a student, showed that averaging fixes everything for continuous functions: the means σ<sub>N</sub> converge uniformly
            to f. The reason is in the picture: F<sub>N</sub> is positive, has area 1 and concentrates at 0, so σ<sub>N</sub>f is an honest weighted average
            of nearby values of f. Averaging a sequence this way is called Cesàro summation, after Ernesto Cesàro.
          </p>
          <p>
            For integrable functions things get worse. Andrey Kolmogorov, then a student, published an integrable function whose Fourier series diverges almost
            everywhere (1923), and in 1926 one whose series diverges everywhere. The question for square-integrable functions, raised by Nikolai Luzin in
            1915, stayed open for fifty years, until Lennart Carleson proved in 1966 that their Fourier series converge almost everywhere. Richard Hunt
            extended this to every L<sup>p</sup> space with p &gt; 1 in 1968. Carleson’s theorem is famous for the difficulty of its proof; see{' '}
            <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for the language of “almost everywhere”.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Parseval’s Identity and π²/6"
          theme="purple"
          description={
            <p>
              The energy of a wave, (1/π)∫f², equals the sum of the squares of its coefficients. For the square wave every coefficient is known, so the identity
              turns into an exact value for an infinite sum: 1 + 1/4 + 1/9 + 1/16 + … = π²/6. Add terms and watch the estimate climb to the green line.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <ParsevalBasel />
        </ClientOnly>
        <Formula>
          (1/π) ∫<sub>−π</sub>
          <sup>π</sup> f(x)² dx = a<sub>0</sub>²/2 + Σ<sub>n ≥ 1</sub> (a<sub>n</sub>² + b<sub>n</sub>²)
        </Formula>
        <p className="text-sm text-muted-foreground">
          This is Pythagoras’ theorem in infinitely many dimensions: the sines and cosines are perpendicular axes, the coefficients are coordinates, and the
          squared length of f is the sum of the squared coordinates. It holds for every square-integrable f, and it is why the partial sums always converge in
          mean square even when they misbehave at points. The value of 1 + 1/4 + 1/9 + …, the Basel problem, was first found by Leonhard Euler in 1734 by a
          quite different argument. See <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink> for the zeta function these sums belong to.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Near a jump, partial sums overshoot by (1/π)Si(π) − ½ ≈ 8.95% of the jump, however many terms are taken: the Gibbs phenomenon.</li>
          <li>Partial sums are averages against the Dirichlet kernel, which has negative lobes and growing total size; that is why they overshoot and can diverge.</li>
          <li>Fejér means average against a positive kernel, never overshoot, and converge uniformly for every continuous function.</li>
          <li>Parseval’s identity matches a function’s energy with its coefficients’ squares, and gives 1 + 1/4 + 1/9 + … = π²/6 from the square wave.</li>
          <li>Convergence at points is delicate: Dirichlet (1829) for nice functions, failures found by du Bois-Reymond and Kolmogorov, and Carleson’s theorem (1966) for square-integrable functions.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link href="/fourier/fourier-series" className={LINK}>Fourier Series</Link> for the coefficients themselves,{' '}
          <Link href="/fourier/filtering" className={LINK}>Filtering</Link> for ringing in practice,{' '}
          <ModuleLink href="/real-analysis/function-sequences">Sequences of Functions</ModuleLink> for pointwise and uniform convergence, and{' '}
          <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for Lebesgue’s integral.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
